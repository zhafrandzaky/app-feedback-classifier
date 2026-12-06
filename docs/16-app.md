# 16. Aplikasi Web Klasifikasi Ulasan

Dokumen ini merangkum arsitektur aplikasi web (*backend* API dan *frontend* Next.js), alamat deployment produksi, serta hasil pengujian menyeluruh sebelum penggabungan ke cabang utama.

## Ringkasan arsitektur

| Komponen | Lokasi | Stack | Hosting |
|---|---|---|---|
| Backend inferensi | `app/backend/` | Python 3.11, Flask, ONNX Runtime int8 (`reduce_range=True`, 187,51 MB), Gunicorn | Render Free (`https://app-feedback-api.onrender.com`) |
| Antarmuka web | `app/frontend/` | Next.js 16 (App Router), TypeScript strict, Tailwind CSS, shadcn/ui, Recharts, Lucide | Vercel (`https://app-feedback-classifier.vercel.app`) |
| Artefak model | Hugging Face Hub (`onnx/`) | `ziona-zyy/indobertweet-app-feedback-ewallet` | Hugging Face Hub |

Alur komunikasi:

- Browser memanggil backend melalui rute proxy *same-origin* `/api/backend/:path*` di `app/frontend/next.config.ts` yang meneruskan permintaan ke `${API_URL}/:path*`.
- Dengan pola *same-origin*, permintaan dari browser terhindar dari pemblokiran ekstensi pemblokir iklan terhadap domain eksternal dan tidak bergantung pada header CORS browser; `ALLOWED_ORIGINS` (`http://localhost:3000,https://app-feedback-classifier.vercel.app`) di backend tetap disediakan sebagai cadangan untuk akses lintas domain langsung.
- Selama masa pengembangan pada cabang `feat/app-ui`, Vercel dan `render.yaml` diarahkan sementara ke `feat/app-ui` dan diganti ke `main` setelah pull request digabung.

## Cara menjalankan pengujian

```bash
# 1. Pengujian unit & lint backend
cd app/backend
.venv/bin/pytest -q
.venv/bin/ruff check .

# 2. Pengujian unit, lint, typecheck, build, dan E2E frontend
cd ../frontend
npm run test
npm run lint
npm run typecheck
npm run build
npm run test:e2e

# 3. Uji asap ke backend produksi
cd ../..
bash scripts/smoke-prod.sh
```

## Pengujian

Tanggal uji terakhir: 6 Desember 2026 (`2026-12-06`), dijalankan pada cabang `feat/app-ui`.

| No | Item pengujian | Hasil teramati | Tanggal uji | Status |
|---|---|---|---|---|
| 1 | Backend unit dan integrasi (`pytest -q`) | 19 pengujian lulus dalam 3,61 detik | 2026-12-06 | Lulus |
| 2 | Backend linter (`ruff check .`) | Semua pemeriksaan lulus tanpa temuan | 2026-12-06 | Lulus |
| 3 | Frontend unit test format persen id-ID (`src/lib/format.test.ts`) | `0.9132` diformat menjadi `"91,3%"`; kata aksesibel `"91,3 persen"` | 2026-12-06 | Lulus |
| 4 | Frontend unit test logika rekap (`src/lib/recap-stats.test.ts`) | Hitung label utama saja vs gabungan dengan label kedua serta label ujung batang terverifikasi | 2026-12-06 | Lulus |
| 5 | Frontend unit test parser CSV (`src/lib/csv-parser.test.ts`) | Kolom `text` wajib, `app` opsional dan ternormalisasi, baris kosong diabaikan, CSV tanpa `text` ditolak | 2026-12-06 | Lulus |
| 6 | Frontend unit test panel hasil (`src/components/single-result-panel.test.tsx`) | Render dengan Testing Library memverifikasi teks `"91,3%"`, `aria-label`, dan chip `"Juga terkait"` | 2026-12-06 | Lulus |
| 7 | Frontend lint & TypeScript (`npm run lint && npm run typecheck`) | 0 peringatan ESLint, 0 galat TypeScript (`strict: true`, 0 `any`) | 2026-12-06 | Lulus |
| 8 | Frontend production build (`npm run build`) | Next.js 16.5.0 (Turbopack) membangun rute `/`, `/_not-found`, `/rekap`, `/tentang` tanpa galat | 2026-12-06 | Lulus |
| 9 | E2E Playwright: prediksi satu ulasan (`e2e/app.spec.ts`) | Menampilkan label, persentase (`99,9%`), dan grafik tingkat keyakinan | 2026-12-06 | Lulus |
| 10 | E2E Playwright: ambang label kedua >= 0,30 (`e2e/app.spec.ts`) | Chip `"Juga terkait"` tampil saat >= 0,30 (`34,0%`) dan tidak tampil saat < 0,30 | 2026-12-06 | Lulus |
| 11 | E2E Playwright: unggah CSV 10 baris Lampiran B (`e2e/fixtures/sample.csv`) | Tabel hasil batch dan halaman `/rekap` terisi 10 ulasan | 2026-12-06 | Lulus |
| 12 | E2E Playwright: penanganan galat API 400 dan jaringan mati (`e2e/app.spec.ts`) | Pesan galat tampil jelas pada HTTP 400 dan kegagalan jaringan | 2026-12-06 | Lulus |
| 13 | E2E Playwright: layout 360 px tanpa scroll horizontal & nol error konsol (`e2e/app.spec.ts`) | `scrollWidth <= innerWidth` dan 0 `console.error`/`pageerror` di `/`, `/rekap`, `/tentang` | 2026-12-06 | Lulus |
| 14 | Uji asap deployment nyata (`scripts/smoke-prod.sh`) | `/health` HTTP 200 (`0,213 s`); 5/5 contoh Lampiran B cocok | 2026-12-06 | Lulus |
| 15 | Pemindaian emoji pada repo (`app/`, `docs/`, `scripts/`) | 0 temuan emoji pada seluruh berkas aplikasi, skrip, dan dokumentasi | 2026-12-06 | Lulus |

Total ringkasan pengujian otomatis frontend: 4 berkas / 13 pengujian Vitest + Testing Library lulus (`1,28 s`) dan 5 skenario Playwright E2E (`--trace off`) lulus (`4,2 s`).

### Rincian uji asap produksi (`scripts/smoke-prod.sh`)

Target: `https://app-feedback-api.onrender.com` (`GET /health` mengembalikan `HTTP 200`, `ready=True`, `engine=onnx-int8`, `model=ziona-zyy/indobertweet-app-feedback-ewallet`, waktu HTTP `0,213 s`).

| No | Kategori target | Prediksi | Keyakinan | Waktu server | Waktu HTTP | Status |
|---|---|---|---|---|---|---|
| 1 | Permintaan Fitur | Permintaan Fitur | 100,0% | 241,7 ms | 0,401 s | Lulus |
| 2 | Bug Aplikasi | Bug Aplikasi | 99,9% | 193,8 ms | 0,429 s | Lulus |
| 3 | Desain Antarmuka | Desain Antarmuka | 100,0% | 91,5 ms | 0,390 s | Lulus |
| 4 | Performa Aplikasi | Performa Aplikasi | 99,9% | 162,8 ms | 0,365 s | Lulus |
| 5 | Keamanan Aplikasi | Keamanan Aplikasi | 100,0% | 132,2 ms | 0,269 s | Lulus |
