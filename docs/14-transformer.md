# 14. Transformer: Fine-tuning IndoBERT

Notebook: [`notebooks/07_indobert.ipynb`](../notebooks/07_indobert.ipynb), Kaggle `07-indobert-app-feedback`.

Status: ditulis, menunggu Save Version di Kaggle. Angka resmi diisi setelah Save Version selesai.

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

Cara memuat: `AutoTokenizer.from_pretrained(path)` dan `AutoModelForSequenceClassification.from_pretrained(path)`. Notebook bagian 17 menguji langkah ini dan memberi contoh fungsi `predict_texts`. Folder ini akan diunggah ke Hugging Face Hub (rencana, akun `ziona-zyy`) untuk *backend* Flask di Hugging Face Spaces.

## Hasil

Belum ada. Diisi setelah Save Version pertama selesai, dengan nomor versi Kaggle sumbernya.
