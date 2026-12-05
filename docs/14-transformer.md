# 14. Transformer: Fine-tuning IndoBERT

Notebook: [`notebooks/07_indobert.ipynb`](../notebooks/07_indobert.ipynb), Kaggle `07-indobert-app-feedback`.

Status: selesai. Angka resmi dari Save Version v2 (Kaggle, 5 Des 2026, scriptVersionId 378451720, GPU T4, 40 menit 35 detik).

## Tujuan

Memenuhi ketentuan Part 2 untuk model Transformer: *fine-tuning* model *pretrained* berbahasa Indonesia, lengkap dengan kurva *loss* dan *accuracy*, *confusion matrix*, dan *classification report*, lalu membandingkannya dengan baseline Part 1 (notebook 05) dan BiLSTM (notebook 06). Model terbaik disimpan dalam format Hugging Face untuk diunggah ke Hugging Face Hub dan dipakai *backend* aplikasi.

## Model

| Kandidat | Checkpoint | Peran | Alasan |
|---|---|---|---|
| IndoBERT base p1 | `indobenchmark/indobert-base-p1` | Model utama | IndoBERT yang paling banyak dipakai untuk klasifikasi teks Indonesia (IndoNLU); korpus Indo4B mencakup bahasa baku dan tidak baku |
| IndoBERTweet base | `indolem/indobertweet-base-uncased` | Pembanding | Dilatih awal pada tweet Indonesia; gaya bahasanya mirip ulasan Play Store |

Keduanya BERT-base (12 lapisan, 768 dimensi, sekitar 124 juta parameter). IndoBERT large, mBERT, dan XLM-RoBERTa tidak dipakai: model large terlalu berat untuk *backend* CPU, sedangkan model multibahasa membagi kosakatanya ke banyak bahasa. Model yang disimpan adalah kandidat dengan F1 macro validasi tertinggi.

## Data dan masukan

- Split latih, validasi, dan uji dibaca dari kolom `split` di `dataset_split.csv` (dataset `app-feedback-ewallet-split` versi 2). Tidak ada split ulang.
- Data validasi dipakai untuk *early stopping* dan memilih kandidat. Data uji dan test set manual (260 ulasan) hanya dipakai untuk penilaian akhir.
- Masukan model adalah kolom `text` (ulasan asli) yang dibersihkan ringan dengan `clean_light`, bukan `clean_text`. *Stemming* dan penghapusan *stopword* membuang imbuhan dan kata fungsi yang dipakai Transformer untuk memahami konteks.

| Langkah `clean_light` | Pola |
|---|---|
| Normalisasi Unicode | NFKC |
| Hapus URL | `https?://\S+\|www\.\S+` |
| Hapus tag HTML | `<[^>]+>` |
| Hapus emoji | rentang Unicode emoji dan simbol |
| Huruf kecil | `str.lower()` (kedua model *uncased*) |
| Huruf berulang | `([a-z])\1{2,}` menjadi dua huruf |
| Spasi | `\s+` menjadi satu spasi |

Aplikasi wajib menjalankan `clean_light` yang sama. Polanya juga disimpan di `model/model_config.json`.

## Tokenisasi

WordPiece bawaan masing-masing model, `MAX_LEN = 128` token (pemotongan di belakang), *dynamic padding* per *batch*. Notebook bagian 5 menampilkan contoh tokenisasi kedua kandidat, sebaran panjang token, persentase ulasan yang tidak terpotong, dan persentase token `[UNK]`.

## Latihan

| Pengaturan | Nilai |
|---|---|
| Arsitektur | `AutoModelForSequenceClassification` (encoder BERT + *pooler* `[CLS]` + dropout + linear 5 label), seluruh bobot di-*fine-tune* |
| Loss | *Cross-entropy* berbobot, `class_weight` *balanced* dari data latih |
| Optimizer | AdamW, *learning rate* 2e-5, *weight decay* 0,01 (kecuali *bias* dan LayerNorm), *gradient clipping* 1,0 |
| *Scheduler* | Linear dengan *warmup* 10 persen langkah |
| *Batch size* | 32 (evaluasi 128) |
| *Epoch* | Maksimal 5 (smoke test 2), *early stopping* *patience* 2 pada F1 macro validasi, bobot terbaik dikembalikan |
| Presisi | *Mixed precision* fp16 di GPU (`torch.autocast` + `GradScaler`) |
| *Seed* | 42 untuk kedua kandidat; kandidat terbaik diulang dengan *seed* 43 dan 44 untuk uji stabilitas |

*Loop* latihan ditulis dengan PyTorch, tanpa `Trainer`, agar sama gayanya dengan notebook 06 dan setiap langkah dapat dijelaskan.

## Evaluasi

