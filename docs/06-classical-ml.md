# 06. Model Machine Learning Klasik

Notebook: `notebooks/03_classical_ml.ipynb`, nama Kaggle `03-ml-classification-app-feedback`.

Status: selesai. Angka resmi dari Save Version v3 "v3 train val test" (5 Des 2026, scikit-learn 1.6.1), output diunduh dan diverifikasi.

## Input

Dataset Kaggle `app-feedback-ewallet-split` versi 2 (Output notebook 02 versi "v6 train val test"):

- `dataset_split.csv`: kolom `split` dibaca apa adanya, **tidak dihitung ulang**, karena hasil `StratifiedGroupKFold` berbeda antarversi scikit-learn (lihat [CHANGELOG](../CHANGELOG.md)). Angka resmi: latih 18.901, validasi 2.708, uji 5.652. Data validasi tidak dipakai di notebook ini.
- `representation_config.json`: parameter ketiga vectorizer dan urutan `LABELS`. Notebook 03 membangun vectorizer dari file ini sehingga representasinya sama persis dengan notebook 02.

Sebelum pelatihan, notebook memeriksa: urutan label sama, tidak ada label asing atau `clean_text` kosong, jumlah latih dan uji sama dengan konfigurasi, dan tidak ada `clean_text` uji yang juga ada di data latih.

## Kombinasi yang dibandingkan

Empat model x tiga representasi = 12 kombinasi, masing-masing sebagai `Pipeline([('vectorizer', ...), ('model', ...)])`, ditambah baseline mayoritas.

| Model | Kelas scikit-learn | Parameter |
|---|---|---|
| Multinomial Naive Bayes | `MultinomialNB` | `alpha=1.0`, bobot kelas lewat `sample_weight` |
| Linear SVM | `LinearSVC` | `C=1.0`, `class_weight='balanced'`, `max_iter=5000` |
| Logistic Regression | `LogisticRegression` | `C=1.0`, `class_weight='balanced'`, `max_iter=3000`, solver `lbfgs` |
| Random Forest | `RandomForestClassifier` | `n_estimators=300` (50 saat smoke test), `class_weight='balanced'`, `n_jobs=-1` |
| Baseline | `DummyClassifier` | `strategy='most_frequent'` (selalu menebak Bug Aplikasi) |

| Representasi | Parameter (dari notebook 02) |
|---|---|
| `bow` | `CountVectorizer`, unigram dan bigram, `min_df=2`, `max_df=0.95` |
| `tfidf_word` | `TfidfVectorizer`, kosakata sama dengan BoW, `sublinear_tf=True`, norma L2 |
| `tfidf_char` | `TfidfVectorizer`, `char_wb` 3 sampai 5 huruf, `min_df=5` |

`random_state=42` dipasang pada semua model yang memiliki unsur acak.

## Penanganan ketidakseimbangan kelas

Sesuai keputusan kelompok, data tidak di-downsample. Bobot kelas dihitung dengan rumus `balanced` scikit-learn, $w_c = n / (k \cdot n_c)$:

- Linear SVM, Logistic Regression, Random Forest: `class_weight='balanced'`.
- Multinomial Naive Bayes tidak punya `class_weight`, sehingga bobot yang sama diberikan per ulasan lewat `sample_weight=compute_sample_weight('balanced', y_train)` saat `fit`.
- Bagian 10 notebook melatih ulang Linear SVM dan Logistic Regression tanpa bobot untuk menunjukkan pengaruhnya terhadap recall label kecil.

## Metrik

- Metrik utama: **F1 macro**, karena baseline mayoritas sudah mendapat accuracy sekitar 62 persen.
- Accuracy, precision macro, recall macro, F1 weighted, F1 per label (`model_results.csv`).
- `classification_report` model terbaik dan confusion matrix (jumlah dan dinormalisasi per baris), ditambah confusion matrix keempat model pada representasi terbaik masing-masing.
- Validasi silang 5 lipatan model terbaik di dalam data latih (`StratifiedGroupKFold`, grup `clean_text`) untuk melihat kestabilan skor.

## Analisis yang dituliskan di notebook

