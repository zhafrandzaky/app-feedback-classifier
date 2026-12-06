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
| `ALLOWED_ORIGINS` | `http://localhost:3000` (Render Blueprint: `http://localhost:3000,https://app-feedback-classifier.vercel.app`) | Daftar origin CORS dipisah koma |
| `ALLOWED_ORIGIN_REGEX` | (kosong) | Pola regex origin CORS opsional (tidak wajib bila memakai proxy same-origin di Vercel) |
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

- Citra memakai model terkuantisasi `model_quantized.onnx` (int8, `reduce_range=True` rentang bobot `[-64, 64]`, 187,51 MB) bersama `session.x64quantprecision = "1"`, `ORT_THREADS=1`, dan 1 worker Gunicorn (`--threads 2`) untuk mencegah saturasi 16-bit (`VPMADDUBSW`) pada CPU non-VNNI serta menjaga penggunaan RAM; model fp32 (421,96 MB) tidak muat di batas RAM 512 MB.
- `/predict/batch` tetap menerima hingga 64 teks per permintaan, namun inferensi ONNX dijalankan per potongan `MINI_BATCH_SIZE = 8` teks berurutan panjang dengan padding dinamis per potongan (`enable_padding(length=None)`, `max_length = 128`), `enable_cpu_mem_arena = False`, `enable_mem_pattern = False`, lock inferensi antar-thread, serta `gc.collect()` dan `malloc_trim(0)` setelah batch selesai (`MALLOC_ARENA_MAX=2`, `MALLOC_MMAP_THRESHOLD_=131072`). Di sisi frontend, permintaan banyak ulasan juga dibagi per 16 ulasan.
- Berkas model diunduh saat tahap *build* Docker (`python scripts/download_model.py`) agar *cold start* tidak mengunduh ulang dari Hugging Face Hub.
- Konsumsi memori dari uji kontainer Docker lokal (`docker stats --no-stream` dengan batas `--memory=512m`) setelah pembaruan manajemen memori batch: `262,4 MiB` saat idle, puncak **`282,7 MiB`** selama pemrosesan batch 64 ulasan panjang (~1.400 karakter / `truncated = True` pada 128 token, `elapsed_ms = 7.309,6 ms`), dan turun kembali ke `262,3 MiB` setelah batch selesai (di bawah target `< 450 MB`; sebelumnya idle `361,6 MiB` dan puncak batch mencapai `495,0 MiB` tanpa pembatasan arena glibc). Tab Metrics memori di dasbor Render sendiri hanya tersedia pada paket berbayar.

Layanan produksi aktif:

- URL publik: `https://app-feedback-api.onrender.com`
- Hasil verifikasi langsung setelah *redeploy* (6 Des 2026): `GET /health` mengembalikan `200 OK` (`engine: onnx-int8`, `ready: true`, HTTP `0,201 s`); uji `POST /predict` pada 5 contoh resmi plus kalimat uji keluar-sendiri cocok 100% dengan prediksi lokal (selisih probabilitas maksimal `0,0005`, `elapsed_ms` server `49,6`–`165,6 ms`, HTTP total `188,7`–`372,1 ms`).

Langkah deploy melalui Render Dashboard:

1. Buka Render Dashboard, pilih **New** > **Blueprint**.
2. Pilih repositori `app-feedback-classifier` dan branch `main`, lalu klik **Apply**.
3. Setelah status layanan menjadi **Live**, periksa `/health` dan `/predict` untuk memastikan respons sesuai dengan lokal.
4. Layanan mengikuti branch `main` (nilai `branch` di `render.yaml`). Jika layanan dibuat sebelum perubahan ini, samakan juga **Settings** > **Build & Deploy** > **Branch** menjadi `main`.

Mengubah `ALLOWED_ORIGINS` untuk domain frontend Vercel:

1. Di [Render Blueprint](../../render.yaml), `ALLOWED_ORIGINS` sudah disetel menjadi `http://localhost:3000,https://app-feedback-classifier.vercel.app`.
2. Untuk layanan yang sudah Live di Render Dashboard, buka **Environment** > ubah nilai `ALLOWED_ORIGINS` menjadi `http://localhost:3000,https://app-feedback-classifier.vercel.app` > klik **Save** (layanan akan redeploy otomatis).
3. Catatan arsitektur: browser memanggil backend melalui proxy *same-origin* Next.js (`/api/backend/*`), sehingga CORS di backend hanya menjadi cadangan untuk akses lintas domain langsung (misalnya dari `curl` ber-header `Origin` atau klien API lain). `ALLOWED_ORIGIN_REGEX` untuk URL preview Vercel bersifat opsional dan tidak wajib diisi.
