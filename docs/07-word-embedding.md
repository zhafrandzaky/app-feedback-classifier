# 07. Word Embedding

Notebook: `notebooks/04_word_embedding.ipynb` (nama Kaggle `04-word-embedding-app-feedback`). Input: dataset `app-feedback-ewallet-split` (`dataset_split.csv`, output notebook 02). Internet: tidak diperlukan. Accelerator: None.

## Tujuan

Melatih word embedding pada ulasan e-wallet dan membandingkan dua metode, sesuai keputusan kelompok 28 Nov 2026: **Word2Vec** dan **FastText**. Berbeda dengan BoW dan TF-IDF (notebook 02) yang menganggap setiap kata sebagai kolom terpisah, embedding memberi setiap kata vektor padat berdimensi kecil sehingga kata yang dipakai dalam konteks serupa memiliki vektor yang berdekatan.

## Korpus

- Token `clean_text` (dipisah spasi) dari **data latih saja**, memakai kolom `split` yang sama dengan notebook 03. Satu ulasan menjadi satu kalimat.
- Data uji tidak dipakai melatih embedding karena vektornya dipakai sebagai fitur klasifikasi (bagian 12 notebook). Data uji dipakai untuk menguji kata di luar kosakata dan untuk evaluasi.

## Parameter

Kedua model memakai parameter yang sama, sehingga perbedaan hasil berasal dari metodenya.

| Parameter | Nilai | Arti |
|---|---|---|
| `vector_size` | 100 | Dimensi vektor kata |
| `window` | 5 | Jumlah kata konteks di kiri dan kanan |
| `min_count` | 2 | Kata yang muncul kurang dari 2 kali diabaikan (sama dengan `min_df=2` notebook 02) |
| `sg` | 1 | Skip-gram |
| `negative` | 5 | Negative sampling |
| `sample` | 0.001 | Downsampling kata yang sangat sering |
| `epochs` | 20 (full run), 3 (smoke test) | Jumlah putaran pelatihan |
| `seed` | 42 | Reprodusibilitas |
| `workers` | 1 | Satu worker agar hasil deterministik |

Khusus FastText: `min_n=3`, `max_n=6` (n-gram karakter 3 sampai 6 huruf) dan `bucket=200000` (bawaan gensim 2 juta, sekitar 800 MB; dikecilkan karena kosakata hanya sekitar 10 ribu kata). Uji lokal dengan dua nilai `PYTHONHASHSEED` berbeda menghasilkan output yang identik.

## Isi notebook

| Bagian | Isi |
|---|---|
| 4 | Statistik korpus: jumlah ulasan, token, kata unik, rata-rata token per ulasan |
| 5 | Tabel parameter dan contoh n-gram karakter FastText untuk `lemot` |
| 6 | Pelatihan kedua model, kosakata, dimensi, jumlah vektor n-gram, waktu latih |
| 7 | Ukuran matriks vektor, 10 dimensi pertama vektor satu kata, rumus cosine similarity |
| 8 | Tabel 10 kata penting (dua per label, dari fitur pemicu notebook 03) dengan 5 kata paling mirip di setiap model, dan heatmap cosine similarity antarkata. Kata mirip hanya dicari di antara kata dengan frekuensi minimal 10 (`SIMILAR_MIN_COUNT`, `restrict_vocab` gensim) |
| 9 | Cosine similarity pasangan kata berkaitan dan tidak berkaitan, beserta selisih rata-ratanya |
| 10 | Kata di luar kosakata (OOV): persentase token uji yang tidak punya vektor Word2Vec, kata OOV tersering beserta tetangga FastText, dan 10 typo buatan (`lemottt`, `errorr`, dan lainnya) |
| 11 | Visualisasi PCA dan t-SNE 15 kata khas setiap label (dipilih dengan chi-square satu-lawan-sisanya, asosiasi positif, chi-square minimal 10,83), serta silhouette score cosine pada vektor 100 dimensi |
| 12 | Rata-rata vektor kata per ulasan + Logistic Regression (`class_weight='balanced'`) pada split yang sama dengan notebook 03: accuracy, F1 macro, F1 per label |
| 13 | Ringkasan otomatis, penafsiran, keterbatasan, dan tabel perbandingan Word2Vec, FastText, GloVe |
| 14 | Menyimpan hasil |

Kata target per label (dua kandidat pertama yang ada di kosakata):

| Label | Kandidat |
|---|---|
| Permintaan Fitur | `fitur`, `tambah`, `opsi`, `pilih`, `sedia` |
| Bug Aplikasi | `error`, `gagal`, `bug`, `masuk`, `perbaiki` |
| Desain Antarmuka | `tampil`, `iklan`, `ui`, `tombol`, `warna`, `desain` |
| Performa Aplikasi | `lemot`, `lambat`, `lag`, `loading`, `berat` |
| Keamanan Aplikasi | `aman`, `otp`, `bobol`, `hack`, `akun`, `pin` |

## Mode run

| Mode | Data | Epoch |
|---|---|---|
| Smoke test (Run All di editor) | 3.000 ulasan latih, 750 ulasan uji (berstrata) | 3 |
| Full run (Save Version) | Seluruh data latih dan uji | 20 |

