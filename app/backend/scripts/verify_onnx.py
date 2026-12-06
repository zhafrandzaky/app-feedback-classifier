"""Verify PyTorch fp32, ONNX fp32, and ONNX int8 parity, metrics, and latency."""

from __future__ import annotations

import argparse
import csv
import importlib.util
import json
import sys
import time
from pathlib import Path

import numpy as np
import onnx
import onnxruntime as ort
import pandas as pd
import torch
from huggingface_hub import hf_hub_download
from onnx import TensorProto, numpy_helper
from sklearn.metrics import accuracy_score, f1_score
from tokenizers import Tokenizer
from transformers import AutoModelForSequenceClassification, AutoTokenizer

SCRIPT_DIR = Path(__file__).resolve().parent
BACKEND_DIR = SCRIPT_DIR.parent
REPO_ROOT = BACKEND_DIR.parent.parent

_tc_spec = importlib.util.spec_from_file_location(
    'text_cleaning',
    BACKEND_DIR / 'app' / 'text_cleaning.py',
)
assert _tc_spec is not None and _tc_spec.loader is not None
_tc_mod = importlib.util.module_from_spec(_tc_spec)
_tc_spec.loader.exec_module(_tc_mod)
clean_light = _tc_mod.clean_light

MODEL_ID = 'ziona-zyy/indobertweet-app-feedback-ewallet'
MAX_LEN = 128
RANDOM_STATE = 42
N_EVAL_SAMPLES = 1000
N_SPEED_SAMPLES = 100
N_WARMUP_SAMPLES = 5
BATCH_SIZE = 32
AGREEMENT_GATE_PCT = 98.5
F1_DROP_GATE = 0.005

OFFICIAL_LABELS = [
    'Permintaan Fitur',
    'Bug Aplikasi',
    'Desain Antarmuka',
    'Performa Aplikasi',
    'Keamanan Aplikasi',
]

FALLBACK_EXAMPLES: list[tuple[str, str]] = [
    ('Tolong tambahkan fitur catatan pengeluaran bulanan di menu riwayat.', 'Permintaan Fitur'),
    ('Semoga ke depan ada opsi dark mode supaya nyaman dipakai malam hari.', 'Permintaan Fitur'),
    ('Mohon sediakan ekspor mutasi ke format PDF langsung dari aplikasi.', 'Permintaan Fitur'),
    ('Tambahkan widget saldo di layar utama Android agar lebih praktis.', 'Permintaan Fitur'),
    ('Harap ada fitur jadwal transfer otomatis setiap tanggal gajian.', 'Permintaan Fitur'),
    ('Setelah update malah force close terus saat mau scan QRIS.', 'Bug Aplikasi'),
    ('Saldo sudah terpotong tapi status transaksi masih gagal di riwayat.', 'Bug Aplikasi'),
    ('Kode OTP tidak pernah masuk ke SMS padahal nomor sudah benar.', 'Bug Aplikasi'),
    ('Tombol konfirmasi bayar tidak bisa ditekan di halaman checkout.', 'Bug Aplikasi'),
    ('Aplikasi keluar sendiri setiap kali membuka menu kirim uang.', 'Bug Aplikasi'),
    ('Tata letak menu terlalu penuh dan ikon sulit dibedakan.', 'Desain Antarmuka'),
    ('Ukuran huruf terlalu kecil dan warna tombol kurang kontras.', 'Desain Antarmuka'),
    ('Navigasi halaman utama membingungkan setelah pembaruan tampilan.', 'Desain Antarmuka'),
    ('Tampilan baru terlihat rapi dan warna menunya nyaman dilihat.', 'Desain Antarmuka'),
    ('Menu pengaturan tersembunyi terlalu dalam sehingga susah dicari.', 'Desain Antarmuka'),
    ('Aplikasi sangat lemot saat membuka beranda dan loading lama sekali.', 'Performa Aplikasi'),
    ('Transaksi butuh waktu hampir satu menit baru muncul konfirmasinya.', 'Performa Aplikasi'),
    ('Buka menu riwayat selalu macet dan terasa berat di ponsel.', 'Performa Aplikasi'),
    ('Proses login lambat dan sering berhenti di layar pemuatan awal.', 'Performa Aplikasi'),
    ('Setelah pembaruan aplikasi jadi boros baterai dan sering patah-patah.', 'Performa Aplikasi'),
    ('Akun saya tiba-tiba keluar sendiri dan ada percobaan masuk mencurigakan.', 'Keamanan Aplikasi'),
    ('Mohon tingkatkan verifikasi PIN agar transaksi lebih aman dari penipuan.', 'Keamanan Aplikasi'),
    ('Saya khawatir data pribadi bocor karena ada notifikasi login tak dikenal.', 'Keamanan Aplikasi'),
    ('Fitur sidik jari tidak diminta lagi padahal pengaturan keamanan aktif.', 'Keamanan Aplikasi'),
    ('Ada transaksi tanpa izin padahal saya tidak pernah membagikan OTP.', 'Keamanan Aplikasi'),
]


