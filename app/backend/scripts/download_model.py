"""Download ONNX model and tokenizer artifacts from Hugging Face Hub."""

from __future__ import annotations

import argparse
import os
import shutil
import tempfile
from pathlib import Path

from huggingface_hub import hf_hub_download


def get_default_model_dir() -> Path:
    """Return MODEL_DIR from environment or default app/backend/model_cache."""
    raw = os.environ.get('MODEL_DIR', '').strip()
    if raw:
        return Path(raw)
    return Path(__file__).resolve().parent.parent / 'model_cache'


def download_artifacts(
    model_repo: str,
    subfolder: str,
    onnx_file: str,
    model_dir: Path,
    force: bool = False,
) -> list[Path]:
    """Fetch required ONNX and tokenizer files directly into model_dir."""
    model_dir.mkdir(parents=True, exist_ok=True)
    filenames = (onnx_file, 'tokenizer.json', 'model_config.json', 'config.json')
    saved_paths: list[Path] = []

    with tempfile.TemporaryDirectory() as tmp_cache:
        for filename in filenames:
            dest = model_dir / filename
            if dest.is_file() and not force:
                saved_paths.append(dest)
                continue

            repo_path = f'{subfolder}/{filename}' if subfolder else filename
            downloaded = Path(
                hf_hub_download(
                    repo_id=model_repo,
                    filename=repo_path,
                    cache_dir=tmp_cache,
                )
            )
            shutil.copy2(downloaded, dest)
            saved_paths.append(dest)

    return saved_paths


def parse_args() -> argparse.Namespace:
    """Parse CLI arguments."""
    parser = argparse.ArgumentParser(
        description='Download ONNX artifacts from Hugging Face Hub into MODEL_DIR.'
    )
    parser.add_argument(
        '--force',
        action='store_true',
        help='Re-download files even if they already exist in MODEL_DIR.',
    )
    return parser.parse_args()


def main() -> None:
    """Run model artifact download based on environment configuration."""
    args = parse_args()
    model_repo = os.environ.get(
        'MODEL_REPO',
        'ziona-zyy/indobertweet-app-feedback-ewallet',
    ).strip()
    subfolder = os.environ.get('MODEL_SUBFOLDER', 'onnx').strip()
    onnx_file = os.environ.get('ONNX_FILE', 'model_quantized.onnx').strip()
    model_dir = get_default_model_dir().resolve()

    print(f'Downloading artifacts from {model_repo}/{subfolder} to {model_dir}...')
    paths = download_artifacts(
        model_repo=model_repo,
        subfolder=subfolder,
        onnx_file=onnx_file,
        model_dir=model_dir,
        force=args.force,
    )
    for path in paths:
        size_mb = path.stat().st_size / (1024 * 1024)
        print(f'  {path.name:<24} {size_mb:8.2f} MB')


if __name__ == '__main__':
    main()