Uji lokal dengan data tiruan berukuran sama (31.058 baris, gensim 4.4.0, scikit-learn 1.6.1): smoke test sekitar 15 detik, full run sekitar 25 detik. Save Version v1 dan v2 di Kaggle selesai sekitar 2 sampai 3 menit.

## Hasil resmi

Sumber: Save Version v2 (`scriptVersionId` 376883851, gensim 4.4.0, scikit-learn 1.6.1), versi final notebook 04. Vektor kata v2 identik dengan v1 (`scriptVersionId` 376863804) karena pelatihan deterministik; file `.kv` berbeda byte hanya karena catatan waktu (`lifecycle_events`) yang disimpan gensim.

| Ukuran | Word2Vec | FastText |
|---|---|---|
| Kosakata | 4.670 | 4.670 (+ 200.000 vektor n-gram) |
| Waktu latih (v2; v1: 40,9 dan 78,0 detik) | 32,5 detik | 62,1 detik |
| Rata-rata cosine pasangan berkaitan dikurangi tidak berkaitan | 0,3771 | 0,3553 |
| Typo buatan yang punya vektor | 0 dari 10 | 10 dari 10 (kata asli tetangga pertama pada 9) |
| LR pada rata-rata vektor: accuracy | 0,8635 | 0,8703 |
| LR pada rata-rata vektor: F1 macro | 0,8223 | 0,8272 |
| Rata-rata kata mirip yang sama di kedua model (dari 5) | 3,9 | 3,9 |
| Silhouette 15 kata khas per label (cosine, 100 dimensi) | 0,1619 | 0,1600 |
| Variasi dijelaskan PCA 2 komponen | 19,0 persen | 19,2 persen |

Korpus: 24.853 ulasan latih, 442.279 token. Token uji di luar kosakata Word2Vec: 1,84 persen, tersebar di 22,06 persen ulasan uji. Pembanding: TF-IDF kata + Linear SVM di notebook 03 mencapai F1 macro 0,9647.

Kata mirip dicari di 1.607 dari 4.670 kata (frekuensi minimal 10). Contoh tabel bagian 8 v2:

| Kata | Word2Vec | FastText |
|---|---|---|
| `fitur` | opsi, tambah, usul, menu, saran | opsi, tambah, usul, saran, menu |
| `lemot` | lag, lola, loading, lambat, lama | lag, lambat, loading, lama, berat |
| `lambat` | lemot, lamban, telat, delay, lama | lamban, lemot, hambat, lama, telat |
| `otp` | sms, kode, whatsapp, verifikasi, scurity | sms, kode, whatsapp, verifikasi, scurity |

Pada t-SNE v2, kata khas kelima label membentuk lima kelompok yang jelas di kedua model; kelompok Bug dan Performa berdekatan, dan `iklan` berada dekat kata keluhan seperti `ganggu`.

Hasil v1 untuk tabel kata mirip dan visualisasi tidak dipakai di laporan: pemilihan kata yang digambar meloloskan kata umum (silhouette 0,048 dan 0,044, PCA 15 persen), dan tabel kata mirip memuat banyak kata langka (kedua model hanya berbagi 1,9 dari 5 kata).

## Output

| File | Isi |
|---|---|
| `word2vec.kv` | Vektor kata Word2Vec (`KeyedVectors`) |
| `fasttext.kv`, `fasttext.kv.vectors_ngrams.npy` | Vektor kata dan vektor n-gram FastText (sekitar 80 MB); kedua file harus disimpan bersama |
| `embedding_summary.csv`, `similar_words.csv`, `similar_words_long.csv`, `word_pair_similarity.csv` | Tabel bagian 6, 8, dan 9 |
| `oov_test_words.csv`, `typo_robustness.csv` | Tabel bagian 10 |
| `plot_words.csv`, `cluster_quality.csv` | Kata yang digambar beserta label, skor chi-square, koordinat PCA dan t-SNE, serta silhouette score |
| `embedding_classification.csv` | Hasil bagian 12 |
| `embedding_config.json` | Parameter, ukuran korpus, versi library, mode run |
| `figures/01_similarity_heatmap.png` sampai `04_embedding_classification_f1.png` | Grafik untuk laporan dan slide |

## Perbandingan metode (untuk laporan)

| Metode | Kelebihan | Kekurangan |
|---|---|---|
| Word2Vec | Cepat, sederhana, tetangga kata didominasi kemiripan konteks | Tidak dapat menangani kata di luar kosakata |
| FastText | Memakai subkata, tahan terhadap salah ketik, slang, dan imbuhan | Model lebih besar, latihan lebih lama, tetangga dipengaruhi kemiripan ejaan |
| GloVe | Memakai statistik kemunculan global | Umumnya memakai model pralatih bahasa Inggris atau teks formal; tidak dilatih di notebook ini |

Arsitektur CBOW (`sg=0`) tidak dilatih; perbedaannya dengan skip-gram dijelaskan di bagian 5 notebook. Rencana untuk Part 2: `word2vec.kv` atau `fasttext.kv` dapat dipakai sebagai bobot awal lapisan embedding model LSTM.
