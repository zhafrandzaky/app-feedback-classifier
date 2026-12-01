# 06. Model Machine Learning Klasik

Notebook: `notebooks/03_classical_ml.ipynb`, nama Kaggle `03-ml-classification-app-feedback`.

Status: selesai ditulis, diuji lokal dengan data tiruan (scikit-learn 1.5.2, 1.6.1, 1.7.2, dan 1.9.1). Angka resmi menunggu Save Version di Kaggle.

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

Uji lokal 4 CPU dengan data tiruan berukuran sama (31.058 baris): smoke test sekitar 10 detik, full run sekitar 1,5 menit. Random Forest pada char n-gram adalah langkah terlama. Data asli memiliki ulasan lebih panjang sehingga full run di Kaggle diperkirakan beberapa menit.

## Hasil

Diisi setelah Save Version di Kaggle, lengkap dengan nomor versinya.
