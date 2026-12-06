FROM python:3.11-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    MODEL_REPO=ziona-zyy/indobertweet-app-feedback-ewallet \
    MODEL_SUBFOLDER=onnx \
    ONNX_FILE=model_quantized.onnx \
    MODEL_DIR=/app/model_cache \
    ORT_THREADS=1 \
    MAX_TEXT_CHARS=2000 \
    MAX_BATCH_SIZE=64 \
    MALLOC_ARENA_MAX=2 \
    MALLOC_MMAP_THRESHOLD_=131072 \
    PORT=7860

RUN useradd --create-home --shell /bin/bash appuser

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY app ./app
COPY scripts/download_model.py ./scripts/download_model.py
COPY wsgi.py .

RUN mkdir -p /app/model_cache && \
    python scripts/download_model.py && \
    chown -R appuser:appuser /app

USER appuser

EXPOSE 7860

HEALTHCHECK --interval=30s --timeout=10s --start-period=30s --retries=3 \
    CMD python -c "import os, urllib.request; port = os.environ.get('PORT', '7860'); urllib.request.urlopen(f'http://127.0.0.1:{port}/health', timeout=5).read()"

CMD gunicorn -w 1 -k gthread --threads 2 --timeout 120 -b 0.0.0.0:${PORT:-7860} wsgi:app
