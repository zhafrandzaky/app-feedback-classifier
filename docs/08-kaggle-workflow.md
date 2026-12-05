# 08. Alur Kerja Kaggle

Seluruh notebook dijalankan di Kaggle agar lingkungan sama untuk semua anggota dan output dapat dibagikan sebagai Input notebook berikutnya.

## Prinsip: tanpa mengubah kode

Kode notebook tidak pernah diubah antara Run All dan Save Version. Dua hal ditentukan otomatis di sel konfigurasi.

### Mode run

Kaggle mengisi variabel lingkungan `KAGGLE_KERNEL_RUN_TYPE`:

| Nilai | Kapan | Perilaku notebook |
|---|---|---|
| `Interactive` | Run All di editor notebook (juga dianggap begitu saat dijalankan lokal) | Smoke test: data kecil, sedikit iterasi, untuk memastikan semua sel berjalan tanpa error |
| `Batch` | Save Version (Save and Run All) | Full run: data dan iterasi penuh, hasilnya menjadi output resmi |

```python
import os
RUN_TYPE = os.environ.get('KAGGLE_KERNEL_RUN_TYPE', 'Interactive')
SMOKE_TEST = RUN_TYPE != 'Batch'
EPOCHS = 1 if SMOKE_TEST else 5
```

Setiap konstanta yang menentukan lama proses ditulis berpasangan seperti contoh di atas, dan mode yang aktif dicetak di awal notebook.

### Sumber data

Notebook mencari file yang dibutuhkan di `/kaggle/input` dengan `glob`. Jika ada, file itu dipakai. Jika tidak ada dan notebook mampu membuatnya (seperti scraping di notebook 00), notebook membuatnya sendiri. Jika tidak bisa, notebook berhenti dengan pesan yang jelas tentang Input yang harus ditambahkan.

## Prasyarat

- Akun Kaggle terverifikasi nomor telepon (dibutuhkan untuk menyalakan Internet).
- Accelerator: None untuk Part 1. GPU untuk notebook 06 (BiLSTM) dan notebook 07 (IndoBERT). Notebook 07 juga membutuhkan Internet aktif untuk mengunduh model dari Hugging Face Hub. Notebook 08 (perbandingan) cukup CPU tanpa Internet.

## Urutan

```
00_scraping_dataset      Save Version (scraping penuh di dalam versi)
        |                -> raw_dataset.csv, scraped_reviews_all.csv, scraped_reviews_relevant.csv, link_dataset.txt
        |                -> Output dijadikan Kaggle Dataset
        v
01_eda_preprocessing     -> clean_dataset_part1.csv
        |
        v
02_text_representation  -> dataset_split.csv (split latih, validasi, uji), manual_test_set.csv, representation_config.json
        |
        v
03_classical_ml          -> model_results.csv, confusion matrix, best_model.joblib
        |
04_word_embedding        -> vektor Word2Vec dan FastText, tabel kemiripan, plot (Input: dataset_split.csv)
        |
05_part1_results         -> hasil lengkap Part 1, pemeriksaan overfitting, part1_baseline.csv (Input: output 00 sampai 04)
```

## Langkah notebook 00

1. Impor `notebooks/00_scraping_dataset.ipynb` ke Kaggle (File, Import Notebook, bisa dari tautan GitHub).
2. Settings, Internet: On.
3. Opsional: Run All sebagai smoke test. Notebook melakukan scraping kecil (200 ulasan per bintang per aplikasi) dan menjalankan semua tahap.
4. Save Version, Save and Run All (Commit). Scraping penuh (8.000 ulasan per bintang per aplikasi) berjalan di versi ini dan dapat memakan waktu cukup lama.
5. Setelah versi selesai, buka tab Output versi tersebut, lalu New Dataset (misalnya `ewallet-reviews-kelompok2`). Alternatifnya, Output notebook dapat langsung ditambahkan sebagai Input di notebook lain (Add Input, Notebooks).
6. Laporkan distribusi label dari output ke tim dan catat di `docs/02-dataset.md`.