def load_evaluation_data(
    dataset_path: Path,
    n_samples: int,
) -> tuple[list[str], list[str]]:
    """Load test split samples from dataset_split.csv or fallback examples."""
    if dataset_path.exists():
        df = pd.read_csv(dataset_path)
        test_df = df[df['split'] == 'test'].copy()
        if len(test_df) > n_samples:
            test_df = test_df.sample(n=n_samples, random_state=RANDOM_STATE)
        texts = test_df['text'].astype(str).tolist()
        labels = test_df['label'].astype(str).tolist()
        return texts, labels

    texts = [t for t, _ in FALLBACK_EXAMPLES]
    labels = [lbl for _, lbl in FALLBACK_EXAMPLES]
    return texts, labels


def softmax(logits: np.ndarray) -> np.ndarray:
    """Compute numerically stable softmax probabilities along axis 1."""
    shifted = logits - np.max(logits, axis=1, keepdims=True)
    exp_vals = np.exp(shifted)
    return exp_vals / np.sum(exp_vals, axis=1, keepdims=True)


def build_fast_tokenizer(tokenizer_json_path: Path, config_path: Path) -> Tokenizer:
    """Load tokenizers.Tokenizer configured with truncation 128 and padding."""
    fast_tok = Tokenizer.from_file(str(tokenizer_json_path))
    config = json.loads(config_path.read_text(encoding='utf-8'))
    pad_id = int(config.get('pad_token_id', 0))
    fast_tok.enable_truncation(max_length=MAX_LEN)
    fast_tok.enable_padding(pad_id=pad_id, pad_token='[PAD]')
    return fast_tok


def check_tokenizer_parity(
    cleaned_texts: list[str],
    hf_tokenizer: AutoTokenizer,
    fast_tokenizer: Tokenizer,
    pad_id: int,
) -> float:
    """Verify tokenizers.Tokenizer produces identical input_ids to AutoTokenizer."""
    matches = 0
    first_mismatch: str | None = None

    fast_tokenizer.no_padding()
    fast_tokenizer.enable_truncation(max_length=MAX_LEN)
    for idx, text in enumerate(cleaned_texts):
        hf_ids = hf_tokenizer(
            text,
            truncation=True,
            max_length=MAX_LEN,
        )['input_ids']
        fast_ids = fast_tokenizer.encode(text).ids
        if hf_ids == fast_ids:
            matches += 1
        elif first_mismatch is None:
            first_mismatch = (
                f'index={idx}, text={text[:60]!r}, '
                f'hf_len={len(hf_ids)}, fast_len={len(fast_ids)}'
            )

    fast_tokenizer.enable_padding(pad_id=pad_id, pad_token='[PAD]')
    for start in range(0, min(len(cleaned_texts), BATCH_SIZE * 4), BATCH_SIZE):
        chunk = cleaned_texts[start : start + BATCH_SIZE]
        hf_batch = hf_tokenizer(
            chunk,
            padding=True,
            truncation=True,
            max_length=MAX_LEN,
        )['input_ids']
        fast_batch = [enc.ids for enc in fast_tokenizer.encode_batch(chunk)]
        if hf_batch != fast_batch and first_mismatch is None:
            first_mismatch = f'batch mismatch at start={start}'

    pct = (matches / len(cleaned_texts)) * 100.0 if cleaned_texts else 0.0
    if first_mismatch is not None:
        print(f'WARNING: Tokenizer mismatch detected: {first_mismatch}')
    else:
        print(
            f'Tokenizer parity check passed: {matches}/{len(cleaned_texts)} '
            f'({pct:.2f}%) identical input_ids.'
        )
    return pct


