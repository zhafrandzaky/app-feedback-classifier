# 03. Pedoman Pelabelan

Dokumen ini menjadi acuan tunggal arti setiap label, baik untuk aturan otomatis di notebook 00, pemeriksaan manual, maupun penjelasan saat presentasi.

## Prinsip umum

- Satu ulasan, satu label: topik utama yang paling ingin disampaikan pengguna kepada pengembang.
- Label menggambarkan aspek aplikasi, bukan sentimen. Ulasan positif tentang tampilan tetap Desain Antarmuka.
- Ulasan yang tidak membahas aplikasi (layanan pelanggan, promo, cashback, biaya admin, kurir, kebijakan perusahaan) tidak dilabeli dan dibuang.
- Ulasan yang dua topiknya sama kuat dianggap ambigu dan dibuang.

## Definisi label

### Permintaan Fitur

Pengguna mengusulkan sesuatu yang belum ada: fitur, menu, opsi, metode pembayaran, integrasi.

- Penanda: "tolong ditambahkan", "semoga ada fitur", "saran", "kenapa tidak ada opsi", "fitur ... dong".
- Contoh ilustrasi: "Saran saja, tolong ditambahkan fitur split bill biar gampang bayar bareng teman."
- Bukan label ini: "Fitur transfer error terus" (fiturnya ada tetapi rusak, maka Bug Aplikasi).
- Bukan label ini: permintaan non-fitur seperti menambah saldo, limit, nominal, cashback, atau gratis biaya admin; ketersediaan di kota tertentu; "saran saya jangan pakai aplikasi ini".

### Bug Aplikasi

Fungsi yang seharusnya berjalan ternyata tidak berjalan: error, crash, keluar sendiri, gagal proses, saldo terpotong tetapi transaksi gagal, tidak bisa dibuka setelah update.

- Penanda: "error", "bug", "force close", "keluar sendiri", "tidak bisa dibuka", "gagal transaksi", "setelah update".
- Contoh ilustrasi: "Setelah update kemarin aplikasinya keluar sendiri tiap buka menu riwayat."
- Bukan label ini: "Buka aplikasinya lama sekali" (berjalan tetapi lambat, maka Performa Aplikasi).
- Saldo atau transfer yang lama masuk dan transaksi tertunda (pending) diberi bobot ke label ini, bukan Performa Aplikasi.

### Desain Antarmuka

Tampilan dan pengalaman penggunaan: tata letak, warna, ukuran huruf, ikon, tombol, navigasi, kemudahan dipahami, mode gelap.

- Penanda: "tampilan", "desain", "UI", "tata letak", "tombol", "warna", "mode gelap", "membingungkan", "user friendly", "mudah digunakan", "susah dicari", "terlalu banyak iklan".
- Pujian kemudahan yang umum ("mudah digunakan", "praktis dipakai") tanpa menyebut tampilan, menu, atau navigasi terlalu umum dan tidak dilabeli. "Mudah digunakan, tampilannya simpel" tetap Desain Antarmuka.
- Contoh ilustrasi: "Tampilan baru membingungkan, menu riwayat susah dicari."
- Bukan label ini: "Tombol bayar tidak bisa ditekan" (fungsi rusak, maka Bug Aplikasi).

### Performa Aplikasi

Kecepatan dan efisiensi aplikasi saat berjalan: lambat, lemot, lag, hang, loading lama, boros baterai atau memori, ukuran aplikasi besar, server sibuk.

- Penanda: "lemot", "lambat", "lag", "hang", "loading lama", "berat", "boros baterai", "server down".
- Contoh ilustrasi: "Aplikasinya berat dan lemot, loading saldo saja bisa satu menit."
- Bukan label ini: "Loading terus lalu muncul terjadi kesalahan" (berakhir dengan error, cenderung Bug Aplikasi; diputuskan oleh skor).
- Bukan label ini: proses layanan yang lambat (penanganan laporan, refund, verifikasi, respon CS), karena itu layanan, bukan kinerja aplikasi.
- Negasi diperhitungkan: "tidak lemot" atau "bebas iklan, bug, ataupun lelet" tidak dihitung sebagai keluhan performa.

### Keamanan Aplikasi

