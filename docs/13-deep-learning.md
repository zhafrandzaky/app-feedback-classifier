# 13. Deep Learning: BiLSTM dengan Embedding Pretrained

Notebook: [`notebooks/06_bilstm.ipynb`](../notebooks/06_bilstm.ipynb), Kaggle `06-bilstm-app-feedback`.

Status: notebook selesai ditulis dan diuji lokal (smoke test dan full run di CPU). Angka resmi menunggu Save Version di Kaggle.

## Tujuan

Memenuhi ketentuan Part 2 untuk model *deep learning*: LSTM, BiLSTM, atau GRU dengan *word embedding* Word2Vec atau FastText, lengkap dengan kurva *loss* dan *accuracy*, *confusion matrix*, dan *classification report*, lalu membandingkannya dengan baseline Part 1.

## Data

- Split latih, validasi, dan uji dibaca dari kolom `split` di `dataset_split.csv` (dataset `app-feedback-ewallet-split` versi 2). Tidak ada split ulang.
- Data validasi dipakai untuk *early stopping* dan memilih varian terbaik. Data uji dan test set manual (260 ulasan) hanya dipakai untuk penilaian akhir.
- Masukan model adalah `clean_text` hasil notebook 01. Aplikasi wajib menjalankan preprocessing notebook 01 yang sama sebelum memanggil model.

## Representasi

| Langkah | Pilihan | Alasan |
|---|---|---|
| Tokenisasi | `clean_text.split()` | `clean_text` sudah berupa token |
| Kosakata | Kata dengan frekuensi minimal 2 di data latih, ditambah `<pad>` (0) dan `<unk>` (1) | Sama dengan `min_count` embedding notebook 04; hanya data latih agar tidak bocor |
| Panjang urutan | `MAX_LEN = 50`, *padding* di belakang | Sekitar 98 persen ulasan tidak terpotong |
| Embedding | Matriks `VOCAB_SIZE x 100` diisi vektor FastText (`fasttext.kv` notebook 04); `<pad>` nol, `<unk>` rata-rata vektor | *Pretrained* pada data latih proyek ini; FastText memberi vektor untuk kata typo lewat n-gram huruf |

## Arsitektur

Embedding (100, ikut di-*fine-tune*) -> Dropout 0,3 -> BiLSTM 128 per arah (`pack_padded_sequence` agar `<pad>` tidak dibaca) -> gabungan *hidden state* terakhir kedua arah (256) -> Dropout 0,3 -> Linear 5 label. Framework PyTorch, dipilih agar *backend* aplikasi hanya memuat satu *framework* untuk notebook 06 dan 07.

## Latihan

| Pengaturan | Nilai |
|---|---|
| Loss | *Cross-entropy* berbobot, `class_weight` *balanced* dari data latih |
| Optimizer | Adam, *learning rate* 0,001, *gradient clipping* 1,0 |
| *Batch size* | 64 |
| *Epoch* | Maksimal 20 (smoke test 2), *early stopping* *patience* 3 pada F1 macro validasi, bobot terbaik dikembalikan |
| *Seed* | 42 untuk semua varian; varian terbaik diulang dengan *seed* 43, 44, 45 untuk uji stabilitas |

## Varian

| Varian | Tujuan |
|---|---|
| BiLSTM + FastText | Model utama |
| BiLSTM + Word2Vec | Membandingkan FastText dan Word2Vec |
| BiGRU + FastText | Membandingkan sel LSTM dan GRU |
| BiLSTM + embedding acak | Mengukur manfaat embedding *pretrained* |

Varian terbaik dipilih dengan F1 macro validasi, sama dengan aturan notebook 05.

## Evaluasi

- Kurva *loss*, *accuracy* (latih dan validasi), dan F1 macro validasi per *epoch* untuk setiap varian.
- *Classification report* dan *confusion matrix* (jumlah dan dinormalisasi) pada data uji, ditambah *confusion matrix* test set manual.
- Tabel perbandingan dengan `part1_baseline.csv` notebook 05 dan F1 per label terhadap Linear SVM + TF-IDF kata.
- Pemeriksaan *overfitting* dengan ambang notebook 05 (selisih F1 latih dan validasi 0,03 dan 0,08), kurva *loss* validasi, dan stabilitas antar-*seed*.
- Analisis kesalahan: pasangan label yang tertukar dan contoh salah dengan keyakinan tertinggi.
- Analisis probabilitas untuk aplikasi: berapa ulasan yang memiliki label kedua dengan probabilitas minimal 0,30, akurasi top-2, dan *accuracy* per rentang keyakinan.

## Output untuk aplikasi

Folder `model/` di Output Save Version:

| File | Isi |
|---|---|
| `model.pt` | `state_dict` PyTorch varian terbaik |
| `vocab.json` | Daftar kata, indeks ke kata |
| `model_config.json` | Jenis sel RNN, dimensi, `MAX_LEN`, indeks `<pad>` dan `<unk>`, urutan label, ambang label kedua, skor |

Cara memuat: buat `ReviewRNN` dengan matriks nol berukuran `vocab_size x embed_dim` dari `model_config.json`, lalu `load_state_dict(torch.load('model.pt'))`. Notebook bagian 17 menguji langkah ini dan memberi contoh fungsi `predict_clean_text`.

## Hasil

Diisi setelah Save Version di Kaggle, lengkap dengan nomor versinya.
