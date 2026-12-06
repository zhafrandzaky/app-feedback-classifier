# Backend API Klasifikasi Ulasan

Layanan API berbasis Flask (Python 3.11) untuk mengklasifikasikan ulasan aplikasi e-wallet ke lima kategori resmi menggunakan model ONNX Runtime (`ziona-zyy/indobertweet-app-feedback-ewallet`, subdirektori `onnx/`).

## Tujuan

Menyediakan endpoint inferensi CPU ringan tanpa PyTorch yang dapat dijalankan di Render Free (batas memori 512 MB) dengan prapemrosesan `clean_light` yang identik dengan `notebooks/07_indobert.ipynb`.

## Struktur folder

- `app/__init__.py`: factory aplikasi Flask (`create_app`), konfigurasi CORS, dan penanganan galat JSON.
- `app/config.py`: pembacaan variabel lingkungan dan konstanta label resmi.
- `app/text_cleaning.py`: fungsi prapemrosesan ringan `clean_light`.
- `app/model.py`: kelas `Classifier` untuk memuat model ONNX int8 dan tokenizer sekali saat startup, melakukan warm-up, dan menjalankan `predict_batch`.
- `app/routes.py`: endpoint `/health`, `/predict`, dan `/predict/batch`.
- `wsgi.py`: entrypoint WSGI untuk Gunicorn dan Flask CLI.
- `scripts/download_model.py`: mengunduh berkas ONNX, `tokenizer.json`, `model_config.json`, dan `config.json` dari Hugging Face Hub ke `MODEL_DIR`.
- `tests/`: pengujian unit dan integrasi menggunakan `pytest`.
- `Dockerfile` dan `.dockerignore`: definisi citra kontainer untuk Render Free.

## Variabel lingkungan

Salin `.env.example` menjadi `.env` jika perlu mengubah nilai bawaan:

| Variabel | Bawaan | Keterangan |
|---|---|---|
| `MODEL_REPO` | `ziona-zyy/indobertweet-app-feedback-ewallet` | Repo model publik di Hugging Face Hub |
| `MODEL_SUBFOLDER` | `onnx` | Subfolder berkas ONNX di repo model |
| `ONNX_FILE` | `model_quantized.onnx` | Berkas ONNX yang dimuat (`model.onnx` untuk fp32) |
| `MODEL_DIR` | `./model_cache` (Docker: `/app/model_cache`) | Folder penyimpanan lokal berkas model |
| `ALLOWED_ORIGINS` | `http://localhost:3000` | Daftar origin CORS dipisah koma |
| `ALLOWED_ORIGIN_REGEX` | (kosong) | Pola regex origin CORS opsional (misalnya domain preview Vercel) |
| `ORT_THREADS` | `1` | Jumlah `intra_op_num_threads` ONNX Runtime |
| `MAX_TEXT_CHARS` | `2000` | Batas maksimal karakter per ulasan |
| `MAX_BATCH_SIZE` | `64` | Batas maksimal jumlah ulasan per `/predict/batch` |
| `PORT` | `7860` | Port HTTP server |

## Menjalankan secara lokal

```bash
cd app/backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt -r requirements-dev.txt
python scripts/download_model.py
flask --app wsgi run --port 7860
```

Atau dengan Gunicorn seperti di produksi:

```bash
gunicorn -w 1 -k gthread --threads 4 --timeout 120 -b 0.0.0.0:7860 wsgi:app
```

## Kontrak API

Seluruh respons dan galat berformat JSON UTF-8.

### `GET /health`

Mengembalikan status kesiapan model, nama repo model, mesin inferensi (`onnx-int8`), lima label resmi, `second_label_threshold` (`0.3`), batas batch/karakter, dan versi API. Status `200` jika siap, `503` jika belum siap.

### `POST /predict`

Request:

```json
{"text": "aplikasi sering keluar sendiri pas buka riwayat"}
```

Respons `200`:

- `text`: teks ulasan asli
- `clean_text`: hasil `clean_light`
- `label`: label peringkat pertama
- `confidence`: probabilitas peringkat pertama (4 angka desimal)
- `probabilities`: daftar 5 objek `{label, probability}` sesuai urutan `LABELS`
- `second_label`: objek `{label, probability}` bila probabilitas peringkat kedua >= 0,30, selain itu `null`
- `low_confidence`: `true` bila `confidence < 0.50`
- `truncated`: `true` bila panjang token melebihi `max_len` (128)
- `elapsed_ms`: waktu proses dalam milidetik

### `POST /predict/batch`

Request: `{"texts": ["...", "..."]}` (maksimal 64 ulasan).
Respons `200`: `{"results": [...], "count": 2, "elapsed_ms": ...}`. Item pada `results` sama seperti `/predict` tanpa `elapsed_ms` per item.

### Format galat

Status `400`, `413`, `422`, atau `503` dengan format:

```json
{"error": {"code": "EMPTY_TEXT", "message": "Teks ulasan tidak boleh kosong."}}
```

Kode galat yang digunakan: `INVALID_JSON`, `EMPTY_TEXT`, `TEXT_TOO_LONG`, `BATCH_TOO_LARGE`, `MODEL_NOT_READY`, `NOT_FOUND`, `METHOD_NOT_ALLOWED`, `INTERNAL_ERROR`.

## Pengujian dan lint

```bash
cd app/backend
pytest -q
ruff check .
```

## Membangun dan menguji Docker

```bash
cd app/backend
docker build -t feedback-api .
docker run -d --name feedback-api-test -p 7860:7860 feedback-api
curl http://localhost:7860/health
docker stats --no-stream feedback-api-test
docker rm -f feedback-api-test
```

## Deploy ke Render

Backend dikonfigurasi melalui Blueprint [`render.yaml`](../../render.yaml) di root repositori untuk layanan web Docker gratis (`plan: free`, `region: singapore`, `rootDir: app/backend`, `dockerfilePath: ./Dockerfile`, `dockerContext: .`, `healthCheckPath: /health`, `autoDeployTrigger: commit`).

Catatan penting untuk Render Free (RAM 512 MB):

- Citra memakai model terkuantisasi `model_quantized.onnx` (int8, 187,51 MB) dengan `ORT_THREADS=1` dan 1 worker Gunicorn; model fp32 (421,96 MB) tidak muat di batas RAM 512 MB.
- Berkas model diunduh saat tahap *build* Docker (`python scripts/download_model.py`) agar *cold start* tidak mengunduh ulang dari Hugging Face Hub.
- Uji kontainer lokal mencatat konsumsi memori sebesar 361,6 MiB setelah satu prediksi.

Langkah deploy melalui Render Dashboard:

1. Buka Render Dashboard, pilih **New** > **Blueprint**.
2. Pilih repositori `app-feedback-classifier` dan branch `feat/app-ui`, lalu klik **Apply**.
3. Setelah status layanan menjadi **Live**, catat URL publik (berbentuk `https://app-feedback-api.onrender.com` atau dengan akhiran acak) di bagian ini dan di [docs/09-part2-roadmap.md](../../docs/09-part2-roadmap.md).
4. Setelah pull request `feat/app-ui` digabung ke `main`, perbarui nilai `branch` di `render.yaml` dari `feat/app-ui` menjadi `main`.