Keamanan akun dan data pengguna: akun diretas atau dibobol, saldo hilang tanpa transaksi, penipuan, OTP, PIN, verifikasi wajah atau KTP, privasi data.

- Penanda: "keamanan", "diretas", "dibobol", "saldo hilang", "penipuan", "OTP", "PIN", "verifikasi", "data pribadi".
- Contoh ilustrasi: "Saldo saya hilang padahal tidak pernah transaksi, akun sepertinya dibobol."
- Bukan label ini: "OTP tidak masuk-masuk" (pengiriman gagal, aturan memberi bobot ke Bug Aplikasi).
- Bukan label ini: "kode security salah terus padahal sudah benar" (kode masuk OVO yang ditolak adalah fungsi yang gagal, bukan pembobolan).
- Bukan label ini: "sudah transfer, saldo terpotong tapi tidak masuk" (transaksi gagal, maka Bug Aplikasi).
- Termasuk label ini: transaksi atau login yang ditolak sistem keamanan ("aktivitas mencurigakan", "alasan keamanan", verifikasi tambahan yang terasa berlebihan), karena masukannya ditujukan pada mekanisme keamanan aplikasi.
- Bukan label ini: akun diblokir atau ditangguhkan, pemulihan akun karena nomor hilang, dan ganti nomor telepon (layanan akun, dibuang).

Contoh di atas adalah ilustrasi buatan untuk menjelaskan definisi, bukan kutipan dataset.

## Aturan otomatis di notebook 00

### Normalisasi khusus pelabelan

Sebelum pencocokan kata kunci, teks dinormalisasi sementara (termasuk penandaan negasi: kata keluhan setelah `tidak`, `jangan`, `minim` (boleh didahului `pernah` atau `ada`), atau dalam daftar setelah `bebas`, `tanpa`, `anti`, `no` diberi awalan `neg_`): huruf kecil, hapus URL, huruf berulang dipendekkan (`lemooot` menjadi `lemoot`), simbol dan emoji diganti spasi, awalan `di` yang terpisah disambung untuk kata kerja umum (`di tambahkan` menjadi `ditambahkan`), akhiran `-nya` dilepas dari kata minimal 6 huruf (`fiturnya` menjadi `fitur`), slang dipetakan ke kata baku melalui kamus `SLANG` (`gk` menjadi `tidak`, `apk` menjadi `aplikasi`). Hasil normalisasi hanya dipakai untuk pencocokan. Kolom `text` tetap teks asli.

### Kata kunci berbobot

Setiap label memiliki daftar pola regex dengan bobot:

| Bobot | Arti | Contoh |
|---|---|---|
| 3 | Sangat khas label | `lemot` untuk Performa, `diretas` untuk Keamanan, `fitur baru` untuk Permintaan Fitur |
| 2 | Cukup khas | `loading`, `pin` atau `otp`, `warna` atau `tombol` |
| 1 | Petunjuk lemah, hanya membantu jika ada petunjuk lain | `fitur`, `cepat`, `aman` |
| 4-5 | Penanda yang hampir pasti | `tambahkan fitur`, `dark mode`, `dibobol` |

### Penentuan label

1. Skor tiap label adalah jumlah bobot pola yang cocok.
2. Label pemenang adalah skor tertinggi.
3. Ulasan dibuang jika skor tertinggi kurang dari `MIN_SCORE = 3` (tidak cukup bukti).
4. Ulasan dibuang jika selisih skor tertinggi dan kedua kurang dari `MIN_MARGIN = 2` (ambigu).
5. Ulasan dibuang jika pemenangnya berubah saat pola yang cocok setelah kata pertentangan pertama (`tapi`, `tetapi`, `namun`, `sayang`, `sayangnya`, `cuma`, `cuman`, `hanya saja`, `kecuali`, `kekurangan`) dihitung dua kali. Pada ulasan "X bagus, tapi Y", inti masukan biasanya ada pada Y.
6. Label bantu `Lainnya` ikut bersaing skor tetapi tidak pernah masuk dataset. Polanya menandai topik di luar aplikasi: biaya admin, promo dan koin, paylater atau pinjaman, status dan upgrade akun, akun diblokir, layanan CS dan proses layanan yang lambat, permintaan saldo atau limit, ketersediaan per kota, paket data, ajakan ke pengguna lain ("saran saya jangan pakai"), komentar soal bintang, teks berbahasa Inggris, CS yang sulit dihubungi atau tidak membalas, pencairan Prakerja atau bansos, verifikasi identitas (KTP, selfie, verifikasi wajah) yang gagal, kata `biaya` (bobot 1), biaya yang dikenakan (`kena admin`, `dikenai biaya`), layanan atau respons yang lambat, permintaan kuota transaksi, gratis biaya, promo, bonus, poin, atau voucher, dan `jangan ada fitur ...` (keluhan, bukan permintaan). Ulasan yang dimenangkan `Lainnya` atau terlalu dekat skornya ikut dibuang.