1. Tabel seluruh kombinasi, diurutkan berdasarkan F1 macro, dan heatmap model x representasi.
2. Accuracy dibandingkan F1 macro, termasuk baseline mayoritas.
3. F1 per label: label kecil (Desain Antarmuka, Permintaan Fitur) dibandingkan label besar.
4. Pengaruh `class_weight`.
5. Fitur dengan koefisien terbesar per label dari Logistic Regression + TF-IDF kata.
6. Pasangan label yang paling sering tertukar dan contoh salah klasifikasi, dengan kolom `fitur_pemicu` (fitur yang paling mendorong prediksi salah).
7. Ringkasan angka otomatis dan penafsiran, termasuk keterbatasan: label berasal dari aturan kata kunci yang dikoreksi manual dalam tiga putaran, sehingga model sebagian mempelajari ulang aturan tersebut, dan sekitar 6,9 persen label masih keliru menurut audit acak ketiga di notebook 02.

## Output

| File | Isi |
|---|---|
| `model_results.csv` | Seluruh kombinasi dan baseline dengan semua metrik dan waktu latih |
| `classification_report_best.csv`, `confusion_matrix_best.csv` | Evaluasi rinci model terbaik |
| `class_weight_effect.csv` | Dengan dan tanpa `class_weight` |
| `top_features_per_label.csv` | Fitur pemicu per label |
| `confused_pairs.csv`, `misclassified_examples.csv` | Analisis kesalahan |
| `cv_results.csv` | Validasi silang model terbaik |
| `test_predictions.csv` | Prediksi ke-12 kombinasi untuk setiap ulasan uji (`row_id`), bahan pemeriksaan label dan pembanding Part 2 |
| `best_model.joblib` | Pipeline terbaik, baseline untuk Part 2 (tidak di-commit) |
| `ml_config.json` | Model terbaik, parameter, versi scikit-learn |
| `figures/01` sampai `06` | Heatmap F1, accuracy vs F1, confusion matrix, F1 per label, fitur pemicu |

## Waktu jalan

Random Forest adalah langkah terlama (54 sampai 63 detik per representasi pada Save Version v3); Linear SVM 1,1 sampai 5,9 detik, Naive Bayes di bawah 3 detik.

## Hasil (Save Version v3)

Sumber: Save Version v3 "v3 train val test" (5 Des 2026, scikit-learn 1.6.1), input `app-feedback-ewallet-split` versi 2 (label setelah tiga putaran koreksi manual). Output diunduh lewat API Kaggle dan identik byte dengan uji lokal, kecuali waktu latih dan versi scikit-learn di `ml_config.json`.

Data latih 18.901, validasi 2.708 (tidak dipakai di notebook ini), uji 5.652; 0 `clean_text` bocor antarbagian. Tidak ada peringatan konvergensi.

### F1 macro seluruh kombinasi

| Model | BoW | TF-IDF kata | TF-IDF char n-gram |
|---|---:|---:|---:|
| Linear SVM | 0,9182 | **0,9317** | 0,9131 |
| Logistic Regression | 0,9223 | 0,9175 | 0,8998 |
| Random Forest | 0,8841 | 0,8743 | 0,8748 |
| Multinomial Naive Bayes | 0,8759 | 0,8719 | 0,8262 |

Baseline mayoritas: accuracy 0,6198, F1 macro 0,1531. Rata-rata F1 macro keempat model: BoW 0,9001, TF-IDF kata 0,8988, TF-IDF char 0,8785.

### Representasi terbaik setiap model

| Model | Representasi | Accuracy | Precision macro | Recall macro | F1 macro | F1 weighted | Waktu latih |
|---|---|---:|---:|---:|---:|---:|---:|
| Linear SVM | TF-IDF kata | 0,9356 | 0,9346 | 0,9288 | 0,9317 | 0,9354 | 1,1 dtk |
| Logistic Regression | BoW | 0,9289 | 0,9176 | 0,9274 | 0,9223 | 0,9291 | 6,6 dtk |
| Random Forest | BoW | 0,9027 | 0,9450 | 0,8362 | 0,8841 | 0,9002 | 62,6 dtk |
| Multinomial Naive Bayes | BoW | 0,8707 | 0,8506 | 0,9107 | 0,8759 | 0,8744 | 0,8 dtk |

### Model terbaik per label (Linear SVM + TF-IDF kata)

| Label | Precision | Recall | F1 | Support |
|---|---:|---:|---:|---:|
| Permintaan Fitur | 0,9541 | 0,9541 | 0,9541 | 283 |
| Bug Aplikasi | 0,9484 | 0,9543 | 0,9513 | 3.503 |
| Desain Antarmuka | 0,9444 | 0,9189 | 0,9315 | 148 |
| Performa Aplikasi | 0,8888 | 0,8710 | 0,8798 | 1.147 |
| Keamanan Aplikasi | 0,9375 | 0,9457 | 0,9416 | 571 |
| Macro | 0,9346 | 0,9288 | 0,9317 | 5.652 |