Jika notebook 00 perlu dijalankan ulang (misalnya kamus kata kunci diperbaiki) tanpa scraping ulang, tambahkan dataset dari langkah 5 sebagai Input. Notebook otomatis membaca `scraped_reviews_all.csv` dan `scraped_reviews_relevant.csv` dari Input dan hanya melakukan scraping untuk file yang belum ada.

## Langkah notebook 01

1. Impor `notebooks/01_eda_preprocessing.ipynb` ke notebook Kaggle `01-eda-preprocessing-app-feedback` (File, Import Notebook).
2. Add Input, Datasets, pilih `app-feedback-ewallet-reviews`. Notebook mencari `raw_dataset.csv` secara rekursif di `/kaggle/input`, jadi nama folder tidak berpengaruh.
3. Settings, Internet: On, karena `Sastrawi` (dan `rapidfuzz` bila belum ada) dipasang dengan `pip` di dalam notebook.
4. Opsional: Run All sebagai smoke test (sampel berstrata 3.000 ulasan).
5. Save Version (Save and Run All). Seluruh ulasan diproses; seluruh notebook selesai dalam beberapa menit.
6. Output berisi `clean_dataset_part1.csv`, `raw_dataset.csv`, `preprocessing_examples.csv`, `preprocessing_stats.csv`, `typo_corrections.csv`, dan folder `figures/`. Output ini menjadi Input notebook 02.

## Langkah notebook 02

1. Impor `notebooks/02_text_representation.ipynb` ke notebook Kaggle `02-text-representation-app-feedback` (File, Import Notebook).
2. Add Input, Datasets, pilih `app-feedback-ewallet-clean` (Output notebook 01). Notebook mencari `clean_dataset_part1.csv` secara rekursif di `/kaggle/input`.
3. Internet tidak diperlukan; seluruh library sudah tersedia di Kaggle.
4. Opsional: Run All sebagai smoke test. Split tetap dihitung pada seluruh data, tetapi vectorizer hanya di-fit pada sampel berstrata 3.000 ulasan latih dan 750 ulasan uji.
5. Save Version (Save and Run All). Seluruh data latih dan uji dipakai; notebook selesai dalam hitungan menit.
6. Output berisi `dataset_split.csv`, `representation_config.json`, `feature_summary.csv`, `top_terms_per_label.csv`, `sparse_examples.csv`, `typo_similarity.csv`, dan folder `figures/`. `dataset_split.csv` dan `representation_config.json` menjadi Input notebook 03.

## Langkah notebook 03

1. Impor `notebooks/03_classical_ml.ipynb` ke notebook Kaggle `03-ml-classification-app-feedback` (File, Import Notebook).
2. Add Input, Datasets, pilih `app-feedback-ewallet-split` (Output notebook 02). Notebook mencari `dataset_split.csv` dan `representation_config.json` secara rekursif di `/kaggle/input`.
3. Internet tidak diperlukan. Accelerator: None.
4. Opsional: Run All sebagai smoke test (3.000 ulasan latih, 750 uji, Random Forest 50 pohon, validasi silang 3 fold).
5. Save Version (Save and Run All). Seluruh data dipakai, Random Forest 300 pohon, validasi silang 5 fold.
6. Output berisi `model_results.csv`, `classification_report_best.csv`, `confusion_matrix_best.csv`, `class_weight_effect.csv`, `top_features_per_label.csv`, `confused_pairs.csv`, `misclassified_examples.csv`, `cv_results.csv`, `test_predictions.csv`, `best_model.joblib`, `ml_config.json`, dan folder `figures/`.
7. Split tidak dihitung ulang; kolom `split` dibaca dari Input, sehingga versi scikit-learn Kaggle tidak memengaruhi data uji.

## Langkah notebook 04