## Koreksi manual berbantuan model (4 Des 2026)

Aturan kata kunci tidak menangkap konteks, sehingga label aturan diaudit ulang dengan bantuan model dan koreksinya dipasang di notebook 00 (bagian 6.5):

1. Seluruh dataset diprediksi dengan *cross-validation* 5 *fold* berbasis grup oleh tiga model: Linear SVM + TF-IDF kata, Logistic Regression + BoW, dan Linear SVM + TF-IDF *char n-gram*. Setiap ulasan diprediksi oleh model yang tidak melihat ulasan itu saat latih.
2. Ulasan yang labelnya ditolak minimal satu model dibaca satu per satu dan diputuskan: label benar, pindah ke label lain, atau dibuang. Langkah ini diulang sekali setelah koreksi pertama diterapkan.
3. Total 1.791 ulasan diperiksa dan 960 dikoreksi: 696 dibuang, 197 pindah ke Bug Aplikasi, 32 ke Performa Aplikasi, 20 ke Keamanan Aplikasi, 12 ke Permintaan Fitur, 3 ke Desain Antarmuka.
4. Koreksi disimpan sebagai kunci teks (12 karakter awal SHA-1 dari teks ulasan) di notebook 00, sehingga dapat dijalankan ulang tanpa mengedit CSV. Output `label_overrides_applied.csv` memuat teks, label aturan, dan label akhir setiap koreksi.

Pola salah label yang paling sering ditemukan:

| Pola | Contoh | Keputusan |
|---|---|---|
| Top up atau transfer belum masuk ditulis sebagai "saldo hilang" | "top up sudah berhasil tapi saldo hilang" menjadi Keamanan | Bug Aplikasi |
| Transfer atau top up yang lama masuk | "transfer ke bank prosesnya 2 hari, lelet" menjadi Performa | Bug Aplikasi (sesuai pedoman: transaksi tertunda) |
| Keluhan layanan CS, laporan yang lambat ditangani, akun diblokir, ganti nomor | "lapor ke CS tidak ada solusi" menjadi Performa atau Keamanan | Dibuang |
| Event, promo, koin, *paylater*, dana instan | "event Danapoly tidak adil, hadiah habis" menjadi Bug | Dibuang. Jika fokusnya fungsi aplikasi saat event, ikut aspeknya: error saat penukaran menjadi Bug Aplikasi, server sibuk saat event menjadi Performa Aplikasi |
| Pujian atau permintaan umum tanpa aspek yang jelas | "semoga ditambah fitur-fitur lain" menjadi Permintaan Fitur | Dibuang |
| Ulasan dua topik sama kuat | "UI jelek, tolong tambah pembayaran PDAM" | Dibuang |

## Putaran kedua: target salah label di bawah 3 persen (4-5 Des 2026)

Setelah putaran pertama, pemeriksaan sampel masih menemukan sekitar 10 persen salah label. Putaran kedua:

