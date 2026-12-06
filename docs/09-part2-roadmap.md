# 09. Rencana Part 2

Status: implementasi model (`notebooks/06`, `07`, `08`) selesai di `main`, dan aplikasi web (`app/backend`, `app/frontend`) selesai di cabang `feat/app-ui` serta aktif di produksi (menunggu penggabungan PR ke `main`). Rincian aplikasi web terdokumentasi di [16-app.md](16-app.md).

## Perkiraan cakupan

1. Model deep learning dan Transformer.
2. Aplikasi web atau mobile yang memanfaatkan model.

## Model

| Tahap | Kandidat | Catatan |
|---|---|---|
| Deep learning | BiLSTM + FastText (notebook 06), pembanding Word2Vec, BiGRU, embedding acak | Lihat [13-deep-learning.md](13-deep-learning.md) |
| Transformer | IndoBERT (`indobenchmark/indobert-base-p1`), IndoBERTweet, atau DistilBERT multibahasa | Fine-tuning di Kaggle dengan GPU |
| Pembanding | Model klasik terbaik dari notebook 03, dirangkum ulang di notebook 05 (`part1_baseline.csv`: F1 macro validasi, uji, dan test set manual) | Dipakai sebagai baseline |

Evaluasi memakai split yang sama dengan Part 1 agar perbandingan adil, dengan macro F1 sebagai metrik utama.

## Penyajian model

- API inferensi ringan memakai Flask (Python 3.11) dengan inferensi ONNX Runtime int8 di folder `app/backend`, menyediakan endpoint `/health`, `/predict`, dan `/predict/batch` yang menerima teks ulasan dan mengembalikan label beserta probabilitas.
- Berkas model dan ONNX disimpan di Hugging Face Hub (`ziona-zyy/indobertweet-app-feedback-ewallet`) dan diunduh oleh layanan backend di Render Free web service (Docker).

## Aplikasi

Kandidat yang dipertimbangkan sebelum keputusan:

| Framework | Kelebihan | Pertimbangan |
|---|---|---|
| Next.js (TypeScript) | Web, mudah dideploy, ekosistem UI luas | Butuh API model terpisah |
| Flutter | Satu basis kode untuk Android dan iOS, performa baik | Bahasa Dart |
| React Native (TypeScript) | Satu bahasa dengan Next.js, ekosistem npm | Konfigurasi build mobile |

Fitur aplikasi yang direncanakan:

1. Input satu ulasan, tampilkan label, tingkat keyakinan, dan kata yang paling berpengaruh.
2. Unggah file CSV ulasan, tampilkan distribusi kategori.
3. Dashboard ringkas per aplikasi e-wallet.
4. Halaman penjelasan model dan dataset.

Prinsip desain:

- Mengikuti skill `.claude/skills/ui-ux-professional/` dan `.claude/skills/frontend-design/`.
- Ikon dari Lucide atau SVG custom, tanpa emoji.
- Teks antarmuka Bahasa Indonesia, responsif, aksesibel (kontras, fokus keyboard, label form).

## Keputusan yang perlu dicatat

| Keputusan | Pilihan | Tanggal | Alasan |
|---|---|---|---|
| Framework aplikasi | Next.js (TypeScript strict, App Router) + Tailwind CSS + shadcn/ui + Lucide + Recharts, deploy Vercel; backend Flask + ONNX Runtime di folder `app/backend` | 2026-12-04 | Memenuhi brief Part 2 (input, tombol Prediksi, label dan probabilitas, minimal dua visual), web dapat dibuka penguji tanpa instalasi, backend Python dapat memakai tokenizer dan aturan `clean_light` yang sama dengan notebook 07 |
| Model Transformer | IndoBERT base p1 (`indobenchmark/indobert-base-p1`) sebagai model utama, IndoBERTweet sebagai pembanding; hasil notebook 07 v2: IndoBERTweet terbaik menurut F1 validasi (0,9489), setara dengan IndoBERT p1 | 2026-12-05 | Paling banyak dipakai untuk klasifikasi teks Indonesia, ukuran base cukup ringan untuk backend CPU. Rincian di [14-transformer.md](14-transformer.md) |
| Hosting model | Hugging Face Hub, model publik [`ziona-zyy/indobertweet-app-feedback-ewallet`](https://huggingface.co/ziona-zyy/indobertweet-app-feedback-ewallet) | 2026-12-05 | Dimuat langsung oleh backend Flask di Hugging Face Spaces dengan `from_pretrained` |
| Hosting backend | Render Free web service (Docker), [`https://app-feedback-api.onrender.com`](https://app-feedback-api.onrender.com) | 2026-12-06 | Docker dan Gradio Space Hugging Face kini butuh paket berbayar untuk akun gratis; model dan file ONNX (`reduce_range=True`, int8 187,51 MB) tetap di Hugging Face Hub. Setelah optimasi `MINI_BATCH_SIZE=8`, padding dinamis per potongan, dan pembatasan arena glibc, memori Docker lokal idle `262,4 MiB` dan puncak batch 64 ulasan panjang `282,7 MiB` (< 450 MB); prediksi Render cocok 100% dengan lokal |
| Hosting frontend | Vercel, [`https://app-feedback-classifier.vercel.app`](https://app-feedback-classifier.vercel.app) | 2026-12-06 | Root directory `app/frontend`, production branch sementara `feat/app-ui` (ganti ke `main` setelah PR di-merge). Browser memanggil backend lewat proxy same-origin Next.js (`/api/backend/*`), sehingga `ALLOWED_ORIGINS` (`http://localhost:3000,https://app-feedback-classifier.vercel.app`) menjadi cadangan untuk akses langsung dan `ALLOWED_ORIGIN_REGEX` untuk preview bersifat opsional |

Struktur folder `app/` yang diimplementasikan:

- `app/backend/` (Flask API + ONNX Runtime int8)
- `app/frontend/` (Next.js App Router + Tailwind CSS + shadcn/ui + Recharts + Lucide)
