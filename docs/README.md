# Dokumentasi Proyek

Dokumentasi teknis dan non-teknis untuk proyek App Feedback Classifier, Kelompok 2 Praktikum NLP.

## Daftar isi

| No | Dokumen | Isi |
|---|---|---|
| 01 | [Gambaran proyek](01-project-overview.md) | Latar belakang, rumusan masalah, tujuan, ruang lingkup |
| 02 | [Dataset](02-dataset.md) | Sumber data, metode scraping, filter, skema kolom, etika |
| 03 | [Pedoman pelabelan](03-labeling-guidelines.md) | Definisi lima label, aturan kata kunci berbobot, kasus batas |
| 04 | [Preprocessing](04-preprocessing.md) | Case folding, regex cleaning, tokenisasi, stopword, stemming, slang |
| 05 | [Ekstraksi fitur](05-feature-extraction.md) | Bag of Words dan TF-IDF |
| 06 | [Model ML klasik](06-classical-ml.md) | Naive Bayes, SVM, Logistic Regression, Random Forest, evaluasi |
| 07 | [Word embedding](07-word-embedding.md) | Word2Vec dan FastText, kemiripan kata, kata di luar kosakata, visualisasi |
| 08 | [Alur kerja Kaggle](08-kaggle-workflow.md) | Urutan menjalankan notebook, Input dan Output, Save Version |
| 09 | [Rencana Part 2](09-part2-roadmap.md) | Deep learning, Transformer, aplikasi web atau mobile |
| 10 | [Tim dan jadwal](10-team-and-timeline.md) | Anggota, pembagian tugas, tenggat |
| 11 | [Panduan kontribusi](11-contributing.md) | Git, branch, commit, review |
| 12 | [Deliverables dan presentasi](12-deliverables-and-presentation.md) | Isi folder pengumpulan, struktur laporan, presentasi |

## Status singkat

| Komponen | Status |
|---|---|
| Notebook 00 scraping dan pelabelan | Selesai, Save Version 3 menjadi dataset `app-feedback-ewallet-reviews` |
| Notebook 01 EDA dan preprocessing | Selesai ditulis, menunggu Save Version di Kaggle |
| Notebook 02 representasi teks | Selesai ditulis, menunggu Save Version di Kaggle |
| Notebook 03 model ML klasik | Selesai, Save Version v1: Linear SVM + TF-IDF kata, F1 macro 0,9647 |
| Notebook 04 word embedding | Save Version v1 selesai (FastText F1 macro 0,8272, Word2Vec 0,8223 pada rata-rata vektor); v2 diperlukan untuk tabel kata mirip dan visualisasi |
| Laporan Part 1 | Belum dimulai |
| Part 2 | Menunggu konfirmasi asisten praktikum |

Tenggat Part 1: 2 Desember 2026.

Riwayat perubahan per tahap ada di [CHANGELOG.md](../CHANGELOG.md).

## Konvensi dokumen

- Ditulis dalam Bahasa Indonesia baku.
- Hal yang masih berupa rencana ditandai dengan kata "rencana" atau "direncanakan".
- Angka hasil eksperimen ditulis setelah notebook dijalankan, disertai versi notebook Kaggle sumbernya.