Total salah klasifikasi: 364 dari 5.652 ulasan uji (6,44 persen). Validasi silang 5 fold di data latih: F1 macro 0,9398 +/- 0,0068 (rentang 0,9331 sampai 0,9477), accuracy 0,9423 +/- 0,0035.

### Confusion matrix model terbaik

| Asli \ Prediksi | Permintaan Fitur | Bug Aplikasi | Desain Antarmuka | Performa Aplikasi | Keamanan Aplikasi |
|---|---:|---:|---:|---:|---:|
| Permintaan Fitur | 270 | 6 | 2 | 0 | 5 |
| Bug Aplikasi | 5 | 3.343 | 4 | 124 | 27 |
| Desain Antarmuka | 4 | 7 | 136 | 0 | 1 |
| Performa Aplikasi | 1 | 142 | 2 | 999 | 3 |
| Keamanan Aplikasi | 3 | 27 | 0 | 1 | 540 |

Pasangan paling sering tertukar: Performa diprediksi Bug (142, atau 12,38 persen dari Performa) dan Bug diprediksi Performa (124); kedua arah mencakup 266 dari 364 kesalahan. Berikutnya Keamanan dan Bug (27 ke setiap arah).

### Pengaruh `class_weight`

| Model | Bobot | F1 macro | Recall Permintaan Fitur | Recall Bug | Recall Desain | Recall Performa | Recall Keamanan |
|---|---|---:|---:|---:|---:|---:|---:|
| Linear SVM, TF-IDF kata | tanpa | 0,9281 | 0,9364 | 0,9637 | 0,8986 | 0,8457 | 0,9299 |
| Linear SVM, TF-IDF kata | balanced | 0,9317 | 0,9541 | 0,9543 | 0,9189 | 0,8710 | 0,9457 |
| Logistic Regression, BoW | tanpa | 0,9216 | 0,9470 | 0,9586 | 0,8784 | 0,8466 | 0,9299 |
| Logistic Regression, BoW | balanced | 0,9223 | 0,9541 | 0,9395 | 0,9122 | 0,8823 | 0,9492 |

### Fitur pemicu per label (Logistic Regression + TF-IDF kata, lima teratas)

| Label | Fitur |
|---|---|
| Permintaan Fitur | `fitur`, `tambah`, `adakan`, `pilih`, `tidak fitur` |
| Bug Aplikasi | `error`, `tidak masuk`, `masuk`, `bug`, `gagal` |
| Desain Antarmuka | `tampil`, `iklan`, `ui`, `interface`, `desain` |
| Performa Aplikasi | `lemot`, `jaringan`, `lag`, `server`, `loading` |
| Keamanan Aplikasi | `aman`, `bobol`, `hilang`, `hack`, `curiga` |

### Temuan utama untuk laporan

1. Linear SVM + TF-IDF kata terbaik (F1 macro 0,9317). Logistic Regression di bawahnya dan sedikit lebih baik pada BoW. Random Forest memiliki precision tinggi tetapi recall paling rendah karena banyak ulasan label lain masuk ke Bug Aplikasi (recall Performa 0,74 sampai 0,77). Naive Bayes paling rendah; dengan bobot seimbang ia terlalu sering menebak label yang lebih kecil (precision Performa 0,69 pada BoW).
2. BoW dan TF-IDF kata hampir sama, char n-gram paling rendah. Ulasan pendek dan satu kata kunci sudah menentukan label, sehingga pembobotan IDF dan potongan huruf tidak banyak menambah informasi.
3. `class_weight='balanced'` menaikkan recall keempat label minoritas, terbesar pada Performa Aplikasi dan Desain Antarmuka.
4. Label tersulit adalah Performa Aplikasi (F1 0,8798), bukan label terkecil. Batas Bug dan Performa tipis, dan hampir separuh sisa salah label menurut audit acak ketiga ada di batas ini.
5. Dibandingkan Save Version v1 (label aturan, F1 macro 0,9647), skor turun setelah 6.007 koreksi manual. Label manual tidak lagi selalu mengikuti kata kunci, sehingga tugasnya lebih sulit tetapi lebih mendekati makna ulasan. Model salah pada 6,44 persen ulasan uji, mendekati perkiraan sisa salah label (6,9 persen). Dari sepuluh contoh salah klasifikasi (bagian 14.2 notebook), dua lebih tepat diprediksi model daripada labelnya.

### Riwayat versi