def run_pytorch_batched(
    model: AutoModelForSequenceClassification,
    hf_tokenizer: AutoTokenizer,
    cleaned_texts: list[str],
) -> np.ndarray:
    """Run batched PyTorch fp32 inference on CPU and return probabilities."""
    all_probs: list[np.ndarray] = []
    with torch.no_grad():
        for start in range(0, len(cleaned_texts), BATCH_SIZE):
            chunk = cleaned_texts[start : start + BATCH_SIZE]
            batch = hf_tokenizer(
                chunk,
                padding=True,
                truncation=True,
                max_length=MAX_LEN,
                return_tensors='pt',
            )
            logits = model(**batch).logits.float().cpu().numpy()
            all_probs.append(softmax(logits))
    return np.vstack(all_probs)


def create_ort_session(model_path: Path, intra_threads: int) -> ort.InferenceSession:
    """Create CPU InferenceSession with explicit intra/inter op thread counts."""
    opts = ort.SessionOptions()
    opts.intra_op_num_threads = intra_threads
    opts.inter_op_num_threads = 1
    opts.add_session_config_entry('session.x64quantprecision', '1')
    return ort.InferenceSession(
        str(model_path),
        sess_options=opts,
        providers=['CPUExecutionProvider'],
    )


def check_int8_weight_range(model_path: Path) -> tuple[int, int]:
    """Verify int8 weight initializers stay within reduce_range bounds [-64, 64]."""
    model = onnx.load(str(model_path))
    mins: list[int] = []
    maxs: list[int] = []
    for init in model.graph.initializer:
        if init.data_type == TensorProto.INT8:
            arr = numpy_helper.to_array(init)
            mins.append(int(arr.min()))
            maxs.append(int(arr.max()))
    if not mins:
        raise ValueError(f'No INT8 initializers found in {model_path}')
    global_min, global_max = min(mins), max(maxs)
    print(f'INT8 initializer weight range: [{global_min}, {global_max}]')
    if global_min < -64 or global_max > 64:
        raise ValueError(
            f'INT8 weights exceed 7-bit reduce_range bounds [-64, 64]: [{global_min}, {global_max}]'
        )
    return global_min, global_max


def run_onnx_batched(
    session: ort.InferenceSession,
    fast_tokenizer: Tokenizer,
    cleaned_texts: list[str],
) -> np.ndarray:
    """Run batched ONNX Runtime inference and return probabilities."""
    input_names = {inp.name for inp in session.get_inputs()}
    all_probs: list[np.ndarray] = []

    for start in range(0, len(cleaned_texts), BATCH_SIZE):
        chunk = cleaned_texts[start : start + BATCH_SIZE]
        encodings = fast_tokenizer.encode_batch(chunk)
        feed: dict[str, np.ndarray] = {
            'input_ids': np.asarray([e.ids for e in encodings], dtype=np.int64),
            'attention_mask': np.asarray(
                [e.attention_mask for e in encodings], dtype=np.int64
            ),
        }
        if 'token_type_ids' in input_names:
            feed['token_type_ids'] = np.asarray(
                [e.type_ids for e in encodings], dtype=np.int64
            )
        logits = session.run(['logits'], feed)[0]
        all_probs.append(softmax(logits.astype(np.float32)))

    return np.vstack(all_probs)


def benchmark_pytorch_single(
    model: AutoModelForSequenceClassification,
    hf_tokenizer: AutoTokenizer,
    raw_texts: list[str],
    num_threads: int,
) -> float:
    """Measure average ms per single review (clean + tokenize + model + softmax)."""
    prev_threads = torch.get_num_threads()
    torch.set_num_threads(num_threads)
    try:
        with torch.no_grad():
            for text in raw_texts[:N_WARMUP_SAMPLES]:
                enc = hf_tokenizer(
                    clean_light(text),
                    truncation=True,
                    max_length=MAX_LEN,
                    return_tensors='pt',
                )
                _ = softmax(model(**enc).logits.float().cpu().numpy())

            timings: list[float] = []
            for text in raw_texts:
                t0 = time.perf_counter()
                cleaned = clean_light(text)
                enc = hf_tokenizer(
                    cleaned,
                    truncation=True,
                    max_length=MAX_LEN,
                    return_tensors='pt',
                )
                logits = model(**enc).logits.float().cpu().numpy()
                _ = softmax(logits)
                timings.append((time.perf_counter() - t0) * 1000.0)
        return float(np.mean(timings))
    finally:
        torch.set_num_threads(prev_threads)