1. Impor `notebooks/04_word_embedding.ipynb` ke notebook Kaggle `04-word-embedding-app-feedback` (File, Import Notebook).
2. Add Input, Datasets, pilih `app-feedback-ewallet-split` (Output notebook 02, sama dengan Input notebook 03). Notebook mencari `dataset_split.csv` secara rekursif di `/kaggle/input`.
3. Internet tidak diperlukan (`gensim` sudah ada di image Kaggle). Accelerator: None.
4. Opsional: Run All sebagai smoke test (3.000 ulasan latih, 750 uji, 3 epoch).
5. Save Version (Save and Run All). Seluruh data latih dan uji, 20 epoch.
6. Output berisi `word2vec.kv`, `fasttext.kv`, `fasttext.kv.vectors_ngrams.npy`, `embedding_summary.csv`, `similar_words.csv`, `similar_words_long.csv`, `word_pair_similarity.csv`, `oov_test_words.csv`, `typo_robustness.csv`, `plot_words.csv`, `cluster_quality.csv`, `embedding_classification.csv`, `embedding_config.json`, dan folder `figures/`.

## Langkah notebook 05

1. Impor `notebooks/05_part1_results.ipynb` ke notebook Kaggle baru `05-part1-results-app-feedback` (File, Import Notebook).
2. Add Input:
   - Datasets: `app-feedback-ewallet-split` (wajib), `app-feedback-ewallet-clean` (wajib), `app-feedback-ewallet-reviews` (opsional, untuk tabel alur data).
   - Notebooks: `04-word-embedding-app-feedback` (wajib, vektor Word2Vec dan FastText) dan `03-ml-classification-app-feedback` (opsional, pemeriksaan bahwa hasil latih ulang sama dengan notebook 03).
3. Internet tidak diperlukan. Accelerator: None.
4. Opsional: Run All sebagai smoke test (3.000 latih, 500 validasi, 750 uji, Random Forest 50 pohon, validasi silang 3 fold), sekitar 1 menit.
5. Save Version (Save and Run All). Seluruh data, Random Forest 300 pohon, validasi silang 5 fold untuk 12 kombinasi, learning curve 5 titik; sekitar 10 sampai 20 menit di CPU.
6. Output berisi `part1_baseline.csv`, `part1_summary.json`, `all_scores.csv`, `overfitting_check.csv`, `cv_results_all.csv`, `cv_summary.csv`, `learning_curve.csv`, `validation_curve.csv`, `manual_test_scores.csv`, `best_model_part1.joblib`, tabel ringkasan lain, dan 14 grafik di `figures/`. Output ini menjadi pembanding resmi notebook Part 2.

## Langkah notebook 06

1. Impor `notebooks/06_bilstm.ipynb` ke notebook Kaggle baru `06-bilstm-app-feedback` (File, Import Notebook).
2. Add Input:
   - Datasets: `app-feedback-ewallet-split` versi 2.
   - Notebooks: `04-word-embedding-app-feedback` (vektor FastText dan Word2Vec) dan `05-part1-results-app-feedback` (baseline Part 1).
3. Accelerator: GPU T4 x2 atau P100 (notebook tetap berjalan di CPU, tetapi lebih lambat). Internet tidak diperlukan (`torch` dan `gensim` sudah ada di image Kaggle).
4. Opsional: Run All sebagai smoke test (3.000 latih, 500 validasi, 750 uji, 2 epoch).
5. Save Version (Save and Run All). Seluruh data, maksimal 20 epoch dengan early stopping, empat varian, ditambah tiga seed stabilitas.
6. Output berisi folder `model/` (`model.pt`, `vocab.json`, `model_config.json`), `dl_results.csv`, `part1_vs_part2_dl.csv`, `training_history.csv`, `overfitting_check.csv`, `seed_stability.csv`, `classification_report_best.csv`, `confusion_matrix_best.csv`, `test_predictions.csv`, `second_label_summary.csv`, `dl_summary.json`, dan 9 grafik di `figures/`.

## Langkah notebook 07

1. Impor `notebooks/07_indobert.ipynb` ke notebook Kaggle baru `07-indobert-app-feedback` (File, Import Notebook).
2. Add Input:
   - Datasets: `app-feedback-ewallet-split` versi 2.
   - Notebooks: `05-part1-results-app-feedback` (baseline Part 1) dan `06-bilstm-app-feedback` (pembanding BiLSTM).