1. **Detektor risiko.** Model Logistic Regression dilatih pada ulasan yang sudah diperiksa manual (benar atau salah) dengan fitur TF-IDF yang digabung dengan label, lalu dipakai untuk mengurutkan ulasan yang belum diperiksa dari yang paling mungkin salah label.
2. **Baca manual menurut urutan risiko.** Sekitar 6.400 ulasan dibaca: Performa Aplikasi 2.450 teratas, Keamanan Aplikasi 1.140 teratas ditambah seluruh ulasan bintang 4 dan 5, Permintaan Fitur 900 teratas, Desain Antarmuka 400 teratas, Bug Aplikasi 400 teratas, ditambah sampel acak dari sisa antrean setiap label. Pembacaan dihentikan per label setelah tingkat kesalahan di antrean turun ke sekitar 5 sampai 10 persen.
3. **Koreksi tambahan 2.360**: 2.310 dari pembacaan ini (1.794 dibuang, 503 pindah ke Bug Aplikasi, 7 ke Performa Aplikasi, 6 ke Keamanan Aplikasi, dan sisanya ke label lain) ditambah 50 ketidakcocokan test set manual (40 `TIDAK_RELEVAN` dibuang, 10 pindah ke label manual). Total koreksi di notebook 00 menjadi 3.320.
4. **Dua aturan lanjutan** untuk ulasan berlabel Bug Aplikasi yang tidak menyebut masalah uang (saldo atau transfer tidak masuk, terpotong, tertahan, hilang): pesan server atau jaringan bermasalah (`server error`, `sistem sibuk`, `jaringan bermasalah`, `koneksi terputus`, `maintenance`) dipindah ke Performa Aplikasi, dan keluhan verifikasi identitas (`verifikasi wajah`, `foto KTP`, `upgrade premium`) dibuang. Uji lokal: 381 ulasan pindah ke Performa Aplikasi dan 117 dibuang.

Standar yang dipakai saat membaca, selain tabel pola di atas:

- Pesan server atau jaringan bermasalah padahal sinyal pengguna bagus termasuk Performa Aplikasi, sesuai definisi Performa (server sibuk atau *down*).
- Error saat event termasuk Bug Aplikasi; server sibuk saat event termasuk Performa Aplikasi; keluhan event saja (hadiah, kecurangan) dibuang.
- "Tolong tingkatkan keamanan" tetap Keamanan Aplikasi; pujian "aplikasinya aman" tanpa keluhan atau permintaan dibuang.
- Pujian tampilan tetap Desain Antarmuka; pujian umum yang hanya menyebut tampilan sebagai salah satu dari banyak hal dibuang.

**Hasil (uji lokal, menunggu Save Version).** Dataset menjadi 28.445 berlabel setelah notebook 00 dan 28.421 setelah notebook 01 (Bug 19.907, Performa 4.244, Keamanan 2.494, Permintaan Fitur 1.181, Desain 595). Kualitas label diukur ulang dengan **audit acak buta** 400 ulasan baru (notebook 02, bagian 4.1): ulasan dipilih acak dari dataset hasil, lalu diberi label tanpa melihat label dataset. Ketepatan per label: Bug Aplikasi 158/176 (89,8 persen), Performa Aplikasi 86/92 (93,5), Keamanan Aplikasi 48/50 (96,0), Desain Antarmuka 38/40 (95,0), Permintaan Fitur 37/40 (92,5). Dibobot dengan ukuran label, perkiraan salah label **8,9 persen** (sebelumnya sekitar 10 persen dengan standar yang sama).

**Target 3 persen belum tercapai.** Sisa kesalahan hampir seluruhnya ada di Bug Aplikasi, yang memuat 70 persen data, dan tersebar merata: ulasan dua topik (error dan layanan CS, lambat dan saldo tidak masuk), keluhan event, dan kasus batas Bug dengan Performa. Pola ini tidak dapat diperbaiki dengan satu aturan tanpa ikut mengubah ulasan yang sudah benar, dan detektor risiko tidak lagi memisahkan salah label dengan baik pada sisa antrean. Menurunkannya lebih jauh membutuhkan pembacaan sebagian besar dari sekitar 19.000 ulasan Bug Aplikasi. Karena itu penilaian model juga memakai test set berlabel manual di bawah ini.

## Putaran ketiga: baca ulang seluruh Bug Aplikasi (5 Des 2026)

Karena sisa kesalahan putaran kedua terkumpul di Bug Aplikasi, seluruh 18.653 ulasan Bug Aplikasi yang tersisa dibaca satu per satu (bukan hanya yang berisiko). Hasilnya 2.687 koreksi tambahan: 1.390 pindah ke Performa Aplikasi, 1.160 dibuang, 115 pindah ke Keamanan Aplikasi, 19 ke Permintaan Fitur, dan 3 ke Desain Antarmuka. Total koreksi di notebook 00 menjadi 6.007 (3.690 dibuang, 2.317 pindah label).