def benchmark_onnx_single(
    model_path: Path,
    fast_tokenizer: Tokenizer,
    raw_texts: list[str],
    intra_threads: int,
) -> float:
    """Measure average ms per single review on ONNX Runtime."""
    session = create_ort_session(model_path, intra_threads=intra_threads)
    input_names = {inp.name for inp in session.get_inputs()}
    fast_tokenizer.no_padding()
    fast_tokenizer.enable_truncation(max_length=MAX_LEN)

    def predict_one(text: str) -> None:
        cleaned = clean_light(text)
        enc = fast_tokenizer.encode(cleaned)
        feed: dict[str, np.ndarray] = {
            'input_ids': np.asarray([enc.ids], dtype=np.int64),
            'attention_mask': np.asarray([enc.attention_mask], dtype=np.int64),
        }
        if 'token_type_ids' in input_names:
            feed['token_type_ids'] = np.asarray([enc.type_ids], dtype=np.int64)
        logits = session.run(['logits'], feed)[0]
        _ = softmax(logits.astype(np.float32))

    for text in raw_texts[:N_WARMUP_SAMPLES]:
        predict_one(text)

    timings: list[float] = []
    for text in raw_texts:
        t0 = time.perf_counter()
        predict_one(text)
        timings.append((time.perf_counter() - t0) * 1000.0)
    return float(np.mean(timings))


def parse_args() -> argparse.Namespace:
    """Parse CLI arguments."""
    parser = argparse.ArgumentParser(
        description='Verify ONNX fp32 and int8 against PyTorch fp32.'
    )
    parser.add_argument(
        '--export-dir',
        type=Path,
        default=REPO_ROOT / 'export' / 'onnx',
        help='Directory containing exported ONNX and tokenizer files.',
    )
    parser.add_argument(
        '--output-csv',
        type=Path,
        default=REPO_ROOT / 'docs' / 'assets' / 'app' / 'onnx_verification.csv',
        help='Destination CSV path for verification metrics.',
    )
    return parser.parse_args()