| Versi | Input | F1 macro terbaik | Catatan |
|---|---|---:|---|
| v1 (`scriptVersionId` 376636986), v2 (376851734) | split "v5 group split", latih 24.853 / uji 6.205, label aturan | 0,9647 | Part 1 sebelum koreksi label manual |
| v3 "v3 train val test" | split versi 2, latih 18.901 / validasi 2.708 / uji 5.652 | 0,9317 | Versi resmi saat ini |

## Pemeriksaan overfitting (notebook 05)

Notebook 03 hanya mengukur data uji. Notebook `05_part1_results.ipynb` melatih ulang ke-12 kombinasi dengan parameter yang sama (hasil uji lokal identik dengan Save Version v3 notebook 03) lalu menambahkan:

- skor F1 macro dan accuracy pada data latih, validasi, dan uji untuk setiap kombinasi, dengan diagnosis otomatis: underfit jika F1 latih di bawah 0,80; sehat jika selisih latih dan validasi paling banyak 0,03; sedikit overfit jika 0,03 sampai 0,08; overfit jika di atas 0,08;
- validasi silang 5 fold `StratifiedGroupKFold` (grup `clean_text`) untuk ke-12 kombinasi, bukan hanya model terbaik;
- learning curve 5 titik (10, 25, 50, 75, 100 persen data latih) untuk representasi terbaik setiap model;
- kurva validasi parameter regularisasi model terbaik (`C` untuk Linear SVM);
- skor pada test set manual 260 ulasan;
- pemilihan model terbaik berdasarkan F1 macro **validasi** (bukan uji), dikonfirmasi dengan data uji, validasi silang, dan test set manual.

Ambang diagnosis adalah pilihan kelompok dan dijelaskan di notebook.

### Hasil notebook 05 (Save Version v1)

Sumber: Kaggle `05-part1-results-app-feedback` v1 "v1 part1 results" (5 Des 2026, scikit-learn 1.6.1), input split v2, clean v6, reviews v4, output notebook 03 v3 dan 04 v3. F1 macro uji ke-12 kombinasi sama persis dengan notebook 03 v3.

| Model | Representasi | F1 latih | F1 validasi | F1 uji | Selisih latih-val | CV 5 fold | F1 manual | Diagnosis |
|---|---|---|---|---|---|---|---|---|
| Linear SVM | TF-IDF kata | 0,9962 | 0,9396 | 0,9317 | 0,0567 | 0,9398 +/- 0,0068 | 0,9059 | sedikit overfit |
| Logistic Regression | BoW | 0,9942 | 0,9279 | 0,9223 | 0,0663 | 0,9338 +/- 0,0056 | 0,9013 | sedikit overfit |
| Random Forest | BoW | 1,0000 | 0,8761 | 0,8841 | 0,1239 | 0,8756 +/- 0,0059 | 0,8615 | overfit |
| Naive Bayes | BoW | 0,9227 | 0,8723 | 0,8759 | 0,0504 | 0,8656 +/- 0,0082 | 0,8935 | sedikit overfit |
| LR + Word2Vec | rata-rata vektor | 0,8743 | 0,8547 | 0,8484 | 0,0196 | - | 0,8634 | sehat |
| LR + FastText | rata-rata vektor | 0,8676 | 0,8473 | 0,8435 | 0,0203 | - | 0,8854 | sehat |

Representasi setiap model di tabel adalah yang terbaik menurut F1 validasi. Ringkasan:

- Linear SVM + TF-IDF kata tetap model terbaik, kini dipilih dengan data validasi dan peringkat 1 juga di data uji dan CV. Baseline resmi Part 2: F1 macro validasi 0,9396, uji 0,9317, test set manual 0,9059.
- Diagnosis 12 kombinasi: 8 sedikit overfit, 3 overfit (semua Random Forest, F1 latih 1,0), 1 sehat (Naive Bayes + TF-IDF char).
- Kurva validasi: F1 validasi Linear SVM tertinggi pada `C=1,0` (nilai yang dipakai); `C=0,3` memperkecil selisih menjadi 0,045 tetapi F1 validasi turun ke 0,9387.
- Learning curve Linear SVM mendatar: +0,0041 dari 75 ke 100 persen data latih; selisih latih-validasi mengecil dari 0,110 (10 persen data) ke 0,057.
- Test set manual (260 ulasan): peringkat 3 (0,9059) di bawah Logistic Regression + TF-IDF char (0,9159) dan Linear SVM + TF-IDF char (0,9093); selisih sekitar 2 sampai 3 ulasan sehingga belum bermakna.