Standar yang dipertegas pada putaran ini:

- Performa Aplikasi: aplikasi memberi pesan jaringan, koneksi, atau server bermasalah ("gagal memuat konten", "sedang banyak transaksi", "sistem sibuk", "500 terjadi kesalahan", maintenance) tanpa uang yang hilang; lambat, *lag*, *freeze*, layar tidak bisa ditekan atau digulir, *loading* lama, berhenti di logo, layar putih atau hitam; aplikasi jalan dengan wifi tetapi tidak dengan data seluler.
- Tetap Bug Aplikasi: saldo, top up, atau transfer tidak masuk atau lama masuk; aplikasi keluar sendiri (*force close*), *logout* sendiri, gagal login dengan kode atau PIN yang benar; error saat event.
- Dibuang: ganti nomor, nomor hilang atau tidak aktif, ganti perangkat, akun diblokir atau dibekukan; verifikasi wajah atau KTP dan upgrade premium; *paylater*, cicilan, dan pinjaman; biaya dan harga; promo, voucher, *cashback*, koin, poin, hadiah, skin, gim di dalam aplikasi, dan event; keluhan yang sudah selesai, pujian, keluhan CS saja, kesalahan pengguna, kabar dari orang lain, dua topik berbeda; penarikan dari aplikasi pihak ketiga dan top up gim.
- Keamanan Aplikasi: peringatan "aktivitas tidak wajar" atau "mencurigakan", deteksi perangkat dimodifikasi atau *root*, potongan saldo tanpa transaksi, notifikasi atau OTP yang tidak diminta, akun dikunci sementara (misalnya "tunggu 60 menit").

**Hasil (uji lokal, menunggu Save Version).** Dataset menjadi 27.285 berlabel setelah notebook 00 dan 27.261 setelah notebook 01 (Bug 17.220, Performa 5.634, Keamanan 2.609, Permintaan Fitur 1.200, Desain 598). Audit acak buta ketiga (notebook 02, bagian 4.1, `LABEL_AUDIT_3_RAW`): 400 ulasan acak sederhana di luar audit 1 dan 2, dilabeli tanpa melihat label dataset. Label dataset cocok pada 372 dari 400 ulasan: Bug Aplikasi 238/251 (94,8 persen), Performa Aplikasi 65/73 (89,0), Keamanan Aplikasi 41/44 (93,2), Desain Antarmuka 11/14 (78,6), Permintaan Fitur 17/18 (94,4). Perkiraan salah label berbobot **6,9 persen** (putaran kedua 8,9 persen).

**Target 3 persen belum tercapai.** Dari 28 ketidakcocokan, 13 adalah kasus batas Bug Aplikasi dengan Performa Aplikasi (misalnya "error padahal jaringan bagus" atau "lama *loading* lalu *logout* sendiri") yang dapat dibaca ke dua arah, dan 15 sisanya ulasan yang seharusnya dibuang atau pindah label. Dengan audit 400 ulasan, ketidakpastian perkiraan sekitar plus minus 2,5 poin persen.

## Test set berlabel manual

Untuk penilaian yang tidak bergantung pada aturan, 300 ulasan diberi label manual tanpa melihat label aturan (notebook 02 bagian 4.1):

