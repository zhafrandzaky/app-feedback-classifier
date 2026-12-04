# 05. Ekstraksi Fitur

Notebook: `notebooks/02_text_representation.ipynb` (nama Kaggle `02-text-representation-app-feedback`). Input: `clean_dataset_part1.csv` dari dataset Kaggle `app-feedback-ewallet-clean` (Output notebook 01).

Status: selesai ditulis dan diuji lokal dengan data sintetis berukuran sama. Angka hasil (jumlah fitur, sparsity, term teratas) ditulis di sini setelah Save Version Kaggle.

## Pembagian data

- Split stratified berbasis grup dalam dua tahap (sejak 4 Des 2026), sekitar 70 persen latih, 10 persen validasi, dan 20 persen uji. Tahap 1: `StratifiedGroupKFold(n_splits=5, shuffle=True, random_state=42)`, fold pertama menjadi data uji. Tahap 2: `StratifiedGroupKFold(n_splits=8, shuffle=True, random_state=42)` pada sisa data, fold pertama menjadi data validasi. Grupnya adalah `clean_text`, sehingga ulasan dengan `clean_text` yang sama persis selalu berada di bagian yang sama.
- Data validasi dipakai untuk memilih hyperparameter, *early stopping* model Part 2, dan memeriksa *overfitting*. Data uji hanya dipakai untuk penilaian akhir.
- 260 ulasan berlabel manual (dari 300 yang dilabeli; 40 tidak relevan dan dibuang di notebook 00) (lihat [03-labeling-guidelines.md](03-labeling-guidelines.md#test-set-berlabel-manual)) beserta seluruh grup `clean_text`-nya dikeluarkan dari proses split dan selalu ditempatkan di data uji. Label manualnya disimpan di kolom `label_manual` dan di `manual_test_set.csv`.
- Split dihitung satu kali pada seluruh data dan disimpan sebagai kolom `split` (`train`, `val`, `test`) di `dataset_split.csv`, bersama `row_id` (nomor baris di `clean_dataset_part1.csv`) dan `text_key`. Notebook 03, 04, dan model Part 2 memakai file ini sehingga semua model dilatih dan diuji pada data yang sama.
- Uji lokal 5 Des 2026 (scikit-learn 1.7.2, setara Kaggle, label putaran ketiga): latih 18.901, validasi 2.708, uji 5.652 (termasuk 260 test set manual); fitur kata 30.268, fitur char 13.691. Angka resmi menunggu Save Version notebook 02.
- Vectorizer di-fit hanya pada data latih, lalu dipakai untuk mentransformasi data uji. Ini mencegah kebocoran informasi dari data uji.
- Notebook memeriksa bahwa tidak ada `clean_text` yang muncul di dua bagian sekaligus (harus 0). Sebelum audit 30 Nov 2026, split acak biasa menghasilkan 122 ulasan uji (2,02 persen) yang teksnya sama dengan ulasan latih, sehingga skor uji sedikit terlalu optimis. Ulasan kembar tetap disimpan karena wajar terjadi, hanya tidak boleh terpecah ke bagian yang berbeda.
- Pembagian grup oleh `StratifiedGroupKFold` bergantung pada versi scikit-learn (algoritmanya berubah sejak versi 1.8). Save Version Kaggle "v5 group split" (1 Des 2026, split lama 80/20 sebelum koreksi label) menghasilkan latih 24.853 dan uji 6.205, fitur kata 39.967, fitur char 16.375. Karena itu split resmi adalah `dataset_split.csv` dari Kaggle, dan notebook berikutnya membaca file tersebut, bukan menghitung ulang split.

## Representasi

| Kode | Representasi | Kelas scikit-learn | Parameter utama |
|---|---|---|---|
| `bow` | Bag of Words | `CountVectorizer` | `token_pattern=r'\S+'`, `ngram_range=(1, 2)`, `min_df=2`, `max_df=0.95`, `lowercase=False` |
| `tfidf_word` | TF-IDF kata | `TfidfVectorizer` | Sama dengan BoW, ditambah `sublinear_tf=True`, `smooth_idf=True`, `norm='l2'` |
| `tfidf_char` | TF-IDF char n-gram | `TfidfVectorizer` | `analyzer='char_wb'`, `ngram_range=(3, 5)`, `min_df=5`, `max_df=0.95`, `sublinear_tf=True`, `norm='l2'` |

Alasan parameter:

- `token_pattern=r'\S+'`: `clean_text` sudah ditokenisasi di notebook 01, jadi cukup dipisah per spasi. Pola bawaan scikit-learn membuang token satu huruf.
- `ngram_range=(1, 2)`: bigram menangkap frasa seperti `tidak bisa` dan `saldo hilang`.
- `min_df=2` (kata) dan `min_df=5` (char): membuang term yang terlalu jarang; batas char lebih tinggi karena jumlah potongan huruf jauh lebih banyak.
- `max_df=0.95`: membuang term yang muncul di hampir semua ulasan.
- `sublinear_tf=True`: tf diganti `1 + ln(tf)` agar kata yang diulang dalam satu ulasan tidak mendominasi.
- `char_wb` dengan 3 sampai 5 huruf: potongan hanya diambil di dalam batas kata, sehingga `eror` dan `error` berbagi banyak potongan dan tetap mirip. Ini menangani typo yang lolos koreksi di notebook 01.

BoW dan TF-IDF kata memakai parameter kosakata yang sama sehingga kosakatanya identik; perbedaannya hanya pada bobot.

Rumus TF-IDF yang dijelaskan di laporan: `tfidf(t, d) = tf(t, d) * idf(t)`, dengan `idf(t) = ln((1 + n) / (1 + df(t))) + 1` (default scikit-learn, `smooth_idf=True`), lalu normalisasi L2.

## Yang ditampilkan di notebook

1. Tabel distribusi label per split.
2. Jumlah fitur BoW (unigram dan bigram) dan pengaruh `ngram_range` serta `min_df` terhadap ukuran kosakata.
3. Contoh representasi sparse untuk 5 ulasan (satu per label): format koordinat `(baris, kolom, term, nilai)` dan potongan matriks ulasan x 10 term, untuk ketiga representasi.
4. Nilai IDF terkecil dan terbesar.
5. Ketahanan typo: cosine similarity pasangan kata benar dan salah ketik pada TF-IDF kata dan char n-gram.
6. Tabel perbandingan: jumlah fitur, nilai bukan nol, sparsity, fitur aktif per ulasan, memori, vektor uji kosong, persentase term uji di luar kosakata, waktu fit.
7. Term teratas per label menurut rata-rata TF-IDF dan chi-square (satu label melawan label lain). Grafiknya menampilkan skor chi-square sepuluh term pembeda teratas per label, sehingga panjang batang sesuai urutan peringkat.
8. Proyeksi 2D `TruncatedSVD` dari TF-IDF kata, diwarnai per label.

## Artefak untuk notebook 03

Notebook 02 menyimpan split dan konfigurasi, bukan matriks atau vectorizer hasil pickle:

| File | Isi |
|---|---|
| `dataset_split.csv` | Seluruh kolom `clean_dataset_part1.csv` ditambah `row_id` dan `split` |
| `representation_config.json` | Parameter ketiga vectorizer, `random_state`, `test_size`, kolom teks, urutan `LABELS` |
| `feature_summary.csv`, `top_terms_per_label.csv`, `sparse_examples.csv`, `typo_similarity.csv` | Tabel untuk laporan |
| `figures/*.png` | Grafik 200 dpi |

Alasannya: notebook 03 memakai `Pipeline` (vectorizer + model) yang di-fit ulang pada data latih dengan parameter yang sama, sehingga hasilnya identik dan pipeline dapat langsung disimpan untuk aplikasi Part 2. Fitting vectorizer hanya butuh beberapa detik, dan CSV atau JSON tidak bergantung pada versi scikit-learn seperti file pickle.

## Kelebihan dan kekurangan

| Aspek | Bag of Words | TF-IDF kata | TF-IDF char n-gram |
|---|---|---|---|
| Kesederhanaan | Paling sederhana | Satu langkah tambahan (IDF) | Sederhana, tetapi fitur sulit dibaca manusia |
| Kata umum | Mendominasi | Bobot diturunkan | Bobot diturunkan |
| Panjang ulasan | Ulasan panjang bernilai lebih besar | Dinetralkan normalisasi L2 | Dinetralkan normalisasi L2 |
| Typo dan variasi ejaan | Dianggap kata berbeda | Dianggap kata berbeda | Tahan typo |
| Urutan kata | Hanya lewat bigram | Hanya lewat bigram | Hilang antar kata |
| Makna dan sinonim | Tidak tertangkap | Tidak tertangkap | Tidak tertangkap |
| Dimensi dan biaya | Tinggi, sparse | Sama dengan BoW | Paling tinggi dan paling lambat |

Keterbatasan makna dan sinonim menjadi motivasi notebook 04 (word embedding Word2Vec dan FastText).
