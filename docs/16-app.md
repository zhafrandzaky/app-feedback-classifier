# 16. Aplikasi Web Klasifikasi Ulasan

Dokumen ini menjelaskan rancangan, implementasi, kontrak API, keputusan teknis, pengujian, serta deployment aplikasi web klasifikasi ulasan pengguna aplikasi dompet digital (*e-wallet*) Indonesia menggunakan model IndoBERTweet yang dikuantisasi ke ONNX int8.

## Tujuan

Menyediakan antarmuka web yang dapat langsung dibuka oleh penguji maupun tim pengembang tanpa instalasi lokal untuk mengelompokkan ulasan pengguna (`DANA`, `GoPay`, `OVO`, `ShopeePay`) ke lima kategori resmi: `Permintaan Fitur`, `Bug Aplikasi`, `Desain Antarmuka`, `Performa Aplikasi`, dan `Keamanan Aplikasi`.

## Arsitektur

![Diagram arsitektur aplikasi](assets/app/arsitektur.svg)

| Komponen | Lokasi | Stack | Peran | Hosting |
|---|---|---|---|---|
| Antarmuka web | `app/frontend/` | Next.js 16 (App Router), TypeScript `strict`, Tailwind CSS, shadcn/ui, Recharts, Lucide | Input satu/banyak ulasan, unggah CSV, visualisasi grafik, rekap lokal | Vercel (`https://app-feedback-classifier.vercel.app`) |
| Layanan inferensi | `app/backend/` | Python 3.11, Flask, Flask-CORS, ONNX Runtime int8, `tokenizers`, Gunicorn (`1` worker, `2` thread) | Prapemrosesan `clean_light`, tokenisasi, inferensi `/health`, `/predict`, `/predict/batch` | Render Free (`https://app-feedback-api.onrender.com`) |
| Artefak model | Hugging Face Hub (`onnx/`) | `model_quantized.onnx` (187,51 MB), `tokenizer.json`, `model_config.json`, `config.json` | Bobot IndoBERTweet terkuantisasi int8 (`reduce_range=True`) | [`ziona-zyy/indobertweet-app-feedback-ewallet`](https://huggingface.co/ziona-zyy/indobertweet-app-feedback-ewallet) |

Proxy *same-origin*:

- Browser tidak memanggil URL Render secara langsung. Seluruh permintaan ke `/api/backend/:path*` diteruskan dari domain frontend sendiri melalui `rewrites` di [next.config.ts](../app/frontend/next.config.ts) menuju `${API_URL}/:path*`.
- Pendekatan ini menghindarkan pemblokiran lintas domain oleh ekstensi pemblokir iklan serta mengurangi ketergantungan pada CORS browser; `ALLOWED_ORIGINS` (`http://localhost:3000,https://app-feedback-classifier.vercel.app`) di backend tetap disetel sebagai cadangan untuk akses lintas domain langsung.

## Alur data dari teks ke label

1. **Masukan pengguna**: pengguna memasukkan satu ulasan (atau beberapa baris / berkas CSV berkolom wajib `text` dan kolom opsional `app`) di halaman `/`, lalu dikirim dalam potongan hingga 16 ulasan per permintaan (`CHUNK_SIZE = 16`).
2. **Prapemrosesan (`clean_light`)**: backend menjalankan fungsi `clean_light` (`app/backend/app/text_cleaning.py`) yang identik dengan `notebooks/07_indobert.ipynb` (normalisasi NFKC, penggantian URL dan HTML entity, penanganan emoji, konversi huruf kecil, perataan huruf berulang, dan perapian spasi).
3. **Tokenisasi dan potongan mini-batch**: teks dibersihkan lalu diurutkan sementara menurut panjang karakter dan diproses per potongan `MINI_BATCH_SIZE = 8` dengan padding dinamis (`length=None`) sampai batas `max_len = 128` token.
4. **Inferensi ONNX Runtime**: sesi `model_quantized.onnx` dijalankan dengan `intra_op_num_threads = 1`, `enable_cpu_mem_arena = False`, `enable_mem_pattern = False`, `session.x64quantprecision = "1"`, dan lock antar-thread agar alokasi memori tidak menumpuk.
5. **Pascapemrosesan probabilitas**: logit dinormalisasi dengan fungsi `softmax` menjadi lima nilai probabilitas (dibulatkan 4 desimal). Jika peringkat kedua `>= 0,30`, `second_label` disertakan; jika probabilitas tertinggi `< 0,50`, `low_confidence` bernilai `true`.
6. **Penyajian dan penyimpanan**: respons JSON dikembalikan ke antarmuka untuk ditampilkan beserta grafik keyakinan dan disimpan di `localStorage` browser (`app-feedback-rekap-v1`, maksimal 2.000 ulasan) untuk halaman `/rekap`.

## Kontrak API

Seluruh respons dan galat menggunakan format JSON UTF-8. Rincian implementasi ada di [app/backend/README.md](../app/backend/README.md).

- `GET /health`: mengembalikan status kesiapan (`ready: true/false`), `engine: "onnx-int8"`, repo model, lima label resmi, `second_label_threshold: 0.3`, `max_batch_size: 64`, `max_text_chars: 2000`, dan versi `1.0.0`. Status `200` bila siap, `503` bila belum siap.
- `POST /predict`: menerima `{"text": "..."}` (maksimal `2.000` karakter) dan mengembalikan `text`, `clean_text`, `label`, `confidence`, `probabilities` (5 label sesuai urutan resmi), `second_label`, `low_confidence`, `truncated`, serta `elapsed_ms`. Contoh keluaran nyata tersedia di [13_contoh_respons_api.txt](assets/app/13_contoh_respons_api.txt).
- `POST /predict/batch`: menerima `{"texts": ["...", ...]}` (maksimal `64` ulasan per permintaan, masing-masing maksimal `2.000` karakter) dan mengembalikan `{"results": [...], "count": N, "elapsed_ms": ...}`.
- Format galat standar (`400`, `413`, `422`, `503`): `{"error": {"code": "<KODE>", "message": "<pesan bahasa Indonesia>"}}`.

## Keputusan desain

1. **Ambang label kedua `0,30`**: dipilih dari hasil analisis label kedua di `notebooks/07_indobert.ipynb` (muncul pada `1,61%` ulasan uji). Ketika dua topik muncul bersamaan (misalnya error QRIS sekaligus dugaan keamanan saldo), chip `"Juga terkait"` memberi sinyal tambahan tanpa mengubah klasifikasi utama.
2. **Ambang keyakinan rendah `0,50`**: apabila probabilitas peringkat pertama di bawah `0,50`, panel menampilkan peringatan bahwa model kurang yakin dan menyebut dua kategori teratas agar pengguna memeriksa teks secara manual.
3. **Rekap disimpan di browser (`localStorage`)**: seluruh riwayat sesi pada halaman `/rekap` disimpan secara lokal hingga `2.000` ulasan agar aplikasi bersifat *stateless* tanpa basis data eksternal dan tidak mengirim ulang riwayat pribadi ke server.
4. **Kuantisasi ONNX int8 (`reduce_range=True` + pengecualian 12 node FFN)**: model fp32 (`421,96 MB`) melebihi kapasitas aman kontainer Render Free (`512 MB`), sedangkan kuantisasi int8 standar U8S8 mengalami saturasi accumulator 16-bit pada CPU tanpa instruksi VNNI. Pengaturan `reduce_range=True` (bobot `[-64, 64]`), pengecualian 12 node FFN output (`MatMul` / `Gemm`), dan `session.x64quantprecision = "1"` menghasilkan prediksi yang sesuai dengan PyTorch acuan di CPU non-VNNI:

| Mesin inferensi | Kesesuaian vs PyTorch (1.000 sampel) | Selisih prob. maks | Accuracy | F1 macro | Ukuran | CPU 2 thread | CPU 1 thread | Status |
|---|---|---|---|---|---|---|---|---|
| PyTorch fp32 (acuan) | 100,0% | 0,00000 | 0,945 | 0,9380 | 421,78 MB | 36,16 ms | 62,68 ms | Acuan |
| ONNX fp32 | 100,0% | 0,00001 | 0,945 | 0,9380 | 421,96 MB | 30,41 ms | 52,95 ms | Lulus |
| ONNX int8 (`reduce_range=True`) | 99,1% | 0,49473 | 0,949 | 0,9491 | 187,51 MB | 17,69 ms | 29,65 ms | Lulus |

5. **Manajemen memori batch di batas 512 MB**: pemrosesan batch awal 32 teks menyentuh `495,0 MiB` di Docker karena retensi arena glibc dan ukuran padding. Dengan `MINI_BATCH_SIZE = 8`, padding dinamis per potongan, `MALLOC_ARENA_MAX=2`, `MALLOC_MMAP_THRESHOLD_=131072`, `gc.collect()` + `malloc_trim(0)`, dan Gunicorn `--threads 2` (diukur pada kontainer Docker `--memory=512m` dengan batch `64` ulasan panjang `1.400` karakter / `128` token penuh, `elapsed_ms = 7.309,6 ms`):
   - Memori idle: `262,4 MiB`.
   - Puncak saat batch 64 ulasan panjang: **`282,7 MiB`** (di bawah batas `< 450 MB`).
   - Pasca-batch: `262,3 MiB`.

## Hosting dan cold start

- Backend berjalan pada layanan Render Free (Docker, region Singapura, batas RAM `512 MB`) yang otomatis tertidur setelah tidak menerima permintaan selama beberapa waktu. *Cold start* memakan waktu sekitar 1 menit (model sudah diunduh saat *build* Docker sehingga startup tidak mengunduh ulang dari Hugging Face Hub).
- Frontend menangani *cold start* lewat `ApiHealthProvider` ([api-health-provider.tsx](../app/frontend/src/components/api-health-provider.tsx)):
  - Mengulang `GET /api/backend/health` setiap `5` detik hingga maksimal `120` detik dan menampilkan banner progres `"Membangunkan server, sekitar 1 menit"`.
  - Tombol `Prediksi` tetap dapat ditekan saat menunggu dan otomatis melanjutkan begitu server siap (timeout permintaan `60` detik).
  - Setelah siap, browser mengirim ping `/api/backend/health` setiap `10` menit (`600.000 ms`) selama tab terbuka agar server tetap aktif saat demonstrasi.

## Cara menjalankan lokal

### 1. Backend (`app/backend`)

```bash
cd app/backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt -r requirements-dev.txt
python scripts/download_model.py
flask --app wsgi run --port 7860
```

### 2. Frontend (`app/frontend`)

```bash
cd app/frontend
npm install
cp .env.example .env.local
npm run dev
```

Isi `app/frontend/.env.local` dengan `API_URL=http://localhost:7860` dan `NEXT_PUBLIC_API_URL=http://localhost:7860` (buka `http://localhost:3000`).

## Cara deploy

- **Backend (Render)**: melalui Blueprint [`render.yaml`](../render.yaml) (`New > Blueprint`, pilih repo `app-feedback-classifier`, `rootDir: app/backend`, `plan: free`, `region: singapore`). Setelah PR digabung ke `main`, ubah field `branch` pada `render.yaml` dari `feat/app-ui` ke `main`.
- **Frontend (Vercel)**: hubungkan repo dengan Root Directory `app/frontend`, tambahkan Environment Variables `API_URL` dan `NEXT_PUBLIC_API_URL` bernilai `https://app-feedback-api.onrender.com` sebelum build, lalu atur Production Branch ke `main` setelah PR digabung (panduan rinci ada di [app/frontend/README.md](../app/frontend/README.md)).

## Tautan produksi

- Frontend (Vercel): [`https://app-feedback-classifier.vercel.app`](https://app-feedback-classifier.vercel.app)
- Backend API (Render): [`https://app-feedback-api.onrender.com`](https://app-feedback-api.onrender.com) (`GET /health`)
- Model ONNX (Hugging Face Hub): [`ziona-zyy/indobertweet-app-feedback-ewallet`](https://huggingface.co/ziona-zyy/indobertweet-app-feedback-ewallet)

## Pengujian

Tanggal uji terakhir: 6 Desember 2026 (`2026-12-06`), dijalankan pada cabang `feat/app-ui`.

| No | Item pengujian | Hasil teramati | Tanggal uji | Status |
|---|---|---|---|---|
| 1 | Backend unit dan integrasi (`pytest -q`) | 20 pengujian lulus dalam 5,03 detik (termasuk uji batch 20 teks `MINI_BATCH_SIZE = 8`) | 2026-12-06 | Lulus |
| 2 | Backend linter (`ruff check .`) | Semua pemeriksaan lulus tanpa temuan | 2026-12-06 | Lulus |
| 3 | Puncak memori Docker lokal batch 64 teks panjang (`docker stats`, `--memory=512m`) | Idle `262,4 MiB`, puncak `282,7 MiB`, pasca-batch `262,3 MiB` (`elapsed_ms = 7.309,6 ms`) | 2026-12-06 | Lulus |
| 4 | Frontend unit test format persen id-ID (`src/lib/format.test.ts`) | `0.9132` diformat menjadi `"91,3%"`; kata aksesibel `"91,3 persen"` | 2026-12-06 | Lulus |
| 5 | Frontend unit test logika rekap (`src/lib/recap-stats.test.ts`) | Hitung label utama saja vs gabungan dengan label kedua serta label ujung batang terverifikasi | 2026-12-06 | Lulus |
| 6 | Frontend unit test parser CSV (`src/lib/csv-parser.test.ts`) | Kolom `text` wajib, `app` opsional dan ternormalisasi, baris kosong diabaikan, CSV tanpa `text` ditolak | 2026-12-06 | Lulus |
| 7 | Frontend unit test panel hasil (`src/components/single-result-panel.test.tsx`) | Render dengan Testing Library memverifikasi teks `"91,3%"`, `aria-label`, dan chip `"Juga terkait"` | 2026-12-06 | Lulus |
| 8 | Frontend lint & TypeScript (`npm run lint && npm run typecheck`) | 0 peringatan ESLint, 0 galat TypeScript (`strict: true`, 0 `any`) | 2026-12-06 | Lulus |
| 9 | Frontend production build (`npm run build`) | Next.js 16.5.0 (Turbopack) membangun rute `/`, `/_not-found`, `/rekap`, `/tentang` tanpa galat | 2026-12-06 | Lulus |
| 10 | E2E Playwright: prediksi satu ulasan (`e2e/app.spec.ts`) | Menampilkan label, persentase (`99,9%`), dan grafik tingkat keyakinan | 2026-12-06 | Lulus |
| 11 | E2E Playwright: ambang label kedua >= 0,30 (`e2e/app.spec.ts`) | Chip `"Juga terkait"` tampil saat >= 0,30 (`34,0%`) dan tidak tampil saat < 0,30 | 2026-12-06 | Lulus |
| 12 | E2E Playwright: unggah CSV 10 baris Lampiran B (`e2e/fixtures/sample.csv`) | Tabel hasil batch dan halaman `/rekap` terisi 10 ulasan | 2026-12-06 | Lulus |
| 13 | E2E Playwright: penanganan galat API 400 dan jaringan mati (`e2e/app.spec.ts`) | Pesan galat tampil jelas pada HTTP 400 dan kegagalan jaringan | 2026-12-06 | Lulus |
| 14 | E2E Playwright: layout 360 px tanpa scroll horizontal & nol error konsol (`e2e/app.spec.ts`) | `scrollWidth <= innerWidth` dan 0 `console.error`/`pageerror` di `/`, `/rekap`, `/tentang` | 2026-12-06 | Lulus |
| 15 | Uji asap deployment nyata (`scripts/smoke-prod.sh`) | `/health` HTTP 200 (`0,213 s`); 5/5 contoh Lampiran B cocok | 2026-12-06 | Lulus |
| 16 | Uji beban nyata 200 ulasan uji via Vercel + Render (`scripts/screenshots.ts`) | 200/200 ulasan terklasifikasi via proxy produksi tanpa OOM dan tanpa error | 2026-12-06 | Lulus |
| 17 | Pemindaian emoji pada repo dan trailer AI pada commit `main..HEAD` | 0 temuan emoji; seluruh commit beridentitas penulis anggota tim tanpa trailer AI | 2026-12-06 | Lulus |

Total ringkasan pengujian otomatis frontend: 4 berkas / 13 pengujian Vitest + Testing Library lulus (`1,13 s` pada eksekusi setelah perubahan `CHUNK_SIZE`) dan 5 skenario Playwright E2E (`--trace off`) lulus (`4,2 s`).

### Rincian uji asap produksi (`scripts/smoke-prod.sh`)

Target: `https://app-feedback-api.onrender.com` (`GET /health` mengembalikan `HTTP 200`, `ready=True`, `engine=onnx-int8`, `model=ziona-zyy/indobertweet-app-feedback-ewallet`, waktu HTTP `0,213 s`).

| No | Kategori target | Prediksi | Keyakinan | Waktu server | Waktu HTTP | Status |
|---|---|---|---|---|---|---|
| 1 | Permintaan Fitur | Permintaan Fitur | 100,0% | 241,7 ms | 0,401 s | Lulus |
| 2 | Bug Aplikasi | Bug Aplikasi | 99,9% | 193,8 ms | 0,429 s | Lulus |
| 3 | Desain Antarmuka | Desain Antarmuka | 100,0% | 91,5 ms | 0,390 s | Lulus |
| 4 | Performa Aplikasi | Performa Aplikasi | 99,9% | 162,8 ms | 0,365 s | Lulus |
| 5 | Keamanan Aplikasi | Keamanan Aplikasi | 100,0% | 132,2 ms | 0,269 s | Lulus |

## Daftar tangkapan layar

Seluruh berkas berada di `docs/assets/app/` (diambil dari `https://app-feedback-classifier.vercel.app` dengan `deviceScaleFactor: 2` setelah pengisian 200 ulasan uji acak).

| Berkas | Ukuran | Isi |
|---|---|---|
| [01_beranda_kosong.png](assets/app/01_beranda_kosong.png) | 187 KB | Beranda 1440x900 sebelum prediksi |
| [02_hasil_satu_ulasan.png](assets/app/02_hasil_satu_ulasan.png) | 255 KB | Hasil satu ulasan (`Bug Aplikasi` `99,9%`), grafik probabilitas, dan rekap mini |
| [03_label_kedua.png](assets/app/03_label_kedua.png) | 278 KB | Kasus batas dengan chip `"Juga terkait: Keamanan Aplikasi 31,3%"` |
| [05_banyak_ulasan_progres.png](assets/app/05_banyak_ulasan_progres.png) | 167 KB | Unggah CSV saat progres batch berjalan (`16 dari 200 ulasan`) |
| [06_banyak_ulasan_tabel.png](assets/app/06_banyak_ulasan_tabel.png) | 417 KB | Ringkasan dan tabel hasil 200 ulasan |
| [07_rekap.png](assets/app/07_rekap.png) | 422 KB | Halaman Rekap lengkap (200 ulasan) |
| [08_rekap_label_kedua.png](assets/app/08_rekap_label_kedua.png) | 429 KB | Halaman Rekap dengan toggle `"Hitung juga label kedua"` aktif |
| [09_tentang_model.png](assets/app/09_tentang_model.png) | 532 KB | Halaman Tentang model dan dataset lengkap |
| [10_mobile_hasil.png](assets/app/10_mobile_hasil.png) | 234 KB | Tampilan seluler 390x844 hasil satu ulasan |
| [11_tema_gelap.png](assets/app/11_tema_gelap.png) | 256 KB | Hasil satu ulasan pada tema gelap |
| [12_menyiapkan_model.png](assets/app/12_menyiapkan_model.png) | 137 KB | Banner *cold start* saat `/health` menunggu server menyala |
| [13_contoh_respons_api.txt](assets/app/13_contoh_respons_api.txt) | 763 B | Contoh JSON respons `/predict` terformat untuk lampiran laporan |
| [arsitektur.svg](assets/app/arsitektur.svg) | 4,4 KB | Diagram arsitektur Pengguna -> Next.js (Vercel) -> Flask API (Render) -> ONNX + HF Hub |

Catatan: `04_keyakinan_rendah.png` tidak dihasilkan karena tidak satu pun dari 200 ulasan uji acak maupun kalimat uji batas tambahan memiliki probabilitas peringkat pertama di bawah `0,50` pada model produksi.

## Keterbatasan

- **CPU gratis Render Free (0,1 vCPU)**: permintaan `/predict/batch` berisi 64 ulasan sangat panjang (semua terpotong pada 128 token) memakan waktu lebih dari `90` detik per permintaan tunggal di Render Free (`16` ulasan penuh `128` token membutuhkan sekitar `53,4` detik). Karena itu, frontend mengirim batch per `16` ulasan dengan batas timeout `60` detik per permintaan, sehingga ulasan normal (rata-rata jauh lebih pendek dari 128 token) diproses aman tanpa timeout.
- **Cold start ~1 menit**: layanan gratis Render tertidur saat tidak digunakan dan membutuhkan waktu sekitar 1 menit untuk menyala kembali.
- **Bahasa dan domain**: model hanya dilatih pada ulasan e-wallet berbahasa Indonesia (`DANA`, `GoPay`, `OVO`, `ShopeePay`), berskema single-label dengan sinyal label kedua di atas `0,30`, dan tidak menjamin ketepatan pada ulasan sarkastis atau sangat pendek.
- **Penyimpanan lokal**: data pada halaman `/rekap` disimpan di `localStorage` masing-masing browser dan tidak tersinkronisasi antarperangkat.