- Diambil acak 60 ulasan per label aturan (`random_state=20261204`) dari dataset setelah koreksi manual.
- Label manual: salah satu dari lima label, atau `TIDAK_RELEVAN` jika tidak membahas satu pun aspek atau membahas dua aspek sama kuat.
- Grup `clean_text` yang memuat ulasan ini selalu ditempatkan di data uji, sehingga tidak pernah dipakai untuk latih atau validasi.
- Hasil pada versi sebelum putaran kedua: label aturan sama dengan label manual pada 250 dari 300 ulasan. Ketepatan per label aturan: Bug Aplikasi 58/60, Desain Antarmuka 52/60, Keamanan Aplikasi 50/60, Permintaan Fitur 46/60, Performa Aplikasi 44/60. Dibobot dengan jumlah ulasan setiap label di dataset, perkiraan ketepatan label seluruh dataset sekitar 90 persen (sekitar 10 persen salah label). Dari 50 ketidakcocokan, 40 adalah ulasan yang menurut pemeriksa manual seharusnya dibuang (pujian atau permintaan umum, dua topik, layanan akun), dan 10 adalah label yang salah.
- Ke-50 ketidakcocokan sudah dimasukkan sebagai koreksi di notebook 00 pada putaran kedua, sehingga dataset sekarang memuat 260 ulasan test set manual (40 `TIDAK_RELEVAN` dibuang) dengan label yang sama dengan label manualnya. Test set ini dipakai untuk menilai model, bukan lagi untuk mengukur kualitas label.
- Angka ini memakai standar pemeriksaan yang lebih ketat daripada cek sampel sebelumnya (ulasan dua topik dan permintaan umum dihitung salah), sehingga tidak dapat dibandingkan langsung dengan perkiraan 7 persen dari audit 30 Nov 2026.

## Pemeriksaan manual

Bagian 8 notebook 00 menampilkan 10 ulasan acak per label. Prosedur:

1. Setiap anggota memeriksa minimal satu label dan mencatat jumlah label yang benar dari sampel.
2. Pola salah label yang berulang diperbaiki di kamus `KEYWORDS` (tambah pola, kurangi pola, atau ubah bobot), lalu bagian 6 dijalankan ulang.
3. Ganti `random_state` untuk melihat sampel lain.
4. Catat perkiraan ketepatan label per kelas di laporan sebagai bagian dari keterbatasan.

## Riwayat perubahan aturan

| Tanggal | Perubahan | Alasan |
|---|---|---|
| 27 Nov 2026 | Versi awal kamus `KEYWORDS`, `MIN_SCORE = 3`, `MIN_MARGIN = 2` | Uji awal pada sekitar 3.000 ulasan nyata |
| 27 Nov 2026 | Revisi 1: pola Permintaan Fitur lebih ketat (permintaan harus menyebut fitur, menu, opsi, atau kata kerja "ditambahkan"; "semoga bisa" saja tidak cukup), pola Desain Antarmuka diperluas (kemudahan pemakaian, iklan yang mengganggu, ukuran tulisan, tema), label bantu `Lainnya`, normalisasi awalan `di` dan akhiran `-nya`, `MIN_WORDS` 5 menjadi 3 | Save Version 1 di Kaggle: Desain 347 dan Permintaan Fitur 462 dari 15.410, serta banyak salah label pada Permintaan Fitur. Simulasi pada data yang sama: Desain 929, Permintaan Fitur 694 dari 17.012 |
| 27 Nov 2026 | Tambah sumber ulasan `Sort.MOST_RELEVANT` (8.000 per bintang per aplikasi), digabung dengan ulasan terbaru | Permintaan Fitur dan Desain Antarmuka jarang di ulasan terbaru. Simulasi: Desain 3.014 dan Permintaan Fitur 2.393 dari 33.952 |
| 27 Nov 2026 | Revisi 2: negasi ditandai `neg_`, pujian kemudahan umum menjadi bobot 1, kata `tampilan` saja bobot 2, bobot `saran` turun ke 1, pola `Lainnya` baru (saldo/limit/biaya admin, kota, blokir, proses layanan lambat, ajakan jangan pakai, komentar bintang), saldo lama masuk dan pending ke Bug, buang spam template | Save Version 2: cek 50 sampel per label menemukan banyak salah label. Perkiraan ketepatan dari cek sampel naik: Permintaan Fitur sekitar 34/50 menjadi 43/50, Desain sekitar 15/50 menjadi 41/50 |
| 28 Nov 2026 | Revisi 3: negasi diperluas (`tidak pernah ada gangguan`, `no lemot`), bobot `skin` turun ke 1 dan `tema` ke 2, `tampilan awal`/`tampilan putih` tidak dihitung sebagai Desain, `bukan saya yang` hanya dihitung jika diikuti kata transaksi, `fitur baru` bobot 1, pola Bug `tiba tiba keluar` dan langkah perbaikan pengguna (`uninstall`, `install ulang`, `clear cache`, bobot 1), pola `Lainnya` baru (CS sulit dihubungi, Prakerja dan bansos, verifikasi identitas gagal, biaya) | Audit sampel output versi 3 (12 sampai 20 ulasan per label) menemukan sekitar 15 persen salah label pada empat label selain Bug. Setelah revisi 3, cek 20 ulasan acak per label menemukan sekitar 8 salah label dari 100 (Bug 0, Desain 3 sampai 4, Performa 2, Permintaan Fitur 2, Keamanan 1). Simulasi lokal: 30.208 berlabel (Bug 18.673, Performa 5.503, Keamanan 3.541, Permintaan Fitur 1.721, Desain 770) |
| 30 Nov 2026 | Revisi 4: `security` dalam `kode security`/`security code` tidak dihitung sebagai Keamanan, pola Bug untuk saldo hilang setelah transfer atau top up dan status berhasil tetapi dana tidak masuk, `tambah`/`ditambah` dan kata kerja deskriptif (`menyediakan`, `disediakan`) hanya dihitung dalam bentuk permintaan, pola Bug untuk aplikasi yang kembali sendiri ke menu utama dan skin yang hilang, bobot `modern` turun ke 1, pola `Lainnya` baru (biaya dikenakan, layanan lambat, gratis biaya dan kuota transaksi, promo atau bonus, verifikasi wajah gagal, `jangan ada fitur`), aturan kata pertentangan | Audit output Kaggle versi 4 (30 sampai 40 ulasan per label, tiga sampel acak) masih menemukan salah label sistematis pada empat label minoritas. Dari 533 ulasan label minoritas yang dibuang revisi ini, cek 30 sampel acak: 22 memang salah label, 3 sebenarnya benar, 5 ambigu. Cek akhir 30 ulasan acak per label setelah revisi: Bug 1/30, Performa 4/30, Keamanan 4/30, Permintaan Fitur 6/30, Desain 4/30. Full run lokal: 31.082 berlabel (Bug 20.065, Performa 5.407, Keamanan 3.252, Permintaan Fitur 1.621, Desain 737) |

