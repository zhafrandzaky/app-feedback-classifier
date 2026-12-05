# 15. Perbandingan Part 1 vs Part 2

Notebook: [`notebooks/08_comparison.ipynb`](../notebooks/08_comparison.ipynb), Kaggle `08-comparison-app-feedback`.

Status: ditulis, menunggu Save Version di Kaggle. Uji lokal (smoke dan full) dengan output Kaggle resmi notebook 05 v2, 06 v1, dan 07 v2 berjalan tanpa galat.

## Tujuan

Memenuhi ketentuan Part 2 berupa tabel perbandingan Part 1 vs Part 2, lalu melengkapinya dengan analisis yang tidak bisa diambil dari tabel ringkasan saja: uji signifikansi, interval kepercayaan, analisis kesalahan bersama, kinerja per kelompok data, dan biaya *deployment*. Hasilnya dipakai untuk bab Hasil dan Analisis laporan final dan jurnal.

## Model yang dibandingkan

| Pendekatan | Model | Sumber | Masukan |
|---|---|---|---|
| Part 1: ML klasik | Linear SVM + TF-IDF kata | notebook 05 v2 | `clean_text` |
| Part 2: deep learning | BiLSTM + FastText | notebook 06 v1 | `clean_text` |
| Part 2: Transformer (dipakai aplikasi) | IndoBERTweet base | notebook 07 v2 | `text` + `clean_light` |
| Part 2: Transformer (kandidat lain) | IndoBERT base p1 | notebook 07 v2 | `text` + `clean_light` |

Semua model dipilih dengan aturan yang sama (F1 macro validasi tertinggi) dan dinilai pada data uji dan test set manual yang sama. Notebook 08 tidak melatih model.

## Sumber prediksi per ulasan

- Linear SVM: `best_model_part1.joblib` (TF-IDF + LinearSVC) memprediksi `clean_text` data uji, karena notebook 05 tidak menyimpan prediksi per ulasan.
- BiLSTM dan IndoBERTweet: `test_predictions.csv` output notebook 06 dan 07.
- IndoBERT p1 tidak memiliki prediksi per ulasan (notebook 07 hanya menyimpan kandidat terpilih), sehingga hanya tampil di tabel metrik.
- Pemeriksaan: F1 macro yang dihitung ulang dari prediksi per ulasan harus sama dengan output notebook asal; jika tidak, notebook berhenti.

## Isi analisis

| Bagian | Isi |
|---|---|
| 5 | Uji muat ulang model BiLSTM (`model.pt`) dan IndoBERTweet (`model/`), ukuran model, jumlah parameter, waktu prediksi satu ulasan di CPU 2 thread (setara Hugging Face Spaces gratis) |
| 6 | Tabel utama: accuracy, *precision*, *recall*, F1 macro, F1 weighted (uji); F1 validasi, manual, latih; selisih latih-validasi dan diagnosis; stabilitas (CV atau antar-*seed*); waktu latih; ukuran; ms per ulasan. Ditambah selisih terhadap SVM |
| 7 | Seluruh 12 model Part 1 dan Part 2 |
| 8 | F1, *precision*, *recall* per label |
| 9 | *Overfitting* dan stabilitas |
| 10 | Kinerja dibanding biaya prediksi |
| 11 | Interval kepercayaan 95% F1 macro dengan *bootstrap* berpasangan (2.000 kali pada full run) |
| 12 | Uji McNemar (binomial eksak, koreksi Holm) pada data uji dan test set manual |
| 13 | *Confusion matrix* berdampingan dan pertukaran Bug Aplikasi - Performa Aplikasi |
| 14 | Tumpang tindih kesalahan, Cohen's kappa antarmodel, gabungan suara terbanyak (eksplorasi), contoh ulasan yang salah menurut ketiga model |
| 15 | F1 macro per panjang ulasan dan per aplikasi |
| 16 | Kesimpulan otomatis dan alasan model untuk aplikasi |

Catatan pengukuran kecepatan: waktu SVM dan BiLSTM dihitung dari `clean_text`, belum termasuk *preprocessing* notebook 01 yang tetap dibutuhkan *backend*. Waktu IndoBERTweet sudah termasuk `clean_light` dan tokenisasi.

## Model untuk aplikasi

IndoBERTweet base (`ziona-zyy/indobertweet-app-feedback-ewallet`), sesuai aturan pemilihan F1 macro validasi. Alasan lengkap ada di notebook bagian 16 dan [14-transformer.md](14-transformer.md).

## Output

`comparison_part1_part2.csv`, `comparison_all_models.csv`, `delta_vs_part1.csv`, `f1_per_label.csv`, `precision_recall_per_label.csv`, `inference_cost.csv`, `bootstrap_ci.csv`, `mcnemar_tests.csv`, `bug_vs_performance.csv`, `error_overlap.csv`, `model_agreement_kappa.csv`, `hard_examples.csv`, `f1_by_length.csv`, `f1_by_app.csv`, `test_predictions_all.csv`, `comparison_summary.json`, dan 9 grafik di `figures/`.

## Hasil

Angka resmi (interval kepercayaan, uji McNemar, kecepatan) ditulis setelah Save Version di Kaggle.
