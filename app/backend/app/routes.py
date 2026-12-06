"""Flask HTTP routes for health check and feedback classification."""

from __future__ import annotations

import logging
import time
from typing import Any

from flask import Blueprint, Response, current_app, jsonify, request

from app.config import API_VERSION, LABELS, AppConfig
from app.model import Classifier

logger = logging.getLogger(__name__)
api_bp = Blueprint('api', __name__)


def error_response(code: str, message: str, status_code: int) -> tuple[Response, int]:
    """Return consistent JSON error envelope."""
    return jsonify({'error': {'code': code, 'message': message}}), status_code


def _format_limit(value: int) -> str:
    """Format integer with Indonesian dot thousand separator."""
    return f'{value:,}'.replace(',', '.')


def _get_dependencies() -> tuple[AppConfig, Classifier]:
    """Retrieve AppConfig and Classifier stored on the active Flask app."""
    ext = current_app.extensions['feedback_api']
    return ext['config'], ext['classifier']


@api_bp.get('/health')
def health() -> tuple[Response, int]:
    """Return service readiness, model metadata, and configured limits."""
    config, classifier = _get_dependencies()
    status_code = 200 if classifier.ready else 503
    payload: dict[str, Any] = {
        'status': 'ok' if classifier.ready else 'unavailable',
        'ready': classifier.ready,
        'model': config.model_repo,
        'engine': config.engine_name,
        'labels': list(LABELS),
        'second_label_threshold': classifier.second_label_threshold,
        'max_batch_size': config.max_batch_size,
        'max_text_chars': config.max_text_chars,
        'version': API_VERSION,
    }
    return jsonify(payload), status_code


@api_bp.post('/predict')
def predict() -> tuple[Response, int]:
    """Classify a single app review text."""
    config, classifier = _get_dependencies()
    if not classifier.ready:
        return error_response(
            'MODEL_NOT_READY',
            'Model belum siap melayani permintaan. Coba lagi sebentar.',
            503,
        )

    payload = request.get_json(silent=True)
    if not isinstance(payload, dict) or not isinstance(payload.get('text'), str):
        return error_response(
            'INVALID_JSON',
            "Permintaan harus berupa JSON dengan field 'text' bertipe string.",
            400,
        )

    raw_text = payload['text']
    if not raw_text.strip():
        return error_response(
            'EMPTY_TEXT',
            'Teks ulasan tidak boleh kosong.',
            422,
        )

    if len(raw_text) > config.max_text_chars:
        limit_str = _format_limit(config.max_text_chars)
        return error_response(
            'TEXT_TOO_LONG',
            f'Teks ulasan maksimal {limit_str} karakter.',
            413,
        )

    t0 = time.perf_counter()
    prediction = classifier.predict_batch([raw_text])[0]
    elapsed_ms = round((time.perf_counter() - t0) * 1000.0, 1)
    logger.info('predict count=1 elapsed_ms=%.1f', elapsed_ms)

    return jsonify({**prediction, 'elapsed_ms': elapsed_ms}), 200


@api_bp.post('/predict/batch')
def predict_batch() -> tuple[Response, int]:
    """Classify a batch of app review texts."""
    config, classifier = _get_dependencies()
    if not classifier.ready:
        return error_response(
            'MODEL_NOT_READY',
            'Model belum siap melayani permintaan. Coba lagi sebentar.',
            503,
        )

    payload = request.get_json(silent=True)
    if not isinstance(payload, dict) or not isinstance(payload.get('texts'), list):
        return error_response(
            'INVALID_JSON',
            "Permintaan harus berupa JSON dengan field 'texts' berupa daftar string.",
            400,
        )

    texts = payload['texts']
    if not all(isinstance(item, str) for item in texts):
        return error_response(
            'INVALID_JSON',
            "Semua elemen pada field 'texts' harus bertipe string.",
            400,
        )

    if len(texts) == 0:
        return error_response(
            'EMPTY_TEXT',
            'Daftar ulasan tidak boleh kosong.',
            422,
        )

    if len(texts) > config.max_batch_size:
        return error_response(
            'BATCH_TOO_LARGE',
            (
                f'Maksimal {config.max_batch_size} ulasan per permintaan. '
                'Bagi menjadi beberapa permintaan.'
            ),
            413,
        )

    empty_indices = [idx for idx, text in enumerate(texts) if not text.strip()]
    if empty_indices:
        joined = ', '.join(str(idx) for idx in empty_indices)
        return error_response(
            'EMPTY_TEXT',
            f'Teks ulasan tidak boleh kosong pada indeks: {joined}.',
            422,
        )

    long_indices = [
        idx for idx, text in enumerate(texts) if len(text) > config.max_text_chars
    ]
    if long_indices:
        joined = ', '.join(str(idx) for idx in long_indices)
        limit_str = _format_limit(config.max_text_chars)
        return error_response(
            'TEXT_TOO_LONG',
            f'Teks ulasan maksimal {limit_str} karakter (indeks: {joined}).',
            413,
        )

    t0 = time.perf_counter()
    results = classifier.predict_batch(texts)
    elapsed_ms = round((time.perf_counter() - t0) * 1000.0, 1)
    logger.info('predict_batch count=%d elapsed_ms=%.1f', len(results), elapsed_ms)

    return (
        jsonify(
            {
                'results': results,
                'count': len(results),
                'elapsed_ms': elapsed_ms,
            }
        ),
        200,
    )
