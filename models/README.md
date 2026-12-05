# Models

Artefak model terlatih (`.joblib`, `.pkl`, `.model`, bobot Transformer) disimpan di sini secara lokal dan tidak di-commit. Simpan model final sebagai Output notebook Kaggle atau Kaggle Model, lalu catat tautannya di tabel berikut.

| Model | Notebook | Tautan |
|---|---|---|
| Pipeline ML klasik terbaik (`best_model.joblib`, vectorizer + model) | `03_classical_ml.ipynb` | Output Save Version v1 notebook Kaggle `03-ml-classification-app-feedback` (Linear SVM + TF-IDF kata, 2,59 MB, scikit-learn 1.6.1) |
| BiLSTM + FastText terbaik (`model/model.pt`, `vocab.json`, `model_config.json`, PyTorch) | `06_bilstm.ipynb` | Output Save Version v1 notebook Kaggle `06-bilstm-app-feedback` (BiLSTM + FastText, 2,5 MB, PyTorch 2.11) |
| IndoBERT terbaik hasil fine-tuning (`model/`, format Hugging Face) | `07_indobert.ipynb` | Output Save Version v2 notebook Kaggle `07-indobert-app-feedback` (IndoBERTweet base, 443 MB, `transformers` 5.20.2); diunggah ke Hugging Face Hub publik [`ziona-zyy/indobertweet-app-feedback-ewallet`](https://huggingface.co/ziona-zyy/indobertweet-app-feedback-ewallet) |
