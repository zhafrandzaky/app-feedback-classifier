# App Feedback Classifier

Klasifikasi teks ulasan pengguna aplikasi dompet digital (e-wallet) Indonesia ke dalam lima kategori masukan pengembangan aplikasi.

Proyek akhir Praktikum Natural Language Processing, Kelompok 2.

Anggota:

- Muhammad Zhafran Dzaky
- Lufiana
- Muh. Farhan Ramadhan

Pembagian tugas dan jadwal ada di [docs/10-team-and-timeline.md](docs/10-team-and-timeline.md).

## Ringkasan

Masukan pengguna di toko aplikasi berisi informasi berharga bagi tim pengembang, tetapi jumlahnya terlalu banyak untuk dibaca manual. Proyek ini membangun model yang memetakan setiap ulasan ke salah satu kategori berikut:

| Label | Isi masukan |
|---|---|
| Permintaan Fitur | Usulan fitur, menu, atau opsi baru |
| Bug Aplikasi | Error, crash, fungsi tidak berjalan sebagaimana mestinya |
| Desain Antarmuka | Tampilan, tata letak, navigasi, kemudahan penggunaan |
| Performa Aplikasi | Lambat, lemot, loading lama, boros baterai atau memori |
| Keamanan Aplikasi | Akun dibobol, penipuan, OTP, PIN, verifikasi, privasi data |

Sumber data adalah ulasan Google Play untuk empat aplikasi: DANA, GoPay, OVO, dan ShopeePay. Dataset dikumpulkan sendiri melalui scraping lalu dilabeli dengan aturan kata kunci berbobot yang diperiksa manual.

## Struktur repositori

```
app-feedback-classifier/
|-- notebooks/          Notebook Kaggle, berurutan 00 sampai 04 (Part 1)
|-- data/               Penjelasan dataset; file CSV besar tidak di-commit
|   |-- raw/            raw_dataset.csv (text, label, app, rating, date)
|   `-- processed/      clean_dataset_part1.csv (text, clean_text, label)
|-- models/             Artefak model terlatih (tidak di-commit)
|-- reports/figures/    Grafik untuk laporan dan presentasi
|-- docs/               Dokumentasi proyek lengkap
|-- app/                Aplikasi web Next.js + backend API Flask ONNX int8
|-- scripts/            Skrip utilitas (uji asap deployment produksi)
|-- render.yaml         Konfigurasi Render Blueprint untuk layanan backend
|-- .claude/skills/     Panduan kerja untuk asisten AI di repo ini
|-- CLAUDE.md           Aturan repositori
`-- requirements.txt    Dependensi untuk menjalankan notebook secara lokal
```

## Pipeline Part 1

| No | Notebook | Isi | Status |
|---|---|---|---|
| 00 | `00_scraping_dataset.ipynb` | Scraping ulasan Google Play, filter, pelabelan berbasis kata kunci | Selesai, menunggu uji di Kaggle |
| 01 | `01_eda_preprocessing.ipynb` | EDA, case folding, regex cleaning, tokenisasi, stopword, stemming, normalisasi slang | Selesai ditulis, menunggu Save Version di Kaggle |
| 02 | `02_text_representation.ipynb` | Bag of Words, TF-IDF kata, TF-IDF char n-gram, split latih dan uji | Selesai ditulis, menunggu Save Version di Kaggle |
| 03 | `03_classical_ml.ipynb` | Naive Bayes, SVM, Logistic Regression, Random Forest pada BoW, TF-IDF kata, dan TF-IDF char n-gram | Selesai, Save Version v1 |
| 04 | `04_word_embedding.ipynb` | Word2Vec, kemiripan kata, visualisasi PCA atau t-SNE | Direncanakan |
| 05 | `05_part1_results.ipynb` | Hasil lengkap Part 1 dan pemeriksaan overfitting (latih vs validasi vs uji, validasi silang, learning curve, test set manual); baseline resmi Part 2 | Selesai, Save Version v1 |

Penjelasan tiap tahap ada di [docs/](docs/README.md).

Riwayat fitur dan perbaikan per tahap, beserta alasannya, ada di [CHANGELOG.md](CHANGELOG.md).

## Cara menjalankan

Semua notebook dirancang untuk Kaggle.

1. Buat notebook baru di Kaggle, lalu impor file dari folder `notebooks/` (File, Import Notebook).
2. Untuk notebook 00, aktifkan Internet (Settings, Internet on).
3. Opsional: Run All di editor sebagai smoke test singkat (data kecil).
4. Save Version (Save and Run All) untuk full run. Kode tidak perlu diubah; notebook mendeteksi mode dari `KAGGLE_KERNEL_RUN_TYPE`.
5. Jadikan output versi tersebut Kaggle Dataset (tab Output, New Dataset) atau tambahkan langsung sebagai Input notebook berikutnya.

Detail alur kerja Kaggle ada di [docs/08-kaggle-workflow.md](docs/08-kaggle-workflow.md).

Untuk menjalankan secara lokal:

```bash
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
jupyter notebook notebooks/
```

Path `/kaggle/input` dan `/kaggle/working` di sel konfigurasi perlu diganti ke `data/raw` dan `data/processed` saat dijalankan lokal.

## Aplikasi web (Part 2)

Aplikasi klasifikasi ulasan berbasis web menggunakan model IndoBERTweet (`ziona-zyy/indobertweet-app-feedback-ewallet`) terkuantisasi ONNX Runtime int8 (`187,51 MB`):

- Demo web (Vercel): [`https://app-feedback-classifier.vercel.app`](https://app-feedback-classifier.vercel.app)
- Backend API (Render Free, Docker): [`https://app-feedback-api.onrender.com`](https://app-feedback-api.onrender.com)
- Model publik (Hugging Face Hub): [`ziona-zyy/indobertweet-app-feedback-ewallet`](https://huggingface.co/ziona-zyy/indobertweet-app-feedback-ewallet)

Fitur utama antarmuka web:

- Klasifikasi satu ulasan (disertai contoh cepat per kategori, chip `"Juga terkait"` saat probabilitas kedua `>= 0,30`, peringatan keyakinan rendah `< 0,50`, lipatan teks hasil `clean_light`, dan grafik probabilitas).
- Klasifikasi banyak ulasan per baris atau unggah berkas CSV (kolom wajib `text`, kolom opsional `app`), ringkasan distribusi, tabel paginasi, dan unduh hasil CSV.
- Halaman `/rekap` dengan penyimpanan sesi lokal browser hingga `2.000` ulasan, 4 visualisasi distribusi/komposisi/sebaran, serta halaman `/tentang` yang merangkum metrik model Part 1 vs Part 2 dan verifikasi kuantisasi ONNX.

Rincian arsitektur, kontrak API, deployment, dan hasil pengujian tersedia di [docs/16-app.md](docs/16-app.md) serta [app/README.md](app/README.md). Untuk catatan *roadmap* Part 2 lihat [docs/09-part2-roadmap.md](docs/09-part2-roadmap.md).

## Kontribusi

Aturan commit, branch, dan gaya penulisan ada di [CLAUDE.md](CLAUDE.md) dan [docs/11-contributing.md](docs/11-contributing.md).

## Lisensi dan etika data

Repositori ini dibuat untuk keperluan akademik. Ulasan diambil dari halaman publik Google Play dan hanya teks ulasan, rating, tanggal, dan nama aplikasi yang disimpan. Nama pengguna dan identitas pengulas tidak disimpan di dataset final. Lihat [docs/02-dataset.md](docs/02-dataset.md).
