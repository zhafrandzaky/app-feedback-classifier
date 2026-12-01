# 06. Model Machine Learning Klasik

Notebook: `notebooks/03_classical_ml.ipynb`, nama Kaggle `03-ml-classification-app-feedback`.

Status: selesai. Angka resmi dari Save Version v1 (`scriptVersionId` 376636986, scikit-learn 1.6.1, 1 Des 2026), output diunduh dan diverifikasi.

## Input

Dataset Kaggle `app-feedback-ewallet-split` (Output notebook 02 versi "v5 group split"):

- `dataset_split.csv`: kolom `split` dibaca apa adanya, **tidak dihitung ulang**, karena hasil `StratifiedGroupKFold` berbeda antarversi scikit-learn (lihat [CHANGELOG](../CHANGELOG.md)). Angka resmi: latih 24.853, uji 6.205.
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

- Metrik utama: **F1 macro**, karena baseline mayoritas sudah mendapat accuracy sekitar 64 persen.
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
7. Ringkasan angka otomatis dan penafsiran, termasuk keterbatasan: label berasal dari aturan kata kunci, sehingga model sebagian mempelajari ulang aturan tersebut, dan sekitar 7 persen label masih keliru menurut audit manual notebook 00.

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

Save Version v1 di Kaggle: sekitar 5 menit. Random Forest adalah langkah terlama (52 sampai 73 detik per representasi); Linear SVM paling cepat (1,4 sampai 7 detik).

## Hasil (Save Version v1)

Data latih 24.853, uji 6.205, 0 ulasan uji bocor ke latih. Tidak ada peringatan konvergensi.

### F1 macro seluruh kombinasi

| Model | BoW | TF-IDF kata | TF-IDF char n-gram |
|---|---:|---:|---:|
| Linear SVM | 0,9604 | **0,9647** | 0,9389 |
| Logistic Regression | 0,9529 | 0,9465 | 0,9159 |
| Random Forest | 0,9043 | 0,9042 | 0,9083 |
| Multinomial Naive Bayes | 0,8714 | 0,8554 | 0,8267 |

Baseline mayoritas: accuracy 0,6522, F1 macro 0,1579.

### Representasi terbaik setiap model

| Model | Representasi | Accuracy | Precision macro | Recall macro | F1 macro | F1 weighted | Waktu latih |
|---|---|---:|---:|---:|---:|---:|---:|
| Linear SVM | TF-IDF kata | 0,9805 | 0,9670 | 0,9626 | 0,9647 | 0,9805 | 1,4 dtk |
| Logistic Regression | BoW | 0,9745 | 0,9454 | 0,9606 | 0,9529 | 0,9746 | 6,8 dtk |
| Random Forest | TF-IDF char | 0,9494 | 0,9298 | 0,8886 | 0,9083 | 0,9487 | 52,3 dtk |
| Multinomial Naive Bayes | BoW | 0,9207 | 0,8403 | 0,9095 | 0,8714 | 0,9221 | 1,0 dtk |

### Model terbaik per label (Linear SVM + TF-IDF kata)

| Label | Precision | Recall | F1 | Support |
|---|---:|---:|---:|---:|
| Permintaan Fitur | 0,9813 | 0,9517 | 0,9663 | 331 |
| Bug Aplikasi | 0,9862 | 0,9901 | 0,9882 | 4.047 |
| Desain Antarmuka | 0,9281 | 0,9416 | 0,9348 | 137 |
| Performa Aplikasi | 0,9748 | 0,9711 | 0,9729 | 1.037 |
| Keamanan Aplikasi | 0,9646 | 0,9587 | 0,9616 | 653 |
| Macro | 0,9670 | 0,9626 | 0,9647 | 6.205 |

Validasi silang 5 fold di data latih: F1 macro 0,9578 +/- 0,0055 (rentang 0,9513 sampai 0,9661), accuracy 0,9769 +/- 0,0036.

### Confusion matrix model terbaik

| Asli \ Prediksi | Permintaan Fitur | Bug Aplikasi | Desain Antarmuka | Performa Aplikasi | Keamanan Aplikasi |
|---|---:|---:|---:|---:|---:|
| Permintaan Fitur | 315 | 5 | 6 | 0 | 5 |
| Bug Aplikasi | 0 | 4.007 | 2 | 25 | 13 |
| Desain Antarmuka | 1 | 5 | 129 | 0 | 2 |
| Performa Aplikasi | 1 | 25 | 1 | 1.007 | 3 |
| Keamanan Aplikasi | 4 | 21 | 1 | 1 | 626 |

Pasangan paling sering tertukar: Bug dan Performa (25 ke setiap arah), lalu Keamanan diprediksi Bug (21, atau 3,2 persen dari Keamanan).

### Pengaruh `class_weight`

| Model | Bobot | F1 macro | Recall Permintaan Fitur | Recall Bug | Recall Desain | Recall Performa | Recall Keamanan |
|---|---|---:|---:|---:|---:|---:|---:|
| Linear SVM, TF-IDF kata | tanpa | 0,9614 | 0,9396 | 0,9936 | 0,9197 | 0,9614 | 0,9464 |
| Linear SVM, TF-IDF kata | balanced | 0,9647 | 0,9517 | 0,9901 | 0,9416 | 0,9711 | 0,9587 |
| Logistic Regression, BoW | tanpa | 0,9518 | 0,9335 | 0,9899 | 0,9051 | 0,9672 | 0,9357 |
| Logistic Regression, BoW | balanced | 0,9529 | 0,9517 | 0,9812 | 0,9416 | 0,9701 | 0,9587 |

### Fitur pemicu per label (Logistic Regression + TF-IDF kata, lima teratas)

| Label | Fitur |
|---|---|
| Permintaan Fitur | `fitur`, `tambah`, `adakan`, `tidak fitur`, `tambah fitur` |
| Bug Aplikasi | `error`, `bug`, `gagal`, `tidak masuk`, `masuk` |
| Desain Antarmuka | `tampil`, `ui`, `iklan`, `tombol`, `interface` |
| Performa Aplikasi | `lemot`, `lambat`, `lag`, `loading`, `ganggu` |
| Keamanan Aplikasi | `aman`, `saldo hilang`, `bobol`, `curiga`, `hack` |

### Temuan utama untuk laporan

1. Linear SVM terbaik pada ketiga representasi dan paling cepat. Logistic Regression di bawahnya. Random Forest memiliki precision tinggi tetapi recall paling rendah karena banyak ulasan label lain masuk ke Bug Aplikasi. Naive Bayes paling rendah; dengan bobot seimbang ia terlalu sering menebak label kecil (precision Desain 0,69 pada BoW).
2. BoW sedikit lebih baik daripada TF-IDF kata untuk Logistic Regression, dan char n-gram paling rendah untuk model linear. Ulasan pendek dan satu kata kunci sudah menentukan label, sehingga pembobotan IDF dan potongan huruf tidak banyak menambah informasi.
3. `class_weight='balanced'` menaikkan recall keempat label minoritas, terbesar pada Desain Antarmuka.
4. Keterbatasan: fitur pemicu hampir sama dengan kata kunci pelabelan notebook 00, dan model hanya salah sekitar 2 persen padahal sekitar 7 persen label diperkirakan keliru. Skor di atas mencerminkan seberapa mudah aturan pelabelan ditiru, bukan akurasi terhadap label manusia. Dari sepuluh contoh salah klasifikasi (bagian 14.2 notebook), dua lebih tepat diprediksi model daripada labelnya.
