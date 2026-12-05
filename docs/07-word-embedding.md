# 07. Word Embedding

Notebook: `notebooks/04_word_embedding.ipynb` (nama Kaggle `04-word-embedding-app-feedback`). Input: dataset `app-feedback-ewallet-split` versi 2 (`dataset_split.csv`, output notebook 02). Internet: tidak diperlukan. Accelerator: None.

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

Uji lokal dengan data tiruan berukuran sama (31.058 baris, gensim 4.4.0, scikit-learn 1.6.1): smoke test sekitar 15 detik, full run sekitar 25 detik. Save Version di Kaggle selesai sekitar 2 sampai 3 menit.

## Hasil resmi

Sumber: Save Version v3 "v3 train val test" (5 Des 2026, gensim 4.4.0, scikit-learn 1.6.1), input `app-feedback-ewallet-split` versi 2 (label setelah tiga putaran koreksi manual, split latih, validasi, dan uji). Daftar kata, kata mirip, kata di luar kosakata, dan silhouette sama dengan uji lokal; nilai cosine bergeser sekitar 0,0001 dan F1 macro sekitar 0,001 karena perhitungan bilangan pecahan sedikit berbeda antarmesin.

| Ukuran | Word2Vec | FastText |
|---|---|---|
| Kosakata | 3.778 | 3.778 (+ 200.000 vektor n-gram) |
| Waktu latih | 21,6 detik | 41,9 detik |
| Rata-rata cosine pasangan berkaitan dikurangi tidak berkaitan | 0,4027 | 0,3550 |
| Typo buatan yang punya vektor | 0 dari 10 | 10 dari 10 (kata asli tetangga pertama pada 10) |
| LR pada rata-rata vektor: accuracy | 0,8669 | 0,8662 |
| LR pada rata-rata vektor: F1 macro | 0,8484 | 0,8435 |
| Rata-rata kata mirip yang sama di kedua model (dari 5) | 3,6 | 3,6 |
| Silhouette 15 kata khas per label (cosine, 100 dimensi) | 0,2032 | 0,2011 |
| Variasi dijelaskan PCA 2 komponen | 19,5 persen | 19,8 persen |

Korpus: 18.901 ulasan latih, 321.526 token. Token uji di luar kosakata Word2Vec: 2,06 persen, tersebar di 23,92 persen ulasan uji. Pembanding: TF-IDF kata + Linear SVM di notebook 03 (Save Version v3) mencapai F1 macro 0,9317.

Kata mirip dicari di 1.300 dari 3.778 kata (frekuensi minimal 10). Contoh tabel bagian 8:

| Kata | Word2Vec | FastText |
|---|---|---|
| `fitur` | opsi, bluetooth, adakan, tambah, print | opsi, bluetooth, resi, adakan, tambah |
| `lemot` | lag, loading, lambat, kencang, lama | lag, loading, kencang, berat, lambat |
| `lambat` | lemot, lama, delay, aga, hambat | hambat, lemot, lama, obat, delay |
| `otp` | kode, sms, verifikasi, whatsapp, code | kode, verifikasi, sms, code, whatsapp |

Pada t-SNE, kata khas kelima label membentuk lima kelompok yang jelas di kedua model. Kelompok Bug berisi kosakata transaksi (`topup`, `transfer`, `saldo`, `masuk`, `potong`), sedangkan `error`, `bug`, dan `gagal` berada di dekat kelompok Performa, sesuai dengan pasangan label yang paling sering tertukar di notebook 03. `iklan` berada dekat kata keluhan seperti `ganggu`, bukan di kelompok Desain.

### Riwayat versi

| Versi | Input | F1 macro W2V / FT | Catatan |
|---|---|---|---|
| v1 (`scriptVersionId` 376863804) | split "v5 group split", latih 24.853, label aturan | 0,8223 / 0,8272 | Pemilihan kata plot (lift) meloloskan kata umum, silhouette 0,048 |
| v2 (`scriptVersionId` 376883851) | sama dengan v1 | 0,8223 / 0,8272 | Kata plot chi-square dan batas frekuensi kata mirip, silhouette 0,162 |
| v3 "v3 train val test" | split versi 2, latih 18.901, label koreksi manual | 0,8484 / 0,8435 | Versi resmi saat ini |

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
