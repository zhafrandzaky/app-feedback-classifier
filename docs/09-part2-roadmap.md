# 09. Rencana Part 2

Status: rencana, menunggu konfirmasi asisten praktikum. Isi dokumen ini diperbarui setelah ketentuan Part 2 diumumkan.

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

Rencana awal, akan disesuaikan dengan framework yang dipilih:

- API inferensi ringan (misalnya FastAPI) yang menerima teks dan mengembalikan label beserta probabilitas.
- Alternatif tanpa server: model klasik atau model Transformer yang dikonversi ke ONNX, atau layanan hosting model seperti Hugging Face Spaces.

## Aplikasi

Framework belum dipilih. Kandidat:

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
| Framework aplikasi | Belum | | |
| Model Transformer | IndoBERT base p1 (`indobenchmark/indobert-base-p1`) sebagai model utama, IndoBERTweet sebagai pembanding; hasil notebook 07 v2: IndoBERTweet terbaik menurut F1 validasi (0,9489), setara dengan IndoBERT p1 | 2026-12-05 | Paling banyak dipakai untuk klasifikasi teks Indonesia, ukuran base cukup ringan untuk backend CPU. Rincian di [14-transformer.md](14-transformer.md) |
| Hosting model | Hugging Face Hub, model publik [`ziona-zyy/indobertweet-app-feedback-ewallet`](https://huggingface.co/ziona-zyy/indobertweet-app-feedback-ewallet) | 2026-12-05 | Dimuat langsung oleh backend Flask di Hugging Face Spaces dengan `from_pretrained` |

Struktur folder `app/` dibuat setelah framework diputuskan.