- Kurva *loss*, *accuracy* (latih dan validasi), dan F1 macro validasi per *epoch* untuk kedua kandidat.
- *Classification report* dan *confusion matrix* (jumlah dan dinormalisasi) pada data uji, ditambah *confusion matrix* test set manual.
- Tabel perbandingan seluruh model (Part 1, empat varian notebook 06, dua kandidat notebook 07) dan F1 per label tiga model terbaik.
- Pemeriksaan *overfitting* dengan ambang notebook 05 (selisih F1 latih dan validasi 0,03 dan 0,08), ringkasan kurva *loss* validasi, dan stabilitas antar-*seed*.
- Analisis kesalahan dan analisis probabilitas untuk aplikasi (label kedua dengan ambang 0,30, akurasi top-2, *accuracy* per rentang keyakinan).
- Visualisasi *attention* `[CLS]` lapisan terakhir untuk satu contoh per label, dengan catatan bahwa *attention* bukan penjelasan sebab-akibat.
- Ukuran model dan kecepatan prediksi satu ulasan di CPU 2 *thread* (mendekati Hugging Face Spaces versi gratis).

## Output untuk aplikasi

Folder `model/` di Output Save Version, format standar Hugging Face:

| File | Isi |
|---|---|
| `model.safetensors`, `config.json` | Bobot dan konfigurasi, termasuk `id2label` |
| `tokenizer.json`, `tokenizer_config.json`, `vocab.txt`, `special_tokens_map.json` | *Tokenizer* |
| `model_config.json` | Model dasar, `MAX_LEN`, aturan `clean_light`, ambang label kedua, skor, versi library |

Cara memuat: `AutoTokenizer.from_pretrained(path)` dan `AutoModelForSequenceClassification.from_pretrained(path)`. Notebook bagian 17 menguji langkah ini dan memberi contoh fungsi `predict_texts`. Folder ini (IndoBERTweet, 443 MB) sudah diunggah ke Hugging Face Hub sebagai model publik [`ziona-zyy/indobertweet-app-feedback-ewallet`](https://huggingface.co/ziona-zyy/indobertweet-app-feedback-ewallet) (5 Des 2026), lengkap dengan *model card*, untuk *backend* Flask di Hugging Face Spaces. Uji muat ulang dari Hub tanpa token: 400 ulasan uji acak memberi prediksi yang sama 100 persen dengan output Kaggle (selisih probabilitas maksimal 0,004).

## Hasil

Sumber: Save Version v2 notebook `07-indobert-app-feedback` (scriptVersionId 378451720), input split versi 2, output notebook 05 v2 dan notebook 06 v1. PyTorch 2.11, `transformers` 5.20.2.

| Model | F1 latih | F1 validasi | F1 uji | Accuracy uji | F1 manual | Diagnosis |
|---|---|---|---|---|---|---|
| **IndoBERTweet base (terbaik)** | 0,9952 | 0,9489 | 0,9378 | 0,9448 | 0,9360 | sedikit overfit (0,0463) |
| IndoBERT base p1 | 0,9987 | 0,9468 | 0,9411 | 0,9466 | 0,9403 | sedikit overfit (0,0519) |
| Notebook 06: BiLSTM + FastText | 0,9783 | 0,9332 | 0,9225 | 0,9282 | 0,9125 | sedikit overfit (0,0451) |
| Part 1: Linear SVM + TF-IDF kata | 0,9962 | 0,9396 | 0,9317 | 0,9356 | 0,9059 | sedikit overfit (0,0567) |

- Kedua kandidat setara: selisih validasi (0,0021), uji (0,0033), dan manual (0,0043) lebih kecil dari dua kali simpangan baku antar-seed. IndoBERTweet disimpan karena F1 validasinya tertinggi (aturan pemilihan).
- Selisih IndoBERTweet (F1 macro): terhadap Part 1 validasi +0,0093, uji +0,0061, manual +0,0301; terhadap notebook 06 validasi +0,0157, uji +0,0153, manual +0,0235.
- F1 per label data uji: Permintaan Fitur 0,9529, Bug Aplikasi 0,9584, Desain Antarmuka 0,9236, Performa Aplikasi 0,9007, Keamanan Aplikasi 0,9533.
- Epoch terbaik 4 dari 5; loss validasi terendah di epoch 2 lalu naik, F1 validasi tetap naik sampai epoch 4.
- Stabilitas 3 seed (42 sampai 44): F1 validasi 0,9481 +/- 0,0018, uji 0,9411 +/- 0,0042, manual 0,9395 +/- 0,0035.
- Kesalahan uji 312 dari 5.652 (5,52 persen); terbanyak Bug diprediksi Performa (133) dan Performa diprediksi Bug (94).
- Label kedua (minimal 0,30) pada 91 ulasan uji (1,61 persen); pada ulasan salah yang memiliki label kedua, label aslinya selalu label kedua (100 persen). Akurasi top-2 0,9966.
- 99,95 persen ulasan latih tidak terpotong oleh `MAX_LEN` 128; token `[UNK]` di bawah 0,02 persen.
- Model 443 MB; prediksi satu ulasan di CPU 2 thread rata-rata 73 ms (p95 105 ms).

Penafsiran lengkap ada di bagian 20 notebook.
