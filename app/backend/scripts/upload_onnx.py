"""Upload exported ONNX artifacts to Hugging Face Hub and update model card."""

from __future__ import annotations

import argparse
import csv
import re
import sys
from pathlib import Path

from huggingface_hub import HfApi, hf_hub_download

SCRIPT_DIR = Path(__file__).resolve().parent
BACKEND_DIR = SCRIPT_DIR.parent
REPO_ROOT = BACKEND_DIR.parent.parent

MODEL_ID = 'ziona-zyy/indobertweet-app-feedback-ewallet'
REQUIRED_FILES = (
    'model.onnx',
    'model_quantized.onnx',
    'tokenizer.json',
    'model_config.json',
    'config.json',
)
ONNX_SECTION_RE = re.compile(
    r'\n?## Versi ONNX\b.*?(?=\n## |\Z)',
    flags=re.DOTALL,
)


def build_onnx_section(verification_csv: Path) -> str:
    """Build formal Indonesian Versi ONNX markdown section from verification CSV."""
    rows: list[dict[str, str]] = []
    if verification_csv.exists():
        with verification_csv.open('r', encoding='utf-8') as f:
            rows = list(csv.DictReader(f))

    table_lines = [
        '| Mesin | Kesesuaian (%) | Selisih Prob. Maks | Accuracy | F1 Macro | Ukuran (MB) | Rata-rata ms (2 thread) | Rata-rata ms (1 thread) | Status |',
        '|---|---|---|---|---|---|---|---|---|',
    ]
    for row in rows:
        table_lines.append(
            f"| {row['engine']} | {row['agreement_vs_pytorch_pct']} | "
            f"{row['max_prob_diff_vs_pytorch']} | {row['accuracy']} | "
            f"{row['f1_macro']} | {row['file_size_mb']} | "
            f"{row['avg_ms_2threads']} | {row['avg_ms_1thread']} | "
            f"{row['gate_status']} |"
        )

    table_block = '\n'.join(table_lines) if rows else '_Hasil verifikasi belum tersedia._'

    return (
        '\n## Versi ONNX\n\n'
        'Subfolder `onnx/` menyediakan berkas model terkonversi untuk inferensi CPU tanpa PyTorch:\n\n'
        '- `model.onnx`: ONNX fp32 (opset 17).\n'
        '- `model_quantized.onnx`: ONNX int8 hasil kuantisasi dinamis (`QInt8`, `per_channel=True`, `reduce_range=True`, mengecualikan 12 node FFN `output/dense/MatMul`).\n'
        '- `tokenizer.json`, `config.json`, dan `model_config.json`: konfigurasi tokenizer dan prapemrosesan `clean_light`.\n\n'
        '### Cara pakai singkat\n\n'
        '1. Unduh berkas dari subfolder `onnx/` memakai `huggingface_hub.hf_hub_download`.\n'
        '2. Jalankan prapemrosesan `clean_light` sesuai `model_config.json`.\n'
        '3. Tokenisasi dengan `tokenizers.Tokenizer.from_file("tokenizer.json")` (`max_length=128`).\n'
        '4. Jalankan inferensi dengan `onnxruntime.InferenceSession("model_quantized.onnx", providers=["CPUExecutionProvider"])`.\n\n'
        '### Hasil verifikasi\n\n'
        f'{table_block}\n'
    )


def merge_readme_section(existing_readme: str, onnx_section: str) -> str:
    """Replace existing Versi ONNX section or append it cleanly."""
    cleaned = ONNX_SECTION_RE.sub('', existing_readme).rstrip()
    return f'{cleaned}\n{onnx_section}'


def validate_export_dir(export_dir: Path) -> None:
    """Verify all required ONNX artifacts exist locally before upload."""
    missing = [name for name in REQUIRED_FILES if not (export_dir / name).is_file()]
    if missing:
        raise FileNotFoundError(
            f'Missing required files in {export_dir}: {", ".join(missing)}'
        )


def parse_args() -> argparse.Namespace:
    """Parse CLI arguments."""
    parser = argparse.ArgumentParser(
        description='Upload ONNX folder to Hugging Face Hub and update model card.'
    )
    parser.add_argument(
        '--export-dir',
        type=Path,
        default=REPO_ROOT / 'export' / 'onnx',
        help='Directory containing exported ONNX artifacts.',
    )
    parser.add_argument(
        '--verification-csv',
        type=Path,
        default=REPO_ROOT / 'docs' / 'assets' / 'app' / 'onnx_verification.csv',
        help='Path to verification CSV used in the model card.',
    )
    parser.add_argument(
        '--repo-id',
        default=MODEL_ID,
        help='Target Hugging Face model repository ID.',
    )
    parser.add_argument(
        '--dry-run',
        action='store_true',
        help='Preview files and README section without contacting Hugging Face Hub.',
    )
    return parser.parse_args()


def main() -> None:
    """Upload export/onnx/ to subfolder onnx/ and update README.md on Hub."""
    args = parse_args()
    export_dir: Path = args.export_dir.resolve()
    verification_csv: Path = args.verification_csv.resolve()

    validate_export_dir(export_dir)
    onnx_section = build_onnx_section(verification_csv)

    if args.dry_run:
        print(f'[DRY RUN] Verified files in {export_dir}: {", ".join(REQUIRED_FILES)}')
        print('[DRY RUN] Generated model card section:\n')
        print(onnx_section)
        return

    api = HfApi()
    try:
        user_info = api.whoami()
        username = user_info.get('name', 'authenticated user')
    except Exception as exc:  # noqa: BLE001
        print(
            'Autentikasi Hugging Face belum aktif. Jalankan "huggingface-cli login" '
            '(atau "hf auth login") di terminal terlebih dahulu.',
            file=sys.stderr,
        )
        print(f'Detail: {exc}', file=sys.stderr)
        sys.exit(1)

    print(f'Authenticated on Hugging Face Hub as: {username}')
    print(f'Uploading {export_dir} to {args.repo_id}/onnx ...')
    api.upload_folder(
        folder_path=str(export_dir),
        path_in_repo='onnx',
        repo_id=args.repo_id,
        repo_type='model',
        commit_message='Add ONNX fp32 and int8 quantized models',
    )

    readme_local = Path(
        hf_hub_download(repo_id=args.repo_id, filename='README.md')
    )
    updated_readme = merge_readme_section(
        readme_local.read_text(encoding='utf-8'),
        onnx_section,
    )
    print(f'Updating README.md on {args.repo_id} ...')
    api.upload_file(
        path_or_fileobj=updated_readme.encode('utf-8'),
        path_in_repo='README.md',
        repo_id=args.repo_id,
        repo_type='model',
        commit_message='Document ONNX version and verification results',
    )
    print('Upload and model card update completed.')


if __name__ == '__main__':
    main()
