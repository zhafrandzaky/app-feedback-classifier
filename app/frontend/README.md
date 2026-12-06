# Frontend Klasifikasi Ulasan Aplikasi E-Wallet

Antarmuka web berbasis Next.js (App Router, TypeScript strict, Tailwind CSS, shadcn/ui, Recharts, Lucide) untuk mengklasifikasikan ulasan pengguna aplikasi dompet digital (`DANA`, `GoPay`, `OVO`, `ShopeePay`) ke lima kategori resmi menggunakan backend API ONNX (`app/backend`).

URL produksi aktif: `https://app-feedback-classifier.vercel.app`
URL backend produksi: `https://app-feedback-api.onrender.com`

## Arsitektur koneksi dan proxy same-origin

Browser memanggil backend melalui rute proxy *same-origin* Next.js `/api/backend/:path*` yang didefinisikan lewat `rewrites` di [next.config.ts](./next.config.ts). Permintaan ke `/api/backend/health`, `/api/backend/predict`, dan `/api/backend/predict/batch` diteruskan dari domain frontend sendiri ke `${API_URL}/:path*`.

Keuntungan pendekatan ini:

- Permintaan dari browser tidak bersifat lintas domain (*cross-origin*), sehingga bebas dari pemblokir ekstensi iklan (seperti uBlock Origin terhadap domain `*.onrender.com`) dan tidak bergantung pada header CORS browser.
- Pengaturan CORS (`ALLOWED_ORIGINS`) di [backend README](../backend/README.md) tetap dipertahankan sebagai cadangan untuk akses lintas domain langsung ke URL Render. `ALLOWED_ORIGIN_REGEX` untuk domain preview Vercel bersifat opsional dan tidak wajib disetel.

## Variabel lingkungan

Salin `.env.example` menjadi `.env.local` saat menjalankan aplikasi di lokal, dan isi kedua variabel berikut (tanpa garis miring `/` di akhir):

| Variabel | Contoh lokal | Nilai produksi (Vercel) | Keterangan |
|---|---|---|---|
| `API_URL` | `http://localhost:7860` | `https://app-feedback-api.onrender.com` | Target *rewrite* server-side Next.js `/api/backend/:path*` di `next.config.ts` |
| `NEXT_PUBLIC_API_URL` | `http://localhost:7860` | `https://app-feedback-api.onrender.com` | Dibaca oleh `src/lib/config.ts` pada saat *build* untuk validasi konfigurasi API dan fallback `next.config.ts` |

Catatan: `API_URL` dan `NEXT_PUBLIC_API_URL` wajib sudah terisi sebelum `next build` dijalankan karena `rewrites` dan `NEXT_PUBLIC_*` dikompilasi saat tahap *build*.

## Menjalankan secara lokal

Pastikan backend API sudah berjalan (misalnya di `http://localhost:7860`), lalu jalankan frontend:

```bash
cd app/frontend
npm install
cp .env.example .env.local
npm run dev
```

Buka `http://localhost:3000`. Jika ingin menjalankan build produksi secara lokal:

```bash
cd app/frontend
npm run lint
npm run typecheck
npm run build
npm run start
```

## Deploy ke Vercel

Konfigurasi proyek di Vercel Dashboard:

1. Hubungkan repositori `app-feedback-classifier`.
2. Atur **Root Directory** menjadi `app/frontend`.
3. Pilih **Framework Preset**: Next.js (otomatis terdeteksi).
4. Tambahkan Environment Variables untuk **Production** (dan **Preview** bila diperlukan):
   - `API_URL` = `https://app-feedback-api.onrender.com`
   - `NEXT_PUBLIC_API_URL` = `https://app-feedback-api.onrender.com`
5. Pada **Settings** > **Git** > **Production Branch**:
   - Gunakan `feat/app-ui` sementara selama fase pengembangan UI.
   - Setelah pull request `feat/app-ui` digabung ke `main`, ubah **Production Branch** menjadi `main`.
6. Klik **Deploy**. Setiap *push* ke branch produksi akan memicu deploy otomatis di Vercel.

## Mengganti URL backend

- **Di lingkungan lokal**: ubah nilai `API_URL` dan `NEXT_PUBLIC_API_URL` di `app/frontend/.env.local`, lalu hentikan dan jalankan ulang `npm run dev` (atau `npm run build && npm run start`).
- **Di Vercel**:
  1. Buka proyek di Vercel Dashboard > **Settings** > **Environment Variables**.
  2. Perbarui nilai `API_URL` dan `NEXT_PUBLIC_API_URL` ke URL backend baru (tanpa `/` di akhir).
  3. Lakukan **Redeploy** pada tab **Deployments** agar *rewrite* `/api/backend/:path*` dan nilai `NEXT_PUBLIC_API_URL` terkompilasi ulang pada *build* baru.
- **Jika domain frontend ikut berubah**: perbarui `ALLOWED_ORIGINS` di `render.yaml` dan **Environment** > `ALLOWED_ORIGINS` > **Save** pada layanan backend di Render Dashboard agar cadangan CORS tetap sesuai.
