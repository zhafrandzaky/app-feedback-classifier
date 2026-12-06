# Changelog

Catatan seluruh fitur dan perbaikan di repositori ini sejak awal proyek, dikelompokkan per tahap pipeline. Setiap entri memuat tanggal, tautan pull request (PR) dan commit, apa yang berubah, dan alasan perubahannya. Dokumen ini dapat dipakai sebagai bahan laporan dan persiapan tanya jawab.

Konvensi:

- Tanggal memakai tanggal commit di `main` (format `YYYY-MM-DD`).
- Entri di setiap tahap diurutkan dari yang terbaru.
- Angka berasal dari deskripsi PR. Angka dari uji lokal atau audit sampel ditandai demikian. Angka resmi untuk laporan tetap diambil dari Save Version di Kaggle (lihat [docs/08-kaggle-workflow.md](docs/08-kaggle-workflow.md)).
- Perubahan berikutnya ditambahkan di bagian [Belum dirilis](#belum-dirilis) lalu dipindah ke tahap yang sesuai setelah di-merge.

## Daftar isi

- [Belum dirilis](#belum-dirilis)
- [Angka resmi Kaggle](#angka-resmi-kaggle)
- [Ringkasan kronologis](#ringkasan-kronologis)
- [Notebook 00: scraping dan pelabelan](#notebook-00-scraping-dan-pelabelan)
- [Notebook 01: EDA dan preprocessing](#notebook-01-eda-dan-preprocessing)
- [Notebook 02: representasi teks](#notebook-02-representasi-teks)
- [Repositori dan dokumentasi](#repositori-dan-dokumentasi)

## Belum dirilis

### Branch produksi aplikasi ke `main` (6 Des 2026)

Mengapa: PR #31 (aplikasi web) sudah digabung ke `main` (merge commit `9ba4331`), sehingga deploy produksi tidak lagi mengikuti branch `feat/app-ui`.

- `render.yaml`: `branch: feat/app-ui` diganti `branch: main`.
- Dokumen yang masih menyebut `feat/app-ui` sebagai branch produksi sementara diperbarui: `app/backend/README.md`, `app/frontend/README.md`, `docs/16-app.md`, `docs/09-part2-roadmap.md`, dan `docs/README.md`.

### Aplikasi web klasifikasi ulasan (6 Des 2026)

Mengapa: ketentuan Part 2 membutuhkan aplikasi web yang memanfaatkan model Transformer terbaik (`IndoBERTweet`) dengan input teks, tombol Prediksi, label serta probabilitas, dan minimal dua visualisasi yang dapat diakses penguji tanpa instalasi lokal.

- **Ekspor dan verifikasi ONNX (`scripts/export_onnx.py` & `verify_onnx.py`)**: mengekspor IndoBERTweet dari Hugging Face Hub menjadi `model.onnx` (`421,96 MB`) dan `model_quantized.onnx` (QInt8 dinamis `reduce_range=True`, pengecualian 12 node FFN output, `187,51 MB`). Pada 1.000 sampel uji, `onnx_int8` mencapai kesesuaian prediksi `99,1%` terhadap PyTorch fp32 (`F1 macro 0,9491` vs `0,9380`), sekaligus mengatasi saturasi accumulator 16-bit pada CPU non-VNNI memakai `session.x64quantprecision = "1"`.
- **Backend API (`app/backend/`)**: layanan Flask + Gunicorn (`1` worker, `2` thread) dengan `clean_light`, `GET /health`, `POST /predict`, dan `POST /predict/batch` (maksimal `64` teks, `2.000` karakter per ulasan). Untuk mencegah OOM di Render Free (`512 MB`), inferensi batch dipotong per `MINI_BATCH_SIZE = 8` dengan padding dinamis (`max_length = 128`), `enable_mem_pattern = False`, `MALLOC_ARENA_MAX=2`, `MALLOC_MMAP_THRESHOLD_=131072`, lock inferensi, dan `gc.collect()` + `malloc_trim(0)`. Uji Docker `--memory=512m` pada batch 64 teks panjang (`1.400` karakter): idle `262,4 MiB`, puncak `282,7 MiB`, pasca-batch `262,3 MiB`.
- **Frontend (`app/frontend/`)**: Next.js 16 (App Router, TypeScript `strict`, Tailwind CSS, shadcn/ui, Recharts, Lucide) dengan rute `/`, `/rekap`, `/tentang`, proxy *same-origin* `/api/backend/:path*`, polling cold start `/health` hingga `120` detik (`keep-alive` tiap 10 menit), mode terang/gelap, responsif hingga `360 px`, serta unggah CSV (`CHUNK_SIZE = 16`).
- **Deployment dan pengujian**: backend aktif di Render (`https://app-feedback-api.onrender.com`), frontend di Vercel (`https://app-feedback-classifier.vercel.app`). Seluruh `20` pengujian backend (`pytest`), `ruff`, `13` unit test frontend (Vitest + Testing Library), `5` skenario E2E Playwright (`--trace off`), uji asap produksi (`scripts/smoke-prod.sh`, 5/5 cocok), uji 200 ulasan acak produksi (`docs/assets/app/`), dan pemindaian emoji/trailer AI lulus.
- **Dokumen**: [docs/16-app.md](docs/16-app.md), [app/README.md](app/README.md), [app/backend/README.md](app/backend/README.md), [app/frontend/README.md](app/frontend/README.md), [docs/09-part2-roadmap.md](docs/09-part2-roadmap.md), [docs/README.md](docs/README.md), dan [README.md](README.md).

### Angka resmi notebook 08 (5 Des 2026)

Mengapa: Save Version v1 notebook 08 selesai di Kaggle (scriptVersionId 378499373, CPU, 3 menit 36 detik). Angka resmi perlu dicatat di notebook dan dokumen.

- Notebook 08 bagian 18 (penafsiran) ditulis dengan angka v1: IndoBERTweet vs Linear SVM accuracy uji 0,9448 vs 0,9356 (McNemar p Holm 0,0074), F1 macro uji +0,0061 dengan interval *bootstrap* [-0,0033; +0,0150] (belum nyata); vs BiLSTM nyata (+0,0153). Ulasan lebih dari 50 kata +0,0476 F1 terhadap SVM. Pertukaran Bug-Performa 70-73 persen kesalahan. Biaya CPU 2 thread: SVM 0,98 ms, BiLSTM 1,96 ms, IndoBERTweet 81,6 ms per ulasan.
- `docs/15-comparison.md` bagian Hasil, status di `docs/README.md` dan `notebooks/README.md`.
- Hanya markdown yang berubah; kode notebook sama dengan v1.

### Notebook 08: perbandingan Part 1 vs Part 2 (5 Des 2026)

Mengapa: ketentuan Part 2 mewajibkan tabel perbandingan Part 1 vs Part 2. Laporan dan jurnal juga membutuhkan bukti apakah selisih antarmodel nyata, serta analisis kesalahan bersama dan biaya *deployment*.

- Notebook baru `notebooks/08_comparison.ipynb` (Kaggle `08-comparison-app-feedback`, CPU, tanpa Internet). Tidak melatih model; membaca output notebook 05 v2, 06 v1, dan 07 v2.
- Prediksi per ulasan uji untuk Linear SVM (dari `best_model_part1.joblib`), BiLSTM + FastText, dan IndoBERTweet; F1 hasil hitung ulang diperiksa sama dengan output notebook asal.
- Uji muat ulang file model BiLSTM dan IndoBERTweet, ukuran model, jumlah parameter, dan waktu prediksi satu ulasan di CPU 2 thread untuk ketiga model dengan cara yang sama.
- Tabel utama empat model (metrik uji, validasi, manual, *overfitting*, stabilitas, waktu latih, ukuran, kecepatan), tabel 12 model, F1/*precision*/*recall* per label, interval kepercayaan *bootstrap* berpasangan, uji McNemar dengan koreksi Holm, *confusion matrix* berdampingan, pertukaran Bug-Performa, tumpang tindih kesalahan, Cohen's kappa, contoh ulasan sulit, kinerja per panjang ulasan dan per aplikasi, kesimpulan otomatis. 9 grafik.
- Dokumen baru `docs/15-comparison.md`; langkah Kaggle di `docs/08-kaggle-workflow.md`.
- Uji lokal dengan output Kaggle resmi berjalan tanpa galat; angka resmi menunggu Save Version.

### Model IndoBERTweet di Hugging Face Hub (5 Des 2026)

Mengapa: backend aplikasi di Hugging Face Spaces memuat model langsung dari Hub.

- Folder `model/` output notebook 07 v2 (IndoBERTweet base) diunggah sebagai model publik [`ziona-zyy/indobertweet-app-feedback-ewallet`](https://huggingface.co/ziona-zyy/indobertweet-app-feedback-ewallet) dengan *model card* (label, data, hasil, pengaturan latihan, contoh kode dengan `clean_light`, batasan).
- Uji muat ulang dari Hub tanpa token: 400 ulasan uji acak memberi prediksi sama 100 persen dengan output Kaggle.
- `models/README.md`, `docs/14-transformer.md`, dan keputusan hosting model di `docs/09-part2-roadmap.md` diperbarui.

### Angka resmi notebook 07 (5 Des 2026)

Mengapa: Save Version v2 notebook 07 selesai di Kaggle (scriptVersionId 378451720, GPU T4, 40 menit 35 detik). Angka resmi perlu dicatat di notebook dan dokumen.

- Notebook 07 bagian 20 (penafsiran) ditulis dengan angka v2: IndoBERTweet base terbaik menurut F1 validasi (0,9489), uji 0,9378 (accuracy 0,9448), test set manual 0,9360; IndoBERT p1 setara (0,9468 / 0,9411 / 0,9403, selisih di bawah variasi seed). Terhadap Linear SVM Part 1: uji +0,0061, manual +0,0301; terhadap BiLSTM notebook 06: uji +0,0153, manual +0,0235. Sedikit overfit (0,0463), stabilitas 3 seed F1 uji 0,9411 +/- 0,0042, label kedua 1,61 persen ulasan uji, model 443 MB, 73 ms per ulasan di CPU.
- `docs/14-transformer.md` bagian Hasil, status di `docs/README.md`, `notebooks/README.md`, `models/README.md`, dan `docs/09-part2-roadmap.md`.
- Hanya markdown yang berubah (bagian 20 dan satu kalimat alasan `MAX_LEN`); kode notebook sama dengan v2.

### Notebook 07: fine-tuning IndoBERT (5 Des 2026)

Mengapa: ketentuan Part 2 mewajibkan *fine-tuning* model Transformer (IndoBERT atau sejenisnya) dengan kurva *loss* dan *accuracy*, *confusion matrix*, dan *classification report*, yang dibandingkan dengan Part 1. Aplikasi juga membutuhkan model dalam format yang dapat diunggah ke Hugging Face Hub.

- Notebook baru `notebooks/07_indobert.ipynb` (Kaggle `07-indobert-app-feedback`, PyTorch + `transformers`): dua kandidat dengan pengaturan sama, IndoBERT base p1 (`indobenchmark/indobert-base-p1`, model utama) dan IndoBERTweet base (`indolem/indobertweet-base-uncased`, pembanding domain media sosial). Kandidat terbaik dipilih dengan F1 macro validasi.
- Masukan kolom `text` yang dibersihkan ringan (`clean_light`: NFKC, URL, HTML, emoji, huruf kecil, huruf berulang, spasi), bukan `clean_text`, karena *stemming* dan penghapusan *stopword* membuang konteks yang dipakai Transformer.
- `MAX_LEN` 128 dengan *dynamic padding*, AdamW 2e-5 dengan *warmup* linear 10 persen, *weight decay* 0,01, *mixed precision* fp16 di GPU, *class weight* balanced, *early stopping* *patience* 2 pada F1 macro validasi (maksimal 5 epoch).
- Evaluasi: kurva per epoch, classification report, confusion matrix data uji dan test set manual, tabel perbandingan seluruh model Part 1 dan notebook 06, F1 per label tiga model terbaik, pemeriksaan *overfitting* dengan ambang notebook 05, stabilitas dua *seed* tambahan, analisis kesalahan, analisis label kedua (ambang 0,30), visualisasi *attention* `[CLS]`, ukuran model, dan kecepatan prediksi CPU.
- Model terbaik disimpan di `model/` dalam format Hugging Face (`save_pretrained` model dan *tokenizer*, ditambah `model_config.json`) dengan uji muat ulang, untuk diunggah ke Hugging Face Hub dan dipakai *backend* Flask.
- Dokumen baru `docs/14-transformer.md`; langkah Kaggle di `docs/08-kaggle-workflow.md` (GPU dan Internet wajib); keputusan model Transformer dicatat di `docs/09-part2-roadmap.md`.
- Split tidak dihitung ulang; angka resmi menunggu Save Version di Kaggle.

### Angka resmi notebook 06 (5 Des 2026)

Mengapa: Save Version v1 notebook 06 selesai di Kaggle (scriptVersionId 378415884, GPU T4). Angka resmi perlu dicatat di notebook dan dokumen.

- Notebook 06 bagian 19 (penafsiran) ditulis dengan angka v1: BiLSTM + FastText terbaik menurut F1 validasi (0,9332), uji 0,9225, test set manual 0,9125; selisih dengan Linear SVM Part 1 uji -0,0091, manual +0,0066; keempat varian sedikit overfit dan tidak berbeda nyata dibanding variasi seed; label kedua muncul pada 3,34 persen ulasan uji.
- `docs/13-deep-learning.md` bagian Hasil, status di `docs/README.md`, `notebooks/README.md`, dan `models/README.md`.
- Hanya markdown yang berubah; kode notebook sama dengan v1.

### Notebook 06: BiLSTM dengan embedding FastText (5 Des 2026)

Mengapa: ketentuan Part 2 mewajibkan model LSTM, BiLSTM, atau GRU dengan embedding Word2Vec atau FastText, lengkap dengan kurva loss dan accuracy, confusion matrix, dan classification report, yang dibandingkan dengan baseline Part 1.

- Notebook baru `notebooks/06_bilstm.ipynb` (Kaggle `06-bilstm-app-feedback`, PyTorch): kosakata dari data latih, `MAX_LEN` 50, embedding diisi vektor FastText notebook 04 dan ikut di-fine-tune, BiLSTM 128 per arah dengan `pack_padded_sequence`, class weight balanced, early stopping pada F1 macro validasi.
- Empat varian dengan seed dan urutan batch yang sama: BiLSTM + FastText, BiLSTM + Word2Vec, BiGRU + FastText, BiLSTM + embedding acak. Varian terbaik dipilih dengan F1 macro validasi.
- Evaluasi: kurva per epoch, classification report, confusion matrix data uji dan test set manual, perbandingan dengan `part1_baseline.csv` notebook 05, pemeriksaan overfitting dengan ambang notebook 05, stabilitas tiga seed tambahan, analisis kesalahan, dan analisis label kedua (ambang 0,30) untuk aplikasi.
- Model terbaik disimpan di `model/` (`model.pt`, `vocab.json`, `model_config.json`) dengan uji muat ulang, untuk backend aplikasi.
- Dokumen baru `docs/13-deep-learning.md`; langkah Kaggle di `docs/08-kaggle-workflow.md`.
- Split tidak dihitung ulang; angka resmi menunggu Save Version di Kaggle.

### Angka resmi notebook 05 dan perbaikan tabel alur data (5 Des 2026)

Mengapa: Save Version v1 notebook 05 selesai (scriptVersionId 378370756). Angka resmi perlu dicatat di notebook dan dokumen, dan tabel alur data v1 salah menamai file scraping kedua sebagai "ulasan relevan" hasil filter, padahal itu scraping dengan urutan `Sort.MOST_RELEVANT`.

- Notebook 05 bagian 16 (penafsiran) ditulis dengan angka v1: Linear SVM + TF-IDF kata terbaik menurut validasi (0,9396), uji (0,9317), dan CV (0,9398 +/- 0,0068); sedikit overfit (selisih 0,0567) dengan `C=1,0` di puncak kurva validasi; Random Forest overfit (selisih 0,12 sampai 0,13); embedding sehat.
- Bagian 4.1: baris scraping diberi nama sesuai urutan (`Sort.NEWEST`, `Sort.MOST_RELEVANT`) dan ditambah baris gabungan unik `review_id` (uji lokal: 245.366).
- `docs/06-classical-ml.md`: tabel latih, validasi, uji, CV, test set manual, dan diagnosis.
- Id sel notebook 05 dibuat tetap agar diff berikutnya kecil.
- Angka model tidak berubah; hanya tabel alur data yang membutuhkan Save Version v2.

### Notebook 05: hasil lengkap Part 1 dan pemeriksaan overfitting (5 Des 2026)

Mengapa: hasil Part 1 tersebar di lima notebook, notebook 03 hanya mengukur data uji, dan Part 2 membutuhkan satu tabel pembanding resmi. Pengguna meminta satu notebook berisi seluruh hasil Part 1 beserta pemeriksaan overfitting.

- Notebook baru `notebooks/05_part1_results.ipynb` (Kaggle `05-part1-results-app-feedback`): statistik dataset dan EDA, hasil preprocessing per tahap, jumlah fitur dan contoh sparse, 12 kombinasi model dan representasi dilatih ulang dengan parameter notebook 03, confusion matrix ke-12 kombinasi, F1 per label, analisis kesalahan, dan Word2Vec serta FastText (vektor dibuka dari output notebook 04).
- Pemeriksaan overfitting: skor latih, validasi, dan uji setiap model dengan diagnosis otomatis (ambang 0,03 dan 0,08 pada selisih F1 macro latih dan validasi), validasi silang 5 fold ke-12 kombinasi, learning curve, kurva validasi parameter regularisasi model terbaik, dan kesimpulan per model.
- Skor pada test set manual 260 ulasan untuk setiap model.
- Model terbaik dipilih dengan F1 macro validasi lalu dikonfirmasi dengan data uji, validasi silang, dan test set manual. Output `part1_baseline.csv` dan `part1_summary.json` menjadi pembanding resmi Part 2.
- Uji lokal full run (scikit-learn 1.6.1, data identik dengan Save Version 5 Des): F1 macro uji ke-12 kombinasi sama persis dengan notebook 03 v3 (selisih 0), Linear SVM + TF-IDF kata tetap terbaik juga menurut data validasi. Angka resmi menunggu Save Version notebook 05.

Dokumen: [docs/06-classical-ml.md](docs/06-classical-ml.md), [docs/08-kaggle-workflow.md](docs/08-kaggle-workflow.md), [docs/09-part2-roadmap.md](docs/09-part2-roadmap.md), [notebooks/README.md](notebooks/README.md), [README.md](README.md).

### Analisis notebook 03 dan 04 dengan angka Save Version v3 (5 Des 2026)

Mengapa: setelah koreksi label tiga putaran dan split latih, validasi, dan uji, notebook 00 sampai 04 dijalankan ulang di Kaggle (lihat [Angka resmi Kaggle](#angka-resmi-kaggle)). Teks analisis notebook 03 (bagian 14) dan 04 (bagian 13.1) masih memakai angka Save Version lama.

- Notebook 03 bagian 14 ditulis ulang dengan angka v3: Linear SVM + TF-IDF kata F1 macro 0,9317; label tersulit kini Performa Aplikasi (F1 0,8798), dan pasangan Bug dengan Performa mencakup 266 dari 364 kesalahan. Tabel penafsiran sepuluh contoh salah klasifikasi diganti sesuai contoh baru (lima kesalahan model, tiga ambigu, dua lebih tepat diprediksi model). Keterbatasan diperbarui: label dikoreksi manual, perkiraan sisa salah label 6,9 persen.
- Notebook 04 bagian 13.1 ditulis ulang dengan angka v3: Word2Vec F1 macro 0,8484, FastText 0,8435; FastText menemukan kata asli pada 10 dari 10 typo buatan; pada t-SNE kata `error`, `bug`, dan `gagal` berada dekat kelompok Performa, sedangkan kelompok Bug berisi kosakata transaksi.
- Hanya sel markdown yang berubah; kode tidak berubah, sehingga Save Version v3 tetap berlaku.

Dokumen: [docs/06-classical-ml.md](docs/06-classical-ml.md), [docs/07-word-embedding.md](docs/07-word-embedding.md), [docs/README.md](docs/README.md).

### Koreksi label berbantuan model, test set manual, dan split validasi (4 Des 2026)

Pull request: [#20](https://github.com/zhafrandzaky/app-feedback-classifier/pull/20). Mengapa: sisa salah label sekitar 7 persen dari audit 30 Nov 2026 belum diperbaiki, dan Part 2 membutuhkan data validasi untuk *early stopping* serta pemeriksaan *overfitting*, ditambah penilaian yang tidak bergantung pada label aturan.

Notebook 00 (bagian 6.5 baru):

- Seluruh dataset diprediksi dengan *cross-validation* 5 *fold* berbasis grup oleh tiga model (Linear SVM + TF-IDF kata, Logistic Regression + BoW, Linear SVM + TF-IDF char). Ulasan yang labelnya ditolak minimal satu model dibaca manual, dua putaran: 1.791 diperiksa, 960 dikoreksi (696 dibuang, 197 ke Bug Aplikasi, 32 ke Performa Aplikasi, 20 ke Keamanan Aplikasi, 12 ke Permintaan Fitur, 3 ke Desain Antarmuka).
- Koreksi disimpan sebagai kunci teks (12 karakter awal SHA-1) di notebook, bukan edit CSV, sehingga reproducible. Output baru `label_overrides_applied.csv`.
- Full run lokal putaran pertama: 30.386 berlabel (Bug 19.954, Performa 5.158, Keamanan 3.096, Permintaan Fitur 1.517, Desain 661).
- Putaran kedua (5 Des 2026, target salah label di bawah 3 persen): sekitar 6.000 ulasan berisiko dibaca lagi, total koreksi 3.320 (2.530 dibuang, 790 pindah label). Dua aturan lanjutan hanya untuk Bug tanpa masalah uang: server atau jaringan bermasalah ke Performa (381), verifikasi identitas atau upgrade akun dibuang (117). Kolom baru `label_keyword`.
- Full run lokal putaran kedua: notebook 00 28.445 berlabel, notebook 01 28.421 (Bug 19.907, Performa 4.244, Keamanan 2.494, Permintaan Fitur 1.181, Desain 595).
- Putaran ketiga (5 Des 2026): seluruh 18.653 ulasan Bug Aplikasi yang tersisa dibaca manual. 2.687 koreksi tambahan (1.390 ke Performa, 1.160 dibuang, 115 ke Keamanan, 22 ke label lain), total koreksi 6.007 (3.690 dibuang, 2.317 pindah label).
- Full run lokal putaran ketiga: notebook 00 27.285 berlabel, notebook 01 27.261 (Bug 17.220, Performa 5.634, Keamanan 2.609, Permintaan Fitur 1.200, Desain 598).

Notebook 02:

- Split menjadi latih, validasi, dan uji (sekitar 70/10/20): fold pertama dari 5 `StratifiedGroupKFold` sebagai uji, lalu fold pertama dari 8 pada sisanya sebagai validasi. Uji lokal putaran kedua: 19.728 / 2.807 / 5.886, 0 `clean_text` bocor antarbagian.
- Test set berlabel manual 300 ulasan (60 per label aturan, dilabeli tanpa melihat label aturan) selalu ditempatkan di data uji. Kolom baru `text_key` dan `label_manual` di `dataset_split.csv`, file baru `manual_test_set.csv`.
- Label aturan sama dengan label manual pada 250 dari 300 ulasan. Ke-50 perbedaan dijadikan koreksi di notebook 00 (40 tidak relevan dibuang, 10 pindah label), sehingga test set manual berisi 260 ulasan.
- Audit acak buta baru 400 ulasan (`LABEL_AUDIT_RAW`, tabel `label_quality`): perkiraan salah label berbobot 8,9 persen (Bug 158/176 benar, Performa 86/92, Keamanan 48/50, Desain 38/40, Permintaan Fitur 37/40). Target 3 persen belum tercapai; sisa kesalahan terutama Bug yang sebenarnya keluhan layanan atau ambigu.
- Audit acak buta ketiga setelah putaran ketiga (`LABEL_AUDIT_3_RAW`, 400 ulasan acak sederhana): label cocok 372/400, perkiraan salah label berbobot 6,9 persen (Bug 238/251, Performa 65/73, Keamanan 41/44, Desain 11/14, Permintaan Fitur 17/18). Target 3 persen belum tercapai; 13 dari 28 ketidakcocokan adalah kasus batas Bug dengan Performa. Uji lokal putaran ketiga: latih 18.901, validasi 2.708, uji 5.652; fitur kata 30.268, char 13.691.

Notebook 03 dan 04: membaca kolom `split` baru (`train`, `val`, `test`). Model dan embedding tetap hanya dilatih pada `train` dan diuji pada `test`; `val` disimpan untuk notebook 05 dan Part 2. Uji lokal notebook 03 (label putaran kedua): terbaik tetap Linear SVM + TF-IDF kata, F1 macro 0,9630 (sebelumnya 0,9647 dengan label lama). Uji lokal notebook 04: Logistic Regression mean vector F1 macro Word2Vec 0,8677, FastText 0,8628. Dengan label putaran ketiga: notebook 03 terbaik Linear SVM + TF-IDF kata F1 macro 0,9317 (putaran kedua 0,9630; kesalahan terbanyak antara Bug dan Performa), notebook 04 Word2Vec 0,8472, FastText 0,8434. Angka resmi dan teks analisis notebook 03 dan 04 diperbarui setelah Save Version.

Dokumen: [docs/03-labeling-guidelines.md](docs/03-labeling-guidelines.md) (koreksi manual, test set manual, Keamanan Aplikasi diperjelas), [docs/02-dataset.md](docs/02-dataset.md), [docs/05-feature-extraction.md](docs/05-feature-extraction.md), [docs/08-kaggle-workflow.md](docs/08-kaggle-workflow.md).

### Audit menyeluruh notebook 00 sampai 02 (30 Nov 2026)

[PR #13](https://github.com/zhafrandzaky/app-feedback-classifier/pull/13), di-merge 2026-12-01 ([b9e07cc](https://github.com/zhafrandzaky/app-feedback-classifier/commit/b9e07cc)). Mengapa: sebelum dataset split dibuat dan notebook 03 dimulai, seluruh output resmi hari ini (notebook 00 v4, notebook 01 v6, notebook 02 v4) diaudit sekali secara menyeluruh agar tidak perlu menjalankan ulang Kaggle berkali-kali.

Notebook 00, aturan label revisi 4 (rincian di [docs/03-labeling-guidelines.md](docs/03-labeling-guidelines.md)):

- Audit 30 sampai 40 ulasan acak per label dari output v4 menemukan salah label sistematis pada empat label minoritas: kode masuk OVO (`kode security`) terbaca sebagai Keamanan, transfer atau top up gagal terbaca sebagai pembobolan, `tambah` dalam arti "makin" dan kalimat pujian ("fitur yang disediakan") terbaca sebagai Permintaan Fitur, keluhan biaya dan layanan lambat terbaca sebagai Desain atau Performa, serta aplikasi yang kembali sendiri ke menu utama terbaca sebagai Desain.
- Setiap pola diperbaiki dengan pola baru atau batasan konteks, ditambah aturan kata pertentangan: ulasan "X bagus, tapi Y" dibuang jika bagian setelah `tapi` mengarah ke label lain.
- Dari 533 ulasan label minoritas yang dibuang revisi ini, cek 30 sampel acak: 22 memang salah label, 3 sebenarnya benar, 5 ambigu.
- Full run lokal mode Batch pada data scraping yang sama: 31.082 berlabel (Bug 20.065, Performa 5.407, Keamanan 3.252, Permintaan Fitur 1.621, Desain 737). Cek akhir 30 ulasan acak per label: Bug 1/30, Performa 4/30, Keamanan 4/30, Permintaan Fitur 6/30, Desain 4/30. Sisa kesalahan membutuhkan pemahaman konteks (perbandingan dengan aplikasi lain, fitur yang belum tersedia untuk akun tertentu, ulasan dua topik) dan dicatat sebagai keterbatasan.

Notebook 01:

- `DIANA` (asisten virtual DANA) sebelumnya di-stem menjadi `ana` (211 kemunculan), sekarang dilindungi.
- `PHRASES` diperluas: `log out`, `go pay`, `shopee pay`, `e wallet`, `e money`, `force close`, `security code`, `pop up`, `customer care`, dan lainnya. Sebelumnya potongan seperti `wallet` (386), `pay` (320), `out` (164), dan `code` (205) tersisa sendirian. `PHRASES` juga diterapkan ulang setelah koreksi typo.
- SLANG bertambah 7 entri (`kasi`, `masak`, `tu`, `lu`, `lo`, `elu`, `loe`) menjadi 510, dan seruan `ah`, `oi`, `hm`, `ih`, `ha`, `wkwk` menjadi stopword.
- Full run lokal: 31.058 baris (24 hampir kembar dibuang), kosakata `clean_text` 11.159, typo 2.872 pasangan (2.746 otomatis, 126 manual), 7.417 kata diganti.

Notebook 02:

- Split diganti dari `train_test_split` menjadi `StratifiedGroupKFold` dengan grup `clean_text`. Sebelumnya 122 ulasan uji (2,02 persen) memiliki `clean_text` yang sama persis dengan ulasan latih, sehingga skor uji sedikit terlalu optimis. Sekarang 0, dan notebook menghentikan run jika ada yang bocor.
- Full run lokal (scikit-learn 1.9.1): latih 24.846, uji 6.212, fitur kata 40.024, fitur char 16.405. Save Version di Kaggle menghasilkan latih 24.853, uji 6.205, fitur kata 39.967, fitur char 16.375. Selisih ini berasal dari versi scikit-learn: cara `StratifiedGroupKFold` membagi grup berubah sejak versi 1.8, dan split Kaggle dapat direproduksi persis dengan scikit-learn 1.5.2, 1.6.1, dan 1.7.2. Kedua split sama-sama bebas kebocoran. Angka resmi memakai output Kaggle, dan notebook 03 membaca `dataset_split.csv` dari Kaggle sehingga split tetap sama.

Rencana: notebook 03 (model ML klasik) dan notebook 04 (word embedding).

### Notebook 03: model ML klasik (1 Des 2026)

[PR #15](https://github.com/zhafrandzaky/app-feedback-classifier/pull/15), di-merge 2026-12-01 ([39917e1](https://github.com/zhafrandzaky/app-feedback-classifier/commit/39917e1)). Mengapa: tahap wajib Part 1 berikutnya setelah dataset split resmi dibuat.

- Notebook baru `notebooks/03_classical_ml.ipynb` (Kaggle `03-ml-classification-app-feedback`) dengan Input `app-feedback-ewallet-split`.
- Membaca kolom `split` dari `dataset_split.csv` dan parameter vectorizer dari `representation_config.json`, tanpa menghitung ulang split, sehingga data uji sama persis dengan notebook 02 apa pun versi scikit-learn-nya.
- 12 kombinasi: Multinomial Naive Bayes, Linear SVM, Logistic Regression, dan Random Forest pada BoW, TF-IDF kata, dan TF-IDF char n-gram, ditambah baseline mayoritas.
- Ketidakseimbangan ditangani dengan bobot kelas tanpa downsampling: `class_weight='balanced'` untuk SVM, LR, dan RF, serta `sample_weight` seimbang untuk Naive Bayes. Ada pembanding dengan dan tanpa bobot.
- Evaluasi: accuracy, precision, recall, F1 (macro, weighted, per label) dengan F1 macro sebagai metrik utama, confusion matrix, fitur pemicu per label, pasangan label yang tertukar, contoh salah klasifikasi, validasi silang 5 lipatan model terbaik, dan analisis tertulis termasuk keterbatasan sekitar 7 persen label keliru.
- Diuji lokal dengan data tiruan berukuran sama (31.058 baris) pada scikit-learn 1.5.2, 1.6.1, 1.7.2, dan 1.9.1: smoke test sekitar 10 detik, full run sekitar 1,5 menit.
- Save Version v1 (`scriptVersionId` 376636986) selesai sekitar 5 menit tanpa error; angka resmi di tabel [Angka resmi Kaggle](#angka-resmi-kaggle).

### Hasil resmi notebook 03 dan analisis berbasis hasil (1 Des 2026)

PR belum di-merge. Mengapa: output v1 sudah diunduh dan diverifikasi (F1 macro dan accuracy ke-12 kombinasi dihitung ulang dari `test_predictions.csv` dan cocok dengan `model_results.csv`), sehingga angka resmi dapat dicatat dan penafsiran di notebook disesuaikan dengan hasil nyata.

- Bagian 14 notebook ditulis ulang berdasarkan hasil v1: Linear SVM terbaik di ketiga representasi, BoW sedikit lebih baik daripada TF-IDF untuk Logistic Regression (berbeda dari dugaan awal), char n-gram paling rendah untuk model linear, Random Forest condong ke Bug Aplikasi, dan Naive Bayes dengan bobot seimbang terlalu sering menebak label kecil.
- Bagian 14.2 baru: dugaan penyebab untuk sepuluh contoh salah klasifikasi. Empat kesalahan model, empat ambigu atau dua topik, dan dua lebih tepat diprediksi model daripada labelnya.
- Bagian 14.3 menegaskan keterbatasan: model terbaik hanya salah sekitar 2 persen, lebih kecil dari perkiraan 7 persen salah label, sehingga model ikut meniru label keliru dan akurasi terhadap label manusia kemungkinan lebih rendah.
- Hanya sel markdown yang berubah; kode dan output sama dengan v1.
- `docs/06-classical-ml.md` berisi tabel hasil lengkap untuk laporan.

### Notebook 04: word embedding Word2Vec dan FastText (1 Des 2026)

[PR #17](https://github.com/zhafrandzaky/app-feedback-classifier/pull/17), di-merge 2026-12-01 ([bbebadd](https://github.com/zhafrandzaky/app-feedback-classifier/commit/bbebadd)). Mengapa: tahap wajib terakhir Part 1, dengan perbandingan Word2Vec dan FastText sesuai keputusan kelompok 28 Nov 2026.

- Notebook baru `notebooks/04_word_embedding.ipynb` (Kaggle `04-word-embedding-app-feedback`) dengan Input `app-feedback-ewallet-split`, memakai kolom `split` yang sama dengan notebook 03.
- Word2Vec dan FastText dilatih pada `clean_text` data latih dengan parameter yang sama: skip-gram, dimensi 100, jendela 5, `min_count` 2, 20 epoch, `seed` 42, satu worker. FastText memakai n-gram karakter 3 sampai 6 dan `bucket` 200 ribu.
- Isi: statistik korpus, tabel parameter, dimensi dan contoh vektor, tabel 10 kata (dua per label) dengan 5 kata paling mirip di setiap model, heatmap kemiripan, pasangan kata berkaitan dan tidak berkaitan, analisis kata di luar kosakata dan typo buatan, PCA dan t-SNE kata khas label dengan silhouette score, rata-rata vektor + Logistic Regression sebagai pembanding TF-IDF, serta ringkasan dan penafsiran.
- Diuji lokal dengan data tiruan berukuran sama (31.058 baris, gensim 4.4.0, scikit-learn 1.6.1): smoke test sekitar 15 detik, full run sekitar 25 detik, output identik pada dua nilai `PYTHONHASHSEED` berbeda. Angka resmi menunggu Save Version.
- `docs/07-word-embedding.md` ditulis ulang, `docs/08-kaggle-workflow.md` mendapat langkah notebook 04, dan Input notebook 04 diganti dari `clean_dataset_part1.csv` menjadi `dataset_split.csv`.

### Hasil resmi notebook 04 v2 (1 Des 2026)

PR belum di-merge. Mengapa: output Save Version v2 diunduh dan diperiksa; perbaikan PR #18 terbukti berjalan, sehingga angka final dapat dicatat.

- Vektor kata v2 identik dengan v1 (dibandingkan langsung), begitu pula pasangan kata, kata di luar kosakata, typo, dan hasil klasifikasi.
- Kata mirip lebih bersih: kedua model berbagi rata-rata 3,9 dari 5 kata (v1: 1,9). Silhouette naik dari 0,048 dan 0,044 menjadi 0,162 dan 0,160, dan t-SNE menunjukkan lima kelompok kata yang jelas.
- Bagian 13.1 diperbarui dengan contoh tetangga dan pengamatan t-SNE dari v2. Hanya sel markdown yang berubah.
- `docs/07-word-embedding.md` mendapat angka final dan contoh tabel kata mirip.

### Hasil resmi notebook 04 v1 dan perbaikan pemilihan kata (1 Des 2026)

[PR #18](https://github.com/zhafrandzaky/app-feedback-classifier/pull/18), di-merge 2026-12-01 ([060470d](https://github.com/zhafrandzaky/app-feedback-classifier/commit/060470d)). Mengapa: output Save Version v1 (`scriptVersionId` 376863804) diunduh dan diperiksa. Run bersih tanpa error, tetapi dua bagian belum mencerminkan data dengan baik.

- Kata yang digambar di PCA dan t-SNE (bagian 11) sebelumnya dipilih dengan *lift* minimal 1,2 dan diurutkan berdasarkan frekuensi. Pada label kecil ambang ini meloloskan kata umum (`aplikasi`, `bagus`, `banget`, `mau`, `kalau`, `dana`), sehingga silhouette score v1 hanya 0,048 (Word2Vec) dan 0,044 (FastText). Sekarang dipilih dengan chi-square satu-lawan-sisanya (asosiasi positif, chi-square minimal 10,83 atau p = 0,001), seperti grafik term pembeda notebook 02.
- Tabel kata mirip (bagian 8 dan 10) sebelumnya memuat banyak kata langka yang vektornya kurang stabil (`kenepa`, `hadeuhh`, `jlk`, `thermal`). Sekarang kata mirip hanya dicari di antara kata dengan frekuensi minimal 10 (`restrict_vocab`). Kata langka tetap punya vektor dan tetap dipakai untuk klasifikasi.
- Bagian 13.1 ditulis ulang dengan angka v1 untuk bagian yang tidak berubah (pelatihan, kosakata, pasangan kata, kata di luar kosakata, typo, klasifikasi). Pelatihan memakai `seed` tetap dan satu worker, sehingga angka tersebut sama pada v2.
- Perlu Save Version v2 untuk tabel bagian 8, gambar bagian 11, dan silhouette score.

## Angka resmi Kaggle

Angka yang sudah diverifikasi dengan mengunduh output Save Version.

| Tanggal | Notebook dan versi | Hasil | Dataset Kaggle |
|---|---|---|---|
| 2026-12-05 | 04, v3 "v3 train val test" (gensim 4.4.0) | Korpus 18.901 ulasan latih, 321.526 token, kosakata 3.778. Rata-rata vektor + Logistic Regression F1 macro: Word2Vec 0,8484, FastText 0,8435. Typo buatan: kata asli tetangga pertama FastText pada 10 dari 10. Silhouette 0,2032 dan 0,2011. Token uji di luar kosakata 2,06 persen (23,92 persen ulasan uji) | Output notebook |
| 2026-12-05 | 03, v3 "v3 train val test" (scikit-learn 1.6.1) | Terbaik Linear SVM + TF-IDF kata: F1 macro 0,9317, accuracy 0,9356, 364 salah dari 5.652. CV 5 fold F1 macro 0,9398 +/- 0,0068. Representasi terbaik tiap model: Logistic Regression BoW 0,9223, Random Forest BoW 0,8841, Naive Bayes BoW 0,8759. Baseline mayoritas accuracy 0,6198, F1 macro 0,1531. Label tersulit Performa Aplikasi (F1 0,8798) | Output notebook |
| 2026-12-05 | 02, v6 "v6 train val test" | Latih 18.901, validasi 2.708, uji 5.652 (0 `clean_text` bocor antarbagian), fitur kata 30.268, fitur char 13.691, test set manual 260 ulasan | `app-feedback-ewallet-split` versi 2 |
| 2026-12-05 | 01, v8 "v8 label fix" | 27.261 baris: Bug 17.220, Performa 5.634, Keamanan 2.609, Permintaan Fitur 1.200, Desain 598 | `app-feedback-ewallet-clean` versi 6 |
| 2026-12-05 | 00, v6 "v6 label fix" (6.007 koreksi manual) | 27.285 berlabel: Bug 17.236, Performa 5.637, Keamanan 2.614, Permintaan Fitur 1.200, Desain 598 | `app-feedback-ewallet-reviews` versi 4 |
| 2026-12-01 | 00, v5 "v5 audit" (aturan revisi 4) | 31.082 berlabel: Bug 20.065, Performa 5.407, Keamanan 3.252, Permintaan Fitur 1.621, Desain 737 | `app-feedback-ewallet-reviews` versi baru |
| 2026-12-01 | 01, v7 "v7 audit" | 31.058 baris: Bug 20.049, Performa 5.404, Keamanan 3.247, Permintaan Fitur 1.621, Desain 737. SLANG 510, typo 2.872 pasangan (2.746 otomatis, 126 manual), 7.417 kata diganti, kosakata 48.579 menjadi 11.159 | `app-feedback-ewallet-clean` versi baru |
| 2026-12-01 | 02, v5 "v5 group split" | Latih 24.853, uji 6.205 (`StratifiedGroupKFold`, 0 ulasan uji kembar dengan latih), fitur kata 39.967, fitur char 16.375 | `app-feedback-ewallet-split` (dibuat dari output ini) |
| 2026-12-01 | 03, v1 (`scriptVersionId` 376636986, scikit-learn 1.6.1) | Terbaik Linear SVM + TF-IDF kata: F1 macro 0,9647, accuracy 0,9805, 121 salah dari 6.205. CV 5 fold F1 macro 0,9578 +/- 0,0055. Representasi terbaik tiap model: Logistic Regression BoW 0,9529, Random Forest char 0,9083, Naive Bayes BoW 0,8714. Baseline mayoritas accuracy 0,6522, F1 macro 0,1579 | Output notebook (belum dijadikan dataset) |
| 2026-12-01 | 04, v2 (`scriptVersionId` 376883851, versi final, gensim 4.4.0) | Vektor, OOV, typo, dan klasifikasi identik dengan v1. Kata mirip dicari di 1.607 kata (frekuensi minimal 10), rata-rata 3,9 dari 5 kata mirip sama di kedua model. Silhouette 15 kata khas per label: Word2Vec 0,1619, FastText 0,1600. PCA 2 komponen 19,0 dan 19,2 persen. Waktu latih 32,5 dan 62,1 detik | Output notebook |
| 2026-12-01 | 04, v1 (`scriptVersionId` 376863804, gensim 4.4.0) | Korpus 24.853 ulasan latih, 442.279 token, kosakata 4.670 kata, dimensi 100. Waktu latih Word2Vec 40,9 detik, FastText 78,0 detik. Token uji di luar kosakata 1,84 persen (22,06 persen ulasan uji). Typo buatan: kata asli tetangga pertama FastText pada 9 dari 10, cosine rata-rata 0,926. Rata-rata vektor + Logistic Regression F1 macro: Word2Vec 0,8223, FastText 0,8272 | Output notebook |
| 2026-11-30 | 00, v4 "v4 label context" (aturan revisi 3) | 30.208 berlabel: Bug 18.673, Performa 5.503, Keamanan 3.541, Permintaan Fitur 1.721, Desain 770. Ulasan mentah 151.850 terbaru dan 151.850 relevan | `app-feedback-ewallet-reviews` versi 2 |
| 2026-11-30 | 01, v6 "v6 label context" | 30.184 baris: Bug 18.657, Performa 5.500, Keamanan 3.536, Permintaan Fitur 1.721, Desain 770. SLANG 503, typo 2.808 pasangan (2.682 otomatis, 126 manual), 7.230 kata diganti, kosakata 47.663 menjadi 11.034 | `app-feedback-ewallet-clean` versi baru |
| 2026-11-30 | 02, v4 | Latih 24.147, uji 6.037 (split acak, 122 ulasan uji kembar dengan latih), fitur kata 39.379, fitur char 16.296 | Belum dibuat (ditunda karena audit di atas) |
| 2026-11-28 | 00, v3 (aturan revisi 2) | 29.935 berlabel | `app-feedback-ewallet-reviews` versi 1 |

Output notebook 00 v6, 01 v8, 02 v6, dan 03 v3 identik byte dengan full run lokal (03 kecuali waktu latih); notebook 04 v3 hanya berbeda pada nilai pecahan sekitar 0,0001 (cosine) dan 0,001 (F1 macro). Output notebook 00 v5 dan 01 v7 identik byte dengan full run lokal. Output notebook 02 v5 berbeda dari full run lokal karena versi scikit-learn (lihat entri audit di atas); angka di tabel ini adalah angka Kaggle.

## Ringkasan kronologis

| Tanggal | PR | Tahap | Ringkasan |
|---|---|---|---|
| 2026-11-27 | (langsung ke `main`) | Repo | Struktur awal, dokumentasi, skill, notebook 00 |
| 2026-11-27 | [#1](https://github.com/zhafrandzaky/app-feedback-classifier/pull/1) | 00 | Mode run Kaggle dan sumber data otomatis |
| 2026-11-27 | [#2](https://github.com/zhafrandzaky/app-feedback-classifier/pull/2) | Repo | Aturan laporan tautan dan langkah lanjutan |
| 2026-11-27 | [#3](https://github.com/zhafrandzaky/app-feedback-classifier/pull/3) | 00 | Aturan label revisi 1 dan sumber ulasan relevan |
| 2026-11-27 | [#4](https://github.com/zhafrandzaky/app-feedback-classifier/pull/4) | 00 | Aturan label revisi 2: negasi, pujian, spam |
| 2026-11-28 | [#5](https://github.com/zhafrandzaky/app-feedback-classifier/pull/5) | 01 | Notebook EDA dan preprocessing |
| 2026-11-28 | [#6](https://github.com/zhafrandzaky/app-feedback-classifier/pull/6) | 01 | Koreksi typo, stemming cepat, perbaikan stem |
| 2026-11-28 | [#7](https://github.com/zhafrandzaky/app-feedback-classifier/pull/7) | 01 | Proteksi stem untuk bentuk berimbuhan |
| 2026-11-28 | [#8](https://github.com/zhafrandzaky/app-feedback-classifier/pull/8) | 02 | Notebook representasi teks |
| 2026-11-28 | [#9](https://github.com/zhafrandzaky/app-feedback-classifier/pull/9) | 01, 02 | Typo sering dan grafik chi-square |
| 2026-11-28 | [#10](https://github.com/zhafrandzaky/app-feedback-classifier/pull/10) | 01 | Pembakuan bentuk lisan dan typo sisa |
| 2026-11-28 | [#11](https://github.com/zhafrandzaky/app-feedback-classifier/pull/11) | 00, 01 | Aturan label revisi 3 dan penyatuan istilah dua kata |
| 2026-11-30 | [#12](https://github.com/zhafrandzaky/app-feedback-classifier/pull/12) | Repo | Changelog ini |
| 2026-12-01 | [#13](https://github.com/zhafrandzaky/app-feedback-classifier/pull/13) | 00, 01, 02 | Audit menyeluruh: label revisi 4, istilah dua kata, split berbasis grup |
| 2026-12-01 | [#15](https://github.com/zhafrandzaky/app-feedback-classifier/pull/15) | 03 | Notebook model ML klasik |

## Notebook 00: scraping dan pelabelan

File: `notebooks/00_scraping_dataset.ipynb`. Rincian aturan ada di [docs/02-dataset.md](docs/02-dataset.md) dan [docs/03-labeling-guidelines.md](docs/03-labeling-guidelines.md).

### 2026-11-28: Aturan label revisi 3 berbasis konteks

PR [#11](https://github.com/zhafrandzaky/app-feedback-classifier/pull/11), commit [`803bced`](https://github.com/zhafrandzaky/app-feedback-classifier/commit/803bced)

Mengapa: audit sampel output v3 menemukan sekitar 15% salah label pada empat label selain Bug Aplikasi.

Perubahan:

- Negasi diperluas, sehingga "tidak pernah ada gangguan" dan "no lemot" tidak lagi dihitung sebagai keluhan. Kata `gangguan`, `down`, `kendala`, dan `masalah` ikut dinegasikan.
- Bobot kata yang sering muncul sebagai pujian diturunkan: `skin` (item game) menjadi 1, `tema` menjadi 2, `fitur baru` menjadi 1.
- Pemakaian teknis kata `tampilan` (`tampilan awal`, `tampilan putih`, `tampilan loading`) tidak lagi dihitung sebagai Desain Antarmuka.
- "bukan saya yang" hanya dihitung sebagai Keamanan Aplikasi jika diikuti kata transaksi.
- Pola Bug Aplikasi baru: aplikasi tiba-tiba keluar, serta langkah perbaikan yang sudah dicoba pengguna (`uninstall`, `install ulang`, `clear cache`).
- Pola `Lainnya` baru (ulasan dibuang): CS sulit dihubungi, pencairan Prakerja dan bansos, verifikasi KTP atau selfie gagal, dan kata `biaya`.
- Penyambungan awalan `di-` diperluas ke `pencet`, `klik`, `tekan`, `akses`, dan `proses`.

Hasil (full run lokal pada data scraping yang sama, tanpa scraping ulang): 30.208 ulasan berlabel (Bug 18.673, Performa 5.503, Keamanan 3.541, Permintaan Fitur 1.721, Desain 770). Audit ulang 20 ulasan acak per label menemukan sekitar 8 salah label dari 100, turun dari sekitar 15%.

### 2026-11-27: Aturan label revisi 2, negasi, pujian, dan spam

PR [#4](https://github.com/zhafrandzaky/app-feedback-classifier/pull/4), commit [`3e8b99b`](https://github.com/zhafrandzaky/app-feedback-classifier/commit/3e8b99b)

Mengapa: cek 50 ulasan acak per label pada Save Version 2 menemukan banyak salah label. Contohnya saran non-fitur di Permintaan Fitur, pujian umum di Desain Antarmuka, kalimat bernegasi di Performa Aplikasi, dan spam copy-paste.

Perubahan:

- Kata keluhan setelah `tidak`, `jangan`, `minim`, atau dalam daftar setelah `bebas`, `tanpa`, `anti` diberi awalan `neg_` sehingga tidak dihitung. Contoh: "tidak lemot" tidak lagi menjadi keluhan performa.
- Pujian umum seperti "mudah digunakan" perlu kata tampilan, menu, atau navigasi agar dihitung sebagai Desain Antarmuka.
- `saran` saja tidak lagi cukup untuk Permintaan Fitur.
- `Lainnya` menangkap permintaan saldo atau limit, ketersediaan per kota, akun diblokir, proses layanan lambat, dan ajakan untuk tidak memakai aplikasi.
- Saldo yang lama masuk dan transaksi pending dipindah ke Bug Aplikasi.
- Filter spam template: ulasan yang berbagi rangkaian 8 kata dengan minimal 10 ulasan lain dibuang (sekitar 356 ulasan).

Hasil (data versi 2): 29.935 ulasan berlabel. Perkiraan ketepatan dari cek cepat 50 sampel per label naik paling besar pada Desain Antarmuka (sekitar 15/50 menjadi 41/50) dan Permintaan Fitur (sekitar 34/50 menjadi 43/50). Save Version 3 dengan aturan ini menjadi dataset Kaggle `app-feedback-ewallet-reviews` (29.935 baris).

### 2026-11-27: Aturan label revisi 1 dan sumber ulasan relevan

PR [#3](https://github.com/zhafrandzaky/app-feedback-classifier/pull/3), commit [`a0f3d6f`](https://github.com/zhafrandzaky/app-feedback-classifier/commit/a0f3d6f), [`34d2ce7`](https://github.com/zhafrandzaky/app-feedback-classifier/commit/34d2ce7), [`d0436b2`](https://github.com/zhafrandzaky/app-feedback-classifier/commit/d0436b2)

Mengapa: Save Version 1 (151.850 ulasan mentah) hanya menghasilkan 347 Desain Antarmuka dan 462 Permintaan Fitur, karena kedua jenis masukan ini jarang ada di ulasan terbaru. Pola Permintaan Fitur yang lama juga terlalu longgar.

Perubahan:

- Sumber kedua `Sort.MOST_RELEVANT` (8.000 ulasan per bintang per aplikasi) disimpan ke `scraped_reviews_relevant.csv` dan digabung dengan ulasan terbaru berdasarkan `review_id`. `raw_dataset.csv` mendapat kolom `source`.
- Permintaan Fitur wajib menyebut fitur, menu, opsi, atau kata kerja seperti "ditambahkan". Pola lama ("semoga bisa membantu") memberi banyak label yang salah.
- Desain Antarmuka mendapat pola kemudahan pemakaian, iklan yang mengganggu, ukuran tulisan, dan tema.
- Bug Aplikasi mendapat pola "tidak bisa diakses", "layar putih", dan "tidak muncul", termasuk urutan kata terbalik.
- Label bantu `Lainnya` diperluas (biaya, paylater, promo, upgrade akun, komentar soal bintang, teks berbahasa Inggris) agar ulasan di luar lima label dibuang.
- Normalisasi menyambung awalan `di` yang terpisah dan melepas akhiran `-nya`. `MIN_WORDS` turun dari 5 menjadi 3.

Hasil (run lokal mode Batch): 33.952 ulasan berlabel, dengan Desain Antarmuka 3.014 dan Permintaan Fitur 2.393.

### 2026-11-27: Mode run Kaggle dan sumber data otomatis

PR [#1](https://github.com/zhafrandzaky/app-feedback-classifier/pull/1), commit [`10b5772`](https://github.com/zhafrandzaky/app-feedback-classifier/commit/10b5772)

Mengapa: flag `SCRAPE` manual harus diganti antara Run All dan Save Version, sehingga mudah lupa dan hasil tidak konsisten.

Perubahan:

- Mode dibaca dari `KAGGLE_KERNEL_RUN_TYPE`: `Interactive` menjalankan smoke test (200 ulasan per bintang per aplikasi), `Batch` (Save Version) menjalankan scraping penuh.
- Jika `scraped_reviews_all.csv` sudah ada sebagai Input, file itu dipakai dan scraping dilewati. File disalin ke Output agar setiap versi dapat menjadi Kaggle Dataset.
- Pesan galat yang jelas jika scraping dibutuhkan tetapi Internet mati.
- Konvensi ini dicatat di `CLAUDE.md`, `docs/08-kaggle-workflow.md`, dan skill `kaggle-nlp-notebook` untuk notebook berikutnya.

### 2026-11-27: Versi awal

Commit [`15a7799`](https://github.com/zhafrandzaky/app-feedback-classifier/commit/15a7799)

Notebook 00 pertama: scraping ulasan Google Play DANA, GoPay, OVO, dan ShopeePay, lalu pelabelan berbasis kata kunci berbobot.

## Notebook 01: EDA dan preprocessing

File: `notebooks/01_eda_preprocessing.ipynb`. Rincian tahap ada di [docs/04-preprocessing.md](docs/04-preprocessing.md).

### 2026-11-28: Penyatuan istilah dua kata dan sisa slang

PR [#11](https://github.com/zhafrandzaky/app-feedback-classifier/pull/11), commit [`14c613f`](https://github.com/zhafrandzaky/app-feedback-classifier/commit/14c613f)

Mengapa: audit output v3 menemukan `top up` dan `topup` belum seragam, sehingga satu konsep terpecah menjadi dua fitur. Audit yang sama menemukan sisa slang dan dua hasil stem yang mengubah makna.

Perubahan:

- `PHRASES` menyatukan istilah dua kata menjadi satu token: `top up` menjadi `topup`, `log in` menjadi `login`, `customer service` menjadi `cs`.
- Sekitar 65 entri SLANG baru, terutama akhiran `-in` dan singkatan. Kamus SLANG berisi 503 entri.
- Token sisa `ng` dan `ngg` dibuang.
- Stem diperbaiki: `bersihkan` sebelumnya menjadi `sih`, dan `mengaku` sebelumnya menjadi `aku`.

Hasil (full run lokal): 30.184 baris tanpa `clean_text` kosong. Token `topup` muncul 3.941 kali, sedangkan `top` yang tersisa sendiri hanya 86. Kosakata 11.034 kata.

### 2026-11-28: Pembakuan bentuk lisan dan typo sisa

PR [#10](https://github.com/zhafrandzaky/app-feedback-classifier/pull/10), commit [`da1bf48`](https://github.com/zhafrandzaky/app-feedback-classifier/commit/da1bf48)

Mengapa: audit output Kaggle v4 menemukan bentuk lisan, singkatan, dan typo yang masih sering muncul di `clean_text`. Satu temuan penting: Sastrawi memotong `sebelum` menjadi `belum`, sehingga kata itu berubah menjadi negasi (282 kemunculan).

Perubahan:

- Sekitar 125 entri SLANG untuk bentuk lisan dan singkatan, misalnya `nyangkut` menjadi `tersangkut`, `ngasih` menjadi `kasih`, `nyoba` menjadi `coba`, `sja` menjadi `saja`, `kmrn` menjadi `kemarin`.
- Sekitar 45 pasangan `TYPO_MANUAL`, misalnya `ttap`, `toup`, `apdate`.
- `TYPO_IGNORE` untuk bentuk lisan yang ternyata dikoreksi ke kata lain (`ngalahin` sempat menjadi `ngalamin`).
- `STEM_PROTECT` untuk `sebelum` dan `mengerti`.

Hasil (full run lokal, dibanding Kaggle v4): 3.859 baris `clean_text` berubah dan semuanya pembakuan yang dimaksud. Kolom lain identik. Kosakata turun dari 11.259 menjadi 11.050.

### 2026-11-28: Koreksi typo yang sering muncul

PR [#9](https://github.com/zhafrandzaky/app-feedback-classifier/pull/9), commit [`5b37742`](https://github.com/zhafrandzaky/app-feedback-classifier/commit/5b37742)

Mengapa: typo seperti `tida` (25 kali), `sring`, dan `applikasi` muncul lebih dari 10 kali, sehingga lolos dari syarat frekuensi koreksi otomatis yang hanya menyasar kata langka.

Perubahan: sekitar 60 pasangan yang sudah diperiksa ditambahkan ke `TYPO_MANUAL`. Pasangan yang ambigu (`sma`, `back`, `date`, `mail`) sengaja tidak dimasukkan.

Hasil (full run lokal, dibanding Kaggle v3): 983 baris `clean_text` berubah. Token `tida`, `tdak`, `sring`, `applikasi`, dan `transper` menjadi 0.

### 2026-11-28: Proteksi stem untuk bentuk berimbuhan

PR [#7](https://github.com/zhafrandzaky/app-feedback-classifier/pull/7), commit [`f5a70b9`](https://github.com/zhafrandzaky/app-feedback-classifier/commit/f5a70b9)

Mengapa: pemeriksaan output Save Version 2 menemukan `lemotnya` di-stem menjadi `lot` (40 ulasan) dan `pemasukan` menjadi `pasu` (19 ulasan). `STEM_PROTECT` hanya melindungi bentuk dasar.

Perubahan: `STEM_PROTECT` juga berlaku untuk bentuk berimbuhan sederhana (`-nya`, `-lah`, `-kah`, `se-`, `ter-`), dan `pemasukan` dipetakan ke `masuk`.

Hasil: 195 baris `clean_text` berubah, semuanya perbaikan. Token `lot` dan `pasu` menjadi 0.

### 2026-11-28: Koreksi typo, stemming cepat, dan perbaikan stem

PR [#6](https://github.com/zhafrandzaky/app-feedback-classifier/pull/6), commit [`df0ddd3`](https://github.com/zhafrandzaky/app-feedback-classifier/commit/df0ddd3), [`1162d93`](https://github.com/zhafrandzaky/app-feedback-classifier/commit/1162d93)

Mengapa: Save Version 1 membutuhkan 854 detik untuk stemming, typo pengguna masih lolos, dan beberapa hasil stem Sastrawi mengubah makna kata.

Perubahan:

- Tahap baru koreksi typo: kata langka yang tidak dikenal diganti kata sering yang paling mirip menurut jarak edit OSA (`rapidfuzz`). Pengamannya: kamus kata dasar Sastrawi, stopword, daftar istilah domain, huruf pertama sama, kata tujuan minimal 10 kali lebih sering, dan hanya satu kandidat terbaik. Ditambah `TYPO_MANUAL` dan `TYPO_IGNORE`, serta output `typo_corrections.csv`.
- Kamus kata dasar Sastrawi diubah dari list menjadi set. Hasil stem identik, dan waktu stemming full run turun ke di bawah 1 detik, sehingga `multiprocessing` dihapus.
- Stem yang mengubah makna diperbaiki dengan stopword, `STEM_PROTECT`, dan `STEM_OVERRIDE`. Contoh: `melakukan` (sebelumnya `laku`), `menarik` (sebelumnya `tarik`), `berikan` (sebelumnya `ikan`), `memasukan` (sebelumnya `pasu`), `penarikan` (sebelumnya `tari`).
- Akhiran `-nya` pada kata serapan dilepas (`fiturnya`, `servernya`).
- Kamus SLANG diperluas menjadi sekitar 310 entri, dan koreksi typo ikut menyasar kata slang (`gimna` menjadi `gimana` lalu `bagaimana`).

### 2026-11-28: Versi awal notebook 01

PR [#5](https://github.com/zhafrandzaky/app-feedback-classifier/pull/5), commit [`e3cd3f6`](https://github.com/zhafrandzaky/app-feedback-classifier/commit/e3cd3f6)

Isi: dedup ulasan hampir kembar (24 baris), EDA (distribusi label, label per aplikasi, rating, panjang ulasan, ciri noise), lalu `clean_text` melalui case folding, regex cleaning, normalisasi slang, tokenisasi, stopword dengan negasi dipertahankan, dan stemming Sastrawi. Output `clean_dataset_part1.csv` beserta tabel dan grafik laporan. Save Version 1 di Kaggle menghasilkan 29.911 baris.

## Notebook 02: representasi teks

File: `notebooks/02_text_representation.ipynb`. Rincian ada di [docs/05-feature-extraction.md](docs/05-feature-extraction.md).

### 2026-11-28: Grafik term pembeda memakai skor chi-square

PR [#9](https://github.com/zhafrandzaky/app-feedback-classifier/pull/9), commit [`179f920`](https://github.com/zhafrandzaky/app-feedback-classifier/commit/179f920)

Mengapa: batang grafik menampilkan rata-rata TF-IDF, padahal urutan term mengikuti chi-square, sehingga panjang batang tidak sesuai peringkat.

Perubahan: grafik menampilkan skor chi-square, setiap batang diberi angka, dan label sumbu diperjelas.

### 2026-11-28: Versi awal notebook 02

PR [#8](https://github.com/zhafrandzaky/app-feedback-classifier/pull/8), commit [`5f5faf5`](https://github.com/zhafrandzaky/app-feedback-classifier/commit/5f5faf5)

Isi:

- Split stratified 80/20 (`random_state=42`) disimpan di `dataset_split.csv`, agar notebook 03 dan Part 2 memakai data uji yang sama. Vectorizer hanya di-fit pada data latih untuk mencegah kebocoran data.
- Tiga representasi: Bag of Words, TF-IDF kata (unigram dan bigram), dan TF-IDF char n-gram (`char_wb`, 3 sampai 5 huruf). Char n-gram dipilih sebagai lapisan kedua penanganan typo.
- Isi laporan: jumlah fitur, contoh matriks sparse, nilai IDF, uji ketahanan typo, tabel perbandingan, term teratas per label, proyeksi 2D, serta kelebihan dan kekurangan.
- Parameter vectorizer disimpan di `representation_config.json`.

## Repositori dan dokumentasi

### 2026-11-27: Aturan laporan setelah push atau merge

PR [#2](https://github.com/zhafrandzaky/app-feedback-classifier/pull/2), commit [`a53f185`](https://github.com/zhafrandzaky/app-feedback-classifier/commit/a53f185)

Setiap push atau merge wajib dilaporkan dengan tautan langsung (PR, commit, atau file) dan langkah lanjutan bernomor, agar anggota tim tahu apa yang perlu dicek berikutnya.

### 2026-11-27: Struktur awal proyek

Commit [`15a7799`](https://github.com/zhafrandzaky/app-feedback-classifier/commit/15a7799)

- Struktur folder untuk notebook Part 1 dan aplikasi Part 2.
- `README.md` dan `CLAUDE.md` berisi aturan commit, larangan emoji, dan aturan notebook.
- Dokumentasi `docs/01` sampai `docs/12`: gambaran proyek, dataset, pedoman pelabelan, pipeline, rencana Part 2, tim, kontribusi, dan deliverables.
- Skill di `.claude/skills/`: konvensi repo, notebook Kaggle, preprocessing, evaluasi klasifikasi, dan UI/UX.

### Dokumentasi pendamping setiap perubahan

Setiap PR di atas juga memperbarui dokumen terkait di `docs/`. Commit dokumentasinya: [`af166f3`](https://github.com/zhafrandzaky/app-feedback-classifier/commit/af166f3), [`89f0c48`](https://github.com/zhafrandzaky/app-feedback-classifier/commit/89f0c48), [`1f999f8`](https://github.com/zhafrandzaky/app-feedback-classifier/commit/1f999f8), [`28d435d`](https://github.com/zhafrandzaky/app-feedback-classifier/commit/28d435d), [`a351e81`](https://github.com/zhafrandzaky/app-feedback-classifier/commit/a351e81).
