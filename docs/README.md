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
| 13 | [Deep learning](13-deep-learning.md) | BiLSTM dengan embedding FastText, varian pembanding, evaluasi, model untuk aplikasi |
| 14 | [Transformer](14-transformer.md) | Fine-tuning IndoBERT dan IndoBERTweet, pembersihan ringan, evaluasi, model untuk aplikasi |
| 15 | [Perbandingan Part 1 vs Part 2](15-comparison.md) | Tabel perbandingan, uji signifikansi, analisis kesalahan bersama, biaya deployment |
| 16 | [Aplikasi web](16-app.md) | Tujuan, arsitektur, kontrak API, keputusan desain, pengujian, deployment, dan keterbatasan aplikasi |

## Status singkat

| Komponen | Status |
|---|---|
| Notebook 00 scraping dan pelabelan | Selesai, Save Version v6 (6.007 koreksi label manual): 27.285 berlabel, dataset `app-feedback-ewallet-reviews` versi 4 |
| Notebook 01 EDA dan preprocessing | Selesai, Save Version v8: 27.261 baris, dataset `app-feedback-ewallet-clean` versi 6 |
| Notebook 02 representasi teks | Selesai, Save Version v6: latih 18.901, validasi 2.708, uji 5.652, dataset `app-feedback-ewallet-split` versi 2 |
| Notebook 03 model ML klasik | Selesai, Save Version v3: Linear SVM + TF-IDF kata, F1 macro 0,9317 |
| Notebook 04 word embedding | Selesai, Save Version v3: Word2Vec dan FastText, rata-rata vektor + LR F1 macro Word2Vec 0,8484, FastText 0,8435 |
| Laporan Part 1 | Selesai, dikumpulkan 2 Desember 2026 (angka Save Version lama) |
| Notebook 05 hasil lengkap Part 1 | Selesai, Save Version v2: baseline Part 2 Linear SVM + TF-IDF kata, F1 macro validasi 0,9396, uji 0,9317, test set manual 0,9059 |
| Notebook 06 BiLSTM + FastText | Selesai, Save Version v1: BiLSTM + FastText, F1 macro validasi 0,9332, uji 0,9225, test set manual 0,9125 |
| Notebook 07 IndoBERT | Selesai, Save Version v2: IndoBERTweet base, F1 macro validasi 0,9489, uji 0,9378, test set manual 0,9360 (IndoBERT p1 setara: 0,9468 / 0,9411 / 0,9403) |
| Notebook 08 perbandingan Part 1 vs Part 2 | Selesai, Save Version v1: IndoBERTweet lebih banyak benar dari SVM (McNemar p Holm 0,0074), selisih F1 macro uji +0,0061 belum nyata (bootstrap); unggul nyata atas BiLSTM |
| Aplikasi web (`app/backend` & `app/frontend`) | Selesai di branch `feat/app-ui` (menunggu merge ke `main`): Render (`https://app-feedback-api.onrender.com`, ONNX int8 187,51 MB, puncak Docker batch 64 teks panjang 282,7 MiB), Vercel (`https://app-feedback-classifier.vercel.app`, 13 unit test, 5 E2E Playwright, 5/5 uji asap produksi lulus) |

Tenggat Part 1: 2 Desember 2026.

Riwayat perubahan per tahap ada di [CHANGELOG.md](../CHANGELOG.md).

## Konvensi dokumen

- Ditulis dalam Bahasa Indonesia baku.
- Hal yang masih berupa rencana ditandai dengan kata "rencana" atau "direncanakan".
- Angka hasil eksperimen ditulis setelah notebook dijalankan, disertai versi notebook Kaggle sumbernya.
