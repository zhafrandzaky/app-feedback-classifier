"""ONNX Runtime inference wrapper for IndoBERTweet app feedback classification."""

from __future__ import annotations

import ctypes
import gc
import json
import threading
from typing import Any

import numpy as np
import onnxruntime as ort
from tokenizers import Tokenizer

from app.config import LABELS, LOW_CONFIDENCE_THRESHOLD, AppConfig
from app.text_cleaning import clean_light

MINI_BATCH_SIZE = 8


def _trim_process_memory() -> None:
    """Release unused heap pages back to the Linux allocator when available."""
    try:
        ctypes.CDLL('libc.so.6').malloc_trim(0)
    except Exception:
        pass


def _softmax(logits: np.ndarray) -> np.ndarray:
    """Compute numerically stable softmax probabilities along axis 1."""
    shifted = logits - np.max(logits, axis=1, keepdims=True)
    exp_values = np.exp(shifted)
    return exp_values / np.sum(exp_values, axis=1, keepdims=True)


class Classifier:
    """Thread-safe ONNX Runtime classifier loaded once at application startup."""

    def __init__(self, config: AppConfig) -> None:
        self.config = config
        self.labels: tuple[str, ...] = LABELS
        self.max_len: int = 128
        self.second_label_threshold: float = 0.30
        self.ready: bool = False
        self._session: ort.InferenceSession | None = None
        self._tokenizer: Tokenizer | None = None
        self._input_names: set[str] = set()
        self._infer_lock = threading.Lock()

    def load(self) -> None:
        """Load model_config.json, tokenizer.json, and ONNX session, then warm up."""
        model_dir = self.config.model_dir
        onnx_path = model_dir / self.config.onnx_file
        tokenizer_path = model_dir / 'tokenizer.json'
        model_config_path = model_dir / 'model_config.json'
        hf_config_path = model_dir / 'config.json'

        for required in (onnx_path, tokenizer_path, model_config_path):
            if not required.is_file():
                raise FileNotFoundError(f'Berkas model tidak ditemukan: {required}')

        model_cfg = json.loads(model_config_path.read_text(encoding='utf-8'))
        loaded_labels = tuple(model_cfg.get('labels', []))
        if loaded_labels != LABELS:
            raise ValueError(
                f'Urutan atau ejaan label tidak cocok: {loaded_labels!r} != {LABELS!r}'
            )

        self.labels = loaded_labels
        self.max_len = int(model_cfg['max_len'])
        self.second_label_threshold = float(model_cfg['second_label_threshold'])

        pad_id = 0
        if hf_config_path.is_file():
            hf_cfg = json.loads(hf_config_path.read_text(encoding='utf-8'))
            pad_id = int(hf_cfg.get('pad_token_id', 0))
            id2label = hf_cfg.get('id2label', {})
            if id2label:
                hf_labels = tuple(
                    id2label.get(str(idx), id2label.get(idx))
                    for idx in range(len(LABELS))
                )
                if hf_labels != LABELS:
                    raise ValueError(
                        f'id2label pada config.json tidak cocok: {hf_labels!r}'
                    )

        tokenizer = Tokenizer.from_file(str(tokenizer_path))
        tokenizer.enable_truncation(max_length=self.max_len)
        tokenizer.enable_padding(pad_id=pad_id, pad_token='[PAD]', length=None)

        opts = ort.SessionOptions()
        opts.intra_op_num_threads = self.config.ort_threads
        opts.inter_op_num_threads = 1
        opts.enable_cpu_mem_arena = False
        opts.enable_mem_pattern = False
        opts.add_session_config_entry('session.x64quantprecision', '1')

        session = ort.InferenceSession(
            str(onnx_path),
            sess_options=opts,
            providers=['CPUExecutionProvider'],
        )

        self._tokenizer = tokenizer
        self._session = session
        self._input_names = {inp.name for inp in session.get_inputs()}

        self.predict_batch(['aplikasi berjalan normal'])
        _trim_process_memory()
        self.ready = True

    def predict_batch(self, texts: list[str]) -> list[dict[str, Any]]:
        """Clean, tokenize, and classify a list of review texts."""
        if self._session is None or self._tokenizer is None:
            raise RuntimeError('Model belum dimuat.')
        if not texts:
            return []

        cleaned_texts = [clean_light(text) for text in texts]
        sorted_indices = sorted(
            range(len(texts)),
            key=lambda idx: len(cleaned_texts[idx]),
        )
        results: list[dict[str, Any] | None] = [None] * len(texts)

        for start in range(0, len(sorted_indices), MINI_BATCH_SIZE):
            chunk_indices = sorted_indices[start : start + MINI_BATCH_SIZE]
            chunk_cleaned = [cleaned_texts[idx] for idx in chunk_indices]
            encodings = self._tokenizer.encode_batch(chunk_cleaned)

            feed: dict[str, np.ndarray] = {
                'input_ids': np.asarray(
                    [enc.ids for enc in encodings],
                    dtype=np.int64,
                ),
                'attention_mask': np.asarray(
                    [enc.attention_mask for enc in encodings],
                    dtype=np.int64,
                ),
            }
            if 'token_type_ids' in self._input_names:
                feed['token_type_ids'] = np.asarray(
                    [
                        enc.type_ids if enc.type_ids else [0] * len(enc.ids)
                        for enc in encodings
                    ],
                    dtype=np.int64,
                )

            with self._infer_lock:
                logits = self._session.run(['logits'], feed)[0].astype(np.float32)
            probs = _softmax(logits)

            for orig_idx, enc, prob_row in zip(
                chunk_indices, encodings, probs, strict=True
            ):
                results[orig_idx] = self._format_prediction(
                    raw_text=texts[orig_idx],
                    clean_text=cleaned_texts[orig_idx],
                    prob_row=prob_row,
                    truncated=bool(enc.overflowing),
                )

            del encodings, feed, logits, probs

        gc.collect()
        _trim_process_memory()
        return [item for item in results if item is not None]

    def _format_prediction(
        self,
        raw_text: str,
        clean_text: str,
        prob_row: np.ndarray,
        truncated: bool,
    ) -> dict[str, Any]:
        """Format model probability vector into API response object."""
        ranked = np.argsort(-prob_row, kind='stable')
        top_idx = int(ranked[0])
        second_idx = int(ranked[1])

        top_prob = float(prob_row[top_idx])
        second_prob = float(prob_row[second_idx])

        second_label: dict[str, Any] | None = None
        if second_prob >= self.second_label_threshold:
            second_label = {
                'label': self.labels[second_idx],
                'probability': round(second_prob, 4),
            }

        probabilities = [
            {'label': label, 'probability': round(float(val), 4)}
            for label, val in zip(self.labels, prob_row, strict=True)
        ]

        return {
            'text': raw_text,
            'clean_text': clean_text,
            'label': self.labels[top_idx],
            'confidence': round(top_prob, 4),
            'probabilities': probabilities,
            'second_label': second_label,
            'low_confidence': bool(top_prob < LOW_CONFIDENCE_THRESHOLD),
            'truncated': truncated,
        }
