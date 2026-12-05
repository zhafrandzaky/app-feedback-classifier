# 15. Perbandingan Part 1 vs Part 2

Notebook: [`notebooks/08_comparison.ipynb`](../notebooks/08_comparison.ipynb), Kaggle `08-comparison-app-feedback`.

Status: selesai. Angka resmi dari Save Version v1 (Kaggle, 5 Des 2026, scriptVersionId 378499373, CPU, 3 menit 36 detik).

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

Pemeriksaan: F1 hitung ulang sama dengan output notebook asal; file model BiLSTM dan IndoBERTweet memberi prediksi sama 100 persen.

| Model | Accuracy uji | F1 macro uji | F1 validasi | F1 manual | Selisih latih-val | Ukuran | ms/ulasan CPU 2 thread |
|---|---|---|---|---|---|---|---|
| Linear SVM + TF-IDF kata (Part 1) | 0,9356 | 0,9317 | 0,9396 | 0,9059 | 0,0567 | 2,0 MB | 0,98 |
| BiLSTM + FastText (Part 2) | 0,9282 | 0,9225 | 0,9332 | 0,9125 | 0,0451 | 2,5 MB | 1,96 |
| IndoBERTweet base (Part 2, aplikasi) | 0,9448 | 0,9378 | 0,9489 | 0,9360 | 0,0463 | 443 MB | 81,6 |
| IndoBERT base p1 (Part 2) | 0,9466 | 0,9411 | 0,9468 | 0,9403 | 0,0519 | - | - |

Uji signifikansi (data uji):

| Pasangan | Selisih F1 macro | Interval 95% *bootstrap* | McNemar p Holm | Kesimpulan |
|---|---|---|---|---|
| IndoBERTweet - SVM | +0,0061 | [-0,0033; +0,0150] | 0,0074 | Lebih banyak prediksi benar (nyata), selisih F1 macro belum nyata |
| IndoBERTweet - BiLSTM | +0,0153 | [+0,0049; +0,0259] | < 0,001 | Nyata pada kedua uji |
| BiLSTM - SVM | -0,0091 | [-0,0183; +0,0005] | 0,022 | SVM lebih banyak benar; F1 macro batas |

Test set manual (260 ulasan): tidak ada pasangan yang berbeda nyata (IndoBERTweet vs SVM p Holm 0,116).

Temuan lain:

- Ulasan lebih dari 50 kata: F1 macro IndoBERTweet 0,9138, SVM 0,8661, BiLSTM 0,8469. Ulasan 1-10 kata: SVM sedikit lebih baik (0,9727 vs 0,9672).
- Label tersulit Performa Aplikasi (F1 SVM 0,8798, BiLSTM 0,8789, IndoBERTweet 0,9007). Pertukaran Bug-Performa = 70-73 persen seluruh kesalahan ketiga model.
- 146 ulasan uji (2,58 persen) salah menurut ketiga model; kappa antarmodel 0,89-0,90; *oracle* 0,9742.
- Per aplikasi: IndoBERTweet terbaik di DANA, GoPay, ShopeePay; SVM sedikit lebih baik di OVO.

Kesimpulan: IndoBERTweet dipakai aplikasi (terbaik menurut F1 validasi, unggul nyata dalam jumlah prediksi benar, terutama pada ulasan panjang dan label Performa). Linear SVM + TF-IDF tetap baseline yang sangat kuat dan efisien; selisih F1 macro-nya dengan Transformer kecil dan belum nyata. Penafsiran lengkap ada di notebook bagian 18.
