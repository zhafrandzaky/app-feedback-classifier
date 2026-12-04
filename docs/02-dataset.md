# 02. Dataset

## Sumber

Ulasan publik Google Play Store, bahasa `id`, negara `id`.

| Aplikasi | Package id | Halaman |
|---|---|---|
| DANA | `id.dana` | https://play.google.com/store/apps/details?id=id.dana |
| GoPay | `com.gojek.gopay` | https://play.google.com/store/apps/details?id=com.gojek.gopay |
| OVO | `ovo.id` | https://play.google.com/store/apps/details?id=ovo.id |
| ShopeePay | `com.shopeepay.id` | https://play.google.com/store/apps/details?id=com.shopeepay.id |

Package id diverifikasi ulang di notebook 00 melalui `resolve_app_id`. Jika package id tidak ditemukan, notebook mencari aplikasi dengan `search()` dan memakai hasil yang judulnya cocok. Package id final dicatat di `link_dataset.txt`.

## Metode pengambilan

Notebook: `notebooks/00_scraping_dataset.ipynb`.

- Library: [`google-play-scraper`](https://pypi.org/project/google-play-scraper/) (tidak resmi).
- Ulasan diambil per bintang 1 sampai 5 dengan `filter_score_with` dari dua urutan, `Sort.NEWEST` (ulasan terbaru) dan `Sort.MOST_RELEVANT` (ulasan paling relevan menurut Google Play), masing-masing target `REVIEWS_PER_STAR = 8000` per aplikasi per bintang. Pengambilan per bintang menjaga keragaman topik: bintang rendah kaya keluhan bug, performa, dan keamanan, sedangkan bintang tinggi lebih sering memuat pujian tampilan dan usulan fitur. Urutan relevan ditambahkan setelah versi 1 karena ulasannya lebih panjang dan lebih sering berisi usulan fitur dan penilaian tampilan. Ulasan yang muncul di kedua urutan hanya diambil sekali (berdasarkan `review_id`).
- Google Play mengembalikan sekitar 200 ulasan per permintaan, sehingga notebook mengulang dengan `continuation_token` sampai target tercapai atau ulasan habis.
- Jeda `time.sleep(0.3)` antar permintaan agar tidak membebani server.
- Tanpa flag manual. `scraped_reviews_all.csv` (terbaru) dan `scraped_reviews_relevant.csv` (relevan) dicek terpisah di Input Kaggle. File yang sudah ada dibaca, file yang belum ada di-scraping (butuh Internet di Kaggle).
- Mode run otomatis dari `KAGGLE_KERNEL_RUN_TYPE`: Run All di editor (`Interactive`) adalah smoke test dengan 200 ulasan per bintang per aplikasi, Save Version (`Batch`) adalah full run dengan 8.000 ulasan per bintang per aplikasi. Dataset resmi selalu berasal dari Save Version.

## Filter awal

1. Buang ulasan kosong.
2. Rapikan spasi dan baris baru (isi teks tidak diubah).
3. Buang ulasan kurang dari 3 kata (`MIN_WORDS = 3`) karena terlalu pendek untuk menunjukkan topik.
4. Buang duplikat berdasarkan teks huruf kecil.
5. Buang spam template: ulasan yang memuat rangkaian 8 kata yang sama persis dengan minimal 10 ulasan lain (copy-paste promosi referral dengan sedikit variasi).

## Pelabelan

Pelabelan otomatis berbasis kata kunci berbobot, lalu dikoreksi manual dengan bantuan model (6.007 koreksi dalam tiga putaran, 4-5 Des 2026, termasuk pembacaan ulang seluruh ulasan Bug Aplikasi, ditambah dua aturan lanjutan untuk label Bug). Ulasan yang tidak relevan atau ambigu dibuang. 300 ulasan diberi label manual sebagai test set independen; 260 yang relevan tetap dipakai. Detail di [03-labeling-guidelines.md](03-labeling-guidelines.md).

## Kebijakan ukuran dan keseimbangan

- Semua ulasan yang lolos pelabelan dipakai. Tidak ada batas maksimal dan tidak ada downsampling paksa, supaya data tidak terbuang.
- `MAX_PER_LABEL = None` tersedia sebagai opsi jika suatu saat diperlukan pembatasan.
- Ketidakseimbangan kelas ditangani di tahap pemodelan (notebook 03) dengan `class_weight='balanced'` dan evaluasi per kelas (precision, recall, F1, macro average).

### Hasil pelabelan

| Label | Versi 1 Kaggle (aturan awal, terbaru saja) | Versi 2 Kaggle (revisi 1, terbaru + relevan) | Revisi 2, data versi 2 (simulasi lokal) |
|---|---:|---:|---:|
| Bug Aplikasi | 8.880 | 18.238 | 18.142 |
| Performa Aplikasi | 3.272 | 6.612 | 5.626 |
| Keamanan Aplikasi | 2.449 | 3.697 | 3.575 |
| Permintaan Fitur | 462 | 2.393 | 1.761 |
| Desain Antarmuka | 347 | 3.014 | 831 |
| Total | 15.410 | 33.954 | 29.935 |

- Versi 1 dan versi 2 adalah Save Version notebook `00-scraping-dataset-app-feedback`. Versi 2 berisi 245.361 ulasan mentah unik (151.850 terbaru dan 151.850 relevan, sebagian tumpang tindih).
- Kolom kanan adalah aturan revisi 2 pada `scraped_reviews_all.csv` dan `scraped_reviews_relevant.csv` versi 2, dijalankan di luar Kaggle (194.759 ulasan setelah filter awal termasuk buang spam template). Angka resmi menunggu Save Version berikutnya.
- Revisi 2 sengaja mengurangi jumlah demi kebersihan label: pujian umum "mudah digunakan" tidak lagi masuk Desain Antarmuka, saran non-fitur (saldo, limit, biaya admin) dan ajakan "jangan pakai" tidak lagi masuk Permintaan Fitur, dan sekitar 350 ulasan spam template dibuang.
- Revisi 3 (28 Nov 2026) memperbaiki pola salah label yang ditemukan pada data versi 3 (lihat [03-labeling-guidelines.md](03-labeling-guidelines.md)). Simulasi lokal pada data scraping yang sama: 30.208 berlabel (Bug 18.673, Performa 5.503, Keamanan 3.541, Permintaan Fitur 1.721, Desain 770). Angka resmi menunggu Save Version notebook 00 berikutnya.
- Save Version 4 notebook 00 ("v4 label context", 30 Nov 2026) dengan aturan revisi 3 menghasilkan 30.208 berlabel, identik dengan simulasi lokal. Versi ini menjadi versi kedua dataset Kaggle `app-feedback-ewallet-reviews`.
- Revisi 4 (audit 30 Nov 2026) memperbaiki pola salah label yang masih ditemukan pada output versi 4 (lihat [03-labeling-guidelines.md](03-labeling-guidelines.md)). Full run lokal mode Batch pada data scraping yang sama: 31.082 berlabel (Bug 20.065, Performa 5.407, Keamanan 3.252, Permintaan Fitur 1.621, Desain 737). Bug bertambah karena transfer dan top up gagal yang sebelumnya terbaca sebagai pembobolan atau dibuang sekarang dikenali. Angka resmi menunggu Save Version 5 notebook 00.
- Koreksi manual berbantuan model (4 Des 2026, notebook 00 bagian 6.5): 960 ulasan dikoreksi (696 dibuang, 264 pindah label). Full run lokal: 30.386 berlabel (Bug 19.954, Performa 5.158, Keamanan 3.096, Permintaan Fitur 1.517, Desain 661). Angka resmi menunggu Save Version 6 notebook 00.
- Putaran kedua (5 Des 2026): total 3.320 koreksi (2.530 dibuang, 790 pindah label) dan dua aturan lanjutan (Bug karena server atau jaringan ke Performa 381 ulasan, Bug karena verifikasi identitas dibuang 117 ulasan). Full run lokal: notebook 00 28.445 berlabel, notebook 01 28.421 (Bug 19.907, Performa 4.244, Keamanan 2.494, Permintaan Fitur 1.181, Desain 595). Audit acak buta 400 ulasan memperkirakan salah label berbobot sekitar 8,9 persen.
- Putaran ketiga (5 Des 2026): seluruh 18.653 ulasan Bug Aplikasi yang tersisa dibaca manual, total koreksi 6.007 (3.690 dibuang, 2.317 pindah label). Full run lokal: notebook 00 27.285 berlabel, notebook 01 27.261 (Bug 17.220, Performa 5.634, Keamanan 2.609, Permintaan Fitur 1.200, Desain 598). Audit acak buta ketiga 400 ulasan memperkirakan salah label berbobot 6,9 persen. Angka resmi menunggu Save Version notebook 00 dan 01.
- Ketidakseimbangan (Bug sekitar 29 kali Desain) ditangani di notebook 03 dengan `class_weight='balanced'` dan metrik macro.

## Berkas dan skema

| Berkas | Dihasilkan oleh | Kolom | Keterangan |
|---|---|---|---|
| `scraped_reviews_all.csv` | Notebook 00 | `review_id, app, app_id, rating, date, text, thumbs_up` | Ulasan mentah urutan terbaru sebelum filter. Ikut di Output setiap versi, sehingga versi berikutnya dapat memakainya tanpa scraping ulang. |
| `scraped_reviews_relevant.csv` | Notebook 00 | sama dengan di atas | Ulasan mentah urutan paling relevan, diperlakukan sama. |
| `raw_dataset.csv` | Notebook 00 | `text, label, app, rating, date, source` | Dataset berlabel, teks masih asli. |
| `label_overrides_applied.csv` | Notebook 00 | `text_key, text, app, rating, label_aturan, label_akhir` | Daftar koreksi manual yang diterapkan; `label_akhir` bernilai `DIBUANG` untuk ulasan yang dikeluarkan. |
| `clean_dataset_part1.csv` | Notebook 01 | `text, clean_text, label, app, rating, source` | Hasil preprocessing. Ulasan hampir kembar dan ulasan dengan `clean_text` kosong dibuang. |
| `dataset_split.csv` | Notebook 02 | kolom `clean_dataset_part1.csv` + `row_id, text_key, label_manual, split` | Split latih (`train`), validasi (`val`), dan uji (`test`). |
| `manual_test_set.csv` | Notebook 02 | `row_id, text_key, text, clean_text, label, label_manual, app, rating` | 260 ulasan test set berlabel manual (semuanya di data uji; 40 dari 300 dibuang karena tidak relevan). |
| `link_dataset.txt` | Notebook 00 | Teks | Daftar URL sumber data. |

Kolom wajib tugas adalah `text` dan `label`. Kolom lain dipakai untuk EDA.

## Penyimpanan

- CSV tidak di-commit ke repositori (lihat `.gitignore`). Tempat resminya adalah Kaggle Dataset dan folder pengumpulan.
- Tautan Kaggle Dataset dicatat di [`data/README.md`](../data/README.md) setelah dibuat.

## Etika dan privasi

- Hanya teks ulasan, rating, tanggal, nama aplikasi, dan jumlah suka yang disimpan. Nama pengguna dan foto profil tidak diambil.
- Data dipakai untuk keperluan akademik, bukan komersial.
- Ulasan dapat memuat nomor telepon atau data pribadi yang ditulis pengguna sendiri. Regex cleaning di notebook 01 menghapus angka panjang sehingga informasi tersebut tidak ikut ke `clean_text`.

## Keterbatasan

- Label dihasilkan dari aturan kata kunci, sehingga model cenderung mempelajari kata kunci yang sama. Pemeriksaan manual sampel per label wajib dilakukan dan hasilnya dilaporkan.
- Ulasan yang membahas lebih dari satu topik dibuang jika skornya berimbang, sehingga dataset lebih bersih tetapi kurang mewakili ulasan campuran.
- Library scraping tidak resmi dan dapat berubah perilakunya jika Google Play memperbarui situsnya.
