"""Integration tests verifying real ONNX int8 model predictions."""

from __future__ import annotations

import pytest

from app import create_app
from app.config import LABELS, load_config
from app.model import MINI_BATCH_SIZE, Classifier


def _model_ready_on_disk() -> bool:
    cfg = load_config()
    return (cfg.model_dir / cfg.onnx_file).is_file() and (
        cfg.model_dir / 'tokenizer.json'
    ).is_file()


pytestmark = [
    pytest.mark.integration,
    pytest.mark.skipif(
        not _model_ready_on_disk(),
        reason='Model ONNX belum diunduh ke MODEL_DIR.',
    ),
]


@pytest.mark.parametrize(
    ('review_text', 'expected_label'),
    [
        (
            'Tolong tambahkan fitur catatan pengeluaran bulanan dan mode gelap',
            'Permintaan Fitur',
        ),
        (
            'Aplikasi sering keluar sendiri dan error terus pas mau scan QRIS',
            'Bug Aplikasi',
        ),
        (
            'Tampilan menu terlalu penuh dan ukuran huruf terlalu kecil',
            'Desain Antarmuka',
        ),
        (
            'Aplikasi lemot banget saat buka beranda dan loading riwayat lama',
            'Performa Aplikasi',
        ),
        (
            'Akun saya tiba-tiba dibobol dan ada transaksi tanpa izin serta OTP bocor',
            'Keamanan Aplikasi',
        ),
    ],
)
def test_integration_predicts_official_labels(
    review_text: str,
    expected_label: str,
) -> None:
    cfg = load_config()
    app = create_app(config=cfg)
    client = app.test_client()

    resp = client.post('/predict', json={'text': review_text})
    assert resp.status_code == 200
    data = resp.get_json()
    assert data['label'] == expected_label
    assert [item['label'] for item in data['probabilities']] == list(LABELS)


def test_integration_truncated_and_batch_order() -> None:
    cfg = load_config()
    clf = Classifier(cfg)
    clf.load()

    long_review = 'aplikasi error pas transaksi ' * 80
    short_review = 'tolong tambah fitur ekspor pdf'
    results = clf.predict_batch([long_review, short_review])

    assert len(results) == 2
    assert results[0]['text'] == long_review
    assert results[0]['truncated'] is True
    assert results[1]['text'] == short_review
    assert results[1]['truncated'] is False


def test_integration_chunked_20_review_batch_preserves_order() -> None:
    assert MINI_BATCH_SIZE == 8
    cfg = load_config()
    clf = Classifier(cfg)
    clf.load()

    mixed_texts = [
        ('tolong tambah fitur laporan ' * ((idx % 6) + 1)).strip()
        if idx % 2 == 0
        else ('aplikasi sering keluar sendiri pas transaksi ' * ((idx % 10) + 1)).strip()
        for idx in range(20)
    ]
    results = clf.predict_batch(mixed_texts)

    assert len(results) == 20
    for idx, item in enumerate(results):
        assert item['text'] == mixed_texts[idx]
        assert item['label'] in LABELS
        assert 0.0 <= item['confidence'] <= 1.0