| 4 Des 2026 | Koreksi manual berbantuan model: 1.791 ulasan yang labelnya ditolak model *cross-validation* diperiksa, 960 dikoreksi lewat daftar kunci teks di notebook 00 (bagian 6.5). Pedoman Keamanan Aplikasi diperjelas (penolakan oleh sistem keamanan termasuk Keamanan; akun diblokir dan ganti nomor dibuang). Test set berlabel manual 300 ulasan di notebook 02 | Sisa salah label sekitar 7 persen pada audit sebelumnya tidak dapat diperbaiki lagi dengan aturan kata kunci tanpa merusak ulasan yang sudah benar. Uji lokal: 30.386 berlabel (Bug 19.954, Performa 5.158, Keamanan 3.096, Permintaan Fitur 1.517, Desain 661) setelah notebook 00, 30.362 setelah notebook 01; perkiraan ketepatan label dari test set manual sekitar 90 persen |
| 5 Des 2026 | Putaran kedua koreksi manual: detektor risiko, sekitar 6.400 ulasan dibaca, 2.360 koreksi tambahan (total 3.320), dua aturan lanjutan Bug (server atau jaringan bermasalah ke Performa, verifikasi identitas dibuang), standar event dan pujian diperjelas | Target salah label di bawah 3 persen. Uji lokal: 28.421 ulasan setelah notebook 01; audit acak buta 400 ulasan memperkirakan salah label 8,9 persen (sebelumnya sekitar 10 persen); target belum tercapai karena sisa kesalahan tersebar di Bug Aplikasi |
| 5 Des 2026 | Putaran ketiga: seluruh 18.653 ulasan Bug Aplikasi yang tersisa dibaca manual, 2.687 koreksi tambahan (total 6.007), standar Performa, Bug, dibuang, dan Keamanan dipertegas | Target salah label di bawah 3 persen. Uji lokal: 27.261 ulasan setelah notebook 01; audit acak buta ketiga 400 ulasan memperkirakan salah label 6,9 persen; target belum tercapai, hampir setengah sisa ketidakcocokan adalah kasus batas Bug dengan Performa |

Tambahkan baris baru setiap kali kamus atau ambang diubah.
