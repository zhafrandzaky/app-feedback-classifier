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

Tambahkan baris baru setiap kali kamus atau ambang diubah.
