# Notebooks

Notebook Kaggle untuk Part 1 dan Part 2, dijalankan berurutan. Penjelasan alur ada di [docs/08-kaggle-workflow.md](../docs/08-kaggle-workflow.md).

| Notebook | Input | Output | Status |
|---|---|---|---|
| `00_scraping_dataset.ipynb` | Google Play atau `scraped_reviews_all.csv` dan `scraped_reviews_relevant.csv` | `raw_dataset.csv`, `link_dataset.txt` | Selesai ditulis |
| `01_eda_preprocessing.ipynb` | `raw_dataset.csv` | `clean_dataset_part1.csv`, `preprocessing_examples.csv`, `preprocessing_stats.csv`, `typo_corrections.csv`, `figures/` | Selesai ditulis, menunggu Save Version di Kaggle |
| `02_text_representation.ipynb` | `clean_dataset_part1.csv` | `dataset_split.csv`, `representation_config.json`, `feature_summary.csv`, `top_terms_per_label.csv`, `sparse_examples.csv`, `typo_similarity.csv`, `figures/` | Selesai ditulis, menunggu Save Version di Kaggle |
| `03_classical_ml.ipynb` | `dataset_split.csv`, `representation_config.json` | `model_results.csv`, `classification_report_best.csv`, `confusion_matrix_best.csv`, `test_predictions.csv`, `best_model.joblib`, `figures/`, dan tabel analisis lain | Selesai, Save Version v1 |
| `04_word_embedding.ipynb` | `dataset_split.csv` | `word2vec.kv`, `fasttext.kv`, `similar_words.csv`, `typo_robustness.csv`, `embedding_classification.csv`, `embedding_config.json`, `figures/`, dan tabel analisis lain | Selesai, Save Version v2 |
| `05_part1_results.ipynb` | `dataset_split.csv`, `representation_config.json`, output notebook 01 dan 04 (opsional: output notebook 00 dan 03) | `part1_baseline.csv`, `part1_summary.json`, `all_scores.csv`, `overfitting_check.csv`, `cv_summary.csv`, `learning_curve.csv`, `validation_curve.csv`, `manual_test_scores.csv`, `best_model_part1.joblib`, `figures/`, dan tabel lain | Selesai, Save Version v1 |
| `06_bilstm.ipynb` | `dataset_split.csv`, `representation_config.json`, output notebook 04 (`fasttext.kv`, `word2vec.kv`) dan notebook 05 (`part1_baseline.csv`) | `model/` (`model.pt`, `vocab.json`, `model_config.json`), `dl_results.csv`, `part1_vs_part2_dl.csv`, `training_history.csv`, `overfitting_check.csv`, `seed_stability.csv`, `test_predictions.csv`, `dl_summary.json`, `figures/`, dan tabel lain | Selesai, Save Version v1 (GPU) |
| `07_indobert.ipynb` | `dataset_split.csv`, `representation_config.json`, output notebook 05 (`part1_baseline.csv`) dan notebook 06 (`dl_summary.json`, `part1_vs_part2_dl.csv`); Internet untuk mengunduh model | `model/` (format Hugging Face), `transformer_results.csv`, `part1_vs_part2_all.csv`, `training_history.csv`, `overfitting_check.csv`, `seed_stability.csv`, `test_predictions.csv`, `transformer_summary.json`, `figures/`, dan tabel lain | Selesai, Save Version v2 (GPU, Internet) |

| `08_comparison.ipynb` | `dataset_split.csv`, `representation_config.json`, output notebook 05 (`best_model_part1.joblib`, `part1_summary.json`), 06 (`test_predictions.csv`, `model/`), dan 07 (`test_predictions.csv`, `model/`, `part1_vs_part2_all.csv`) | `comparison_part1_part2.csv`, `comparison_all_models.csv`, `mcnemar_tests.csv`, `bootstrap_ci.csv`, `inference_cost.csv`, `f1_per_label.csv`, `test_predictions_all.csv`, `comparison_summary.json`, `figures/`, dan tabel lain | Ditulis, menunggu Save Version (CPU) |

Notebook Part 2 melanjutkan penomoran: 06 BiLSTM, 07 IndoBERT, 08 perbandingan Part 1 vs Part 2.