def main() -> None:
    """Run parity, accuracy/F1, file size, and CPU latency verification."""
    args = parse_args()
    export_dir: Path = args.export_dir.resolve()
    output_csv: Path = args.output_csv.resolve()
    output_csv.parent.mkdir(parents=True, exist_ok=True)

    dataset_path = REPO_ROOT / 'data' / 'processed' / 'dataset_split.csv'
    raw_texts, true_labels = load_evaluation_data(dataset_path, N_EVAL_SAMPLES)
    cleaned_texts = [clean_light(t) for t in raw_texts]
    print(f'Loaded {len(raw_texts)} evaluation samples (from {dataset_path.name if dataset_path.exists() else "fallback"}).')

    hf_tokenizer = AutoTokenizer.from_pretrained(MODEL_ID)
    config_path = export_dir / 'config.json'
    tokenizer_json_path = export_dir / 'tokenizer.json'
    config = json.loads(config_path.read_text(encoding='utf-8'))
    pad_id = int(config.get('pad_token_id', 0))
    fast_tokenizer = build_fast_tokenizer(tokenizer_json_path, config_path)

    tokenizer_match_pct = check_tokenizer_parity(
        cleaned_texts,
        hf_tokenizer,
        fast_tokenizer,
        pad_id=pad_id,
    )

    print('Loading PyTorch fp32 model on CPU...')
    pt_model = AutoModelForSequenceClassification.from_pretrained(MODEL_ID).to('cpu').eval()
    safetensors_path = Path(hf_hub_download(repo_id=MODEL_ID, filename='model.safetensors'))
    pt_size_mb = safetensors_path.stat().st_size / (1024 * 1024)

    fast_tokenizer.enable_padding(pad_id=pad_id, pad_token='[PAD]')
    fast_tokenizer.enable_truncation(max_length=MAX_LEN)

    pt_probs = run_pytorch_batched(pt_model, hf_tokenizer, cleaned_texts)

    fp32_path = export_dir / 'model.onnx'
    int8_path = export_dir / 'model_quantized.onnx'
    check_int8_weight_range(int8_path)
    ort_fp32 = create_ort_session(fp32_path, intra_threads=2)
    ort_int8 = create_ort_session(int8_path, intra_threads=2)

    fp32_probs = run_onnx_batched(ort_fp32, fast_tokenizer, cleaned_texts)
    int8_probs = run_onnx_batched(ort_int8, fast_tokenizer, cleaned_texts)

    speed_texts = raw_texts[: min(N_SPEED_SAMPLES, len(raw_texts))]
    pt_ms_2 = benchmark_pytorch_single(pt_model, hf_tokenizer, speed_texts, num_threads=2)
    pt_ms_1 = benchmark_pytorch_single(pt_model, hf_tokenizer, speed_texts, num_threads=1)
    fp32_ms_2 = benchmark_onnx_single(fp32_path, fast_tokenizer, speed_texts, intra_threads=2)
    fp32_ms_1 = benchmark_onnx_single(fp32_path, fast_tokenizer, speed_texts, intra_threads=1)
    int8_ms_2 = benchmark_onnx_single(int8_path, fast_tokenizer, speed_texts, intra_threads=2)
    int8_ms_1 = benchmark_onnx_single(int8_path, fast_tokenizer, speed_texts, intra_threads=1)

    pt_preds = [OFFICIAL_LABELS[i] for i in np.argmax(pt_probs, axis=1)]
    pt_f1 = float(f1_score(true_labels, pt_preds, labels=OFFICIAL_LABELS, average='macro'))

    rows: list[dict[str, object]] = []
    specs = [
        ('pytorch_fp32', pt_probs, pt_size_mb, pt_ms_2, pt_ms_1),
        ('onnx_fp32', fp32_probs, fp32_path.stat().st_size / (1024 * 1024), fp32_ms_2, fp32_ms_1),
        ('onnx_int8', int8_probs, int8_path.stat().st_size / (1024 * 1024), int8_ms_2, int8_ms_1),
    ]

    int8_passed = False
    for name, probs, size_mb, ms_2, ms_1 in specs:
        pred_idx = np.argmax(probs, axis=1)
        preds = [OFFICIAL_LABELS[i] for i in pred_idx]
        agreement_pct = float(np.mean(pred_idx == np.argmax(pt_probs, axis=1)) * 100.0)
        max_diff = float(np.max(np.abs(probs - pt_probs)))
        acc = float(accuracy_score(true_labels, preds))
        f1_macro = float(f1_score(true_labels, preds, labels=OFFICIAL_LABELS, average='macro'))
        f1_delta = f1_macro - pt_f1

        if name == 'pytorch_fp32':
            gate_status = 'BASELINE'
        else:
            passed = (agreement_pct >= AGREEMENT_GATE_PCT) and ((pt_f1 - f1_macro) <= F1_DROP_GATE)
            gate_status = 'PASS' if passed else 'FAIL'
            if name == 'onnx_int8':
                int8_passed = passed

        rows.append(
            {
                'engine': name,
                'n_samples': len(raw_texts),
                'tokenizer_match_pct': round(tokenizer_match_pct, 2),
                'agreement_vs_pytorch_pct': round(agreement_pct, 2),
                'max_prob_diff_vs_pytorch': round(max_diff, 6),
                'accuracy': round(acc, 4),
                'f1_macro': round(f1_macro, 4),
                'f1_delta_vs_pytorch': round(f1_delta, 4),
                'file_size_mb': round(size_mb, 2),
                'avg_ms_2threads': round(ms_2, 2),
                'avg_ms_1thread': round(ms_1, 2),
                'gate_status': gate_status,
            }
        )

    fieldnames = list(rows[0].keys())
    with output_csv.open('w', newline='', encoding='utf-8') as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(rows)

    result_df = pd.DataFrame(rows)
    print('\nVerification summary:')
    print(result_df.to_string(index=False))
    print(f'\nSaved verification metrics to {output_csv}')

    if not int8_passed:
        print(
            'FAIL: onnx_int8 did not meet gate criteria '
            f'(agreement >= {AGREEMENT_GATE_PCT}% and F1 drop <= {F1_DROP_GATE}).'
        )
        sys.exit(2)


if __name__ == '__main__':
    main()