3. Accelerator: GPU T4 x2 (wajib untuk full run; notebook memakai satu GPU; P100 tidak disarankan karena PyTorch versi baru tidak lagi mendukungnya). Internet: On, karena bobot `indobenchmark/indobert-base-p1` dan `indolem/indobertweet-base-uncased` diunduh dari Hugging Face Hub.
4. Opsional: Run All sebagai smoke test (800 latih, 200 validasi, 300 uji, 2 epoch, satu seed tambahan), beberapa menit termasuk unduhan model.
5. Save Version (Save and Run All). Seluruh data, maksimal 5 epoch dengan early stopping, dua kandidat, ditambah dua seed stabilitas untuk kandidat terbaik.
6. Output berisi folder `model/` (format Hugging Face: `model.safetensors`, `config.json`, file tokenizer, `model_config.json`), `transformer_results.csv`, `part1_vs_part2_all.csv`, `training_history.csv`, `overfitting_check.csv`, `seed_stability.csv`, `classification_report_best.csv`, `confusion_matrix_best.csv`, `f1_per_label_vs_baselines.csv`, `test_predictions.csv`, `second_label_summary.csv`, `cpu_inference_speed.csv`, `attention_examples.csv`, `transformer_summary.json`, dan 10 grafik di `figures/`.

## Langkah notebook 08

1. Impor `notebooks/08_comparison.ipynb` ke notebook Kaggle baru `08-comparison-app-feedback` (File, Import Notebook).
2. Add Input:
   - Datasets: `app-feedback-ewallet-split` versi 2.
   - Notebooks: `05-part1-results-app-feedback` (v2), `06-bilstm-app-feedback` (v1), dan `07-indobert-app-feedback` (v2).
3. Accelerator: None. Internet: Off. Model dibaca dari input; kecepatan prediksi diukur di CPU 2 thread.
4. Opsional: Run All sebagai smoke test (*bootstrap* 200 kali, 20 ulasan uji kecepatan), sekitar 2 menit.
5. Save Version (Save and Run All). *Bootstrap* 2.000 kali, 200 ulasan uji kecepatan, 400 ulasan uji muat ulang IndoBERTweet; sekitar 3 sampai 5 menit.
6. Output berisi tabel perbandingan dan analisis (`comparison_part1_part2.csv`, `mcnemar_tests.csv`, `bootstrap_ci.csv`, dan lainnya, lihat [15-comparison.md](15-comparison.md)), `comparison_summary.json`, dan 9 grafik di `figures/`.

## Menghubungkan notebook berikutnya

- Tambahkan dataset atau Output notebook sebelumnya sebagai Input.
- Path input dicari dengan `glob` (contoh: `glob.glob('/kaggle/input/**/raw_dataset.csv', recursive=True)`) agar tidak bergantung pada nama folder.
- Setiap notebook menulis output ke `/kaggle/working`. File perantara yang dipakai ulang ikut disalin ke Output agar setiap versi lengkap.

## Notebook yang lama (Part 2)

Untuk pelatihan yang memakan waktu lama, seperti fine-tuning Transformer:

1. Run All di editor sebagai smoke test (subset data, satu epoch atau beberapa langkah). Pastikan pelatihan, evaluasi, grafik, dan penyimpanan model berjalan.
2. Jika smoke test berhasil, Save Version untuk full run. Kode tidak diubah.
3. Angka resmi untuk laporan hanya diambil dari Save Version.

## Aturan Save Version

- Output resmi selalu dari Save Version agar urutan eksekusi sel bersih dan hasil tersimpan.
- Tidak ada sel yang menunggu input pengguna.
- Catat nomor versi notebook yang dipakai di laporan.

## Sinkronisasi dengan repositori

1. Setelah versi Kaggle stabil, unduh notebook (File, Download Notebook).
2. Simpan ke `notebooks/` dengan nama yang sama, hapus output yang sangat panjang.
3. Commit dengan pesan Conventional Commits, misalnya `feat(eda): add eda and preprocessing notebook`.
