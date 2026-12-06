"""Application configuration loaded from environment variables."""

from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path

LABELS: tuple[str, ...] = (
    'Permintaan Fitur',
    'Bug Aplikasi',
    'Desain Antarmuka',
    'Performa Aplikasi',
    'Keamanan Aplikasi',
)
LOW_CONFIDENCE_THRESHOLD = 0.50
API_VERSION = '1.0.0'

BACKEND_ROOT = Path(__file__).resolve().parent.parent


def _parse_origins(raw: str) -> tuple[str, ...]:
    """Parse comma-separated CORS origins, ignoring empty items."""
    return tuple(item.strip() for item in raw.split(',') if item.strip())


@dataclass(frozen=True)
class AppConfig:
    """Immutable configuration for the Flask inference service."""

    model_repo: str
    model_subfolder: str
    onnx_file: str
    model_dir: Path
    allowed_origins: tuple[str, ...]
    allowed_origin_regex: str
    ort_threads: int
    max_text_chars: int
    max_batch_size: int
    port: int

    @property
    def engine_name(self) -> str:
        """Return short inference engine identifier for /health."""
        lowered = self.onnx_file.lower()
        if 'quantized' in lowered or 'int8' in lowered:
            return 'onnx-int8'
        return 'onnx-fp32'


def load_config() -> AppConfig:
    """Load configuration from environment variables with safe defaults."""
    default_model_dir = BACKEND_ROOT / 'model_cache'
    model_dir_raw = os.environ.get('MODEL_DIR', '').strip()
    model_dir = Path(model_dir_raw) if model_dir_raw else default_model_dir

    ort_threads = max(1, int(os.environ.get('ORT_THREADS', '1')))
    max_text_chars = max(1, int(os.environ.get('MAX_TEXT_CHARS', '2000')))
    max_batch_size = max(1, int(os.environ.get('MAX_BATCH_SIZE', '64')))
    port = int(os.environ.get('PORT', '7860'))

    return AppConfig(
        model_repo=os.environ.get(
            'MODEL_REPO',
            'ziona-zyy/indobertweet-app-feedback-ewallet',
        ).strip(),
        model_subfolder=os.environ.get('MODEL_SUBFOLDER', 'onnx').strip(),
        onnx_file=os.environ.get('ONNX_FILE', 'model_quantized.onnx').strip(),
        model_dir=model_dir,
        allowed_origins=_parse_origins(
            os.environ.get('ALLOWED_ORIGINS', 'http://localhost:3000')
        ),
        allowed_origin_regex=os.environ.get('ALLOWED_ORIGIN_REGEX', '').strip(),
        ort_threads=ort_threads,
        max_text_chars=max_text_chars,
        max_batch_size=max_batch_size,
        port=port,
    )
