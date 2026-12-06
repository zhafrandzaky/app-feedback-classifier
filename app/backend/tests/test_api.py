"""Unit tests for Flask API JSON contract, validation, and CORS."""

from __future__ import annotations

from pathlib import Path
from typing import Any

import pytest

from app import create_app
from app.config import LABELS, AppConfig


class FakeClassifier:
    """In-memory stand-in for Classifier to verify HTTP contract deterministically."""

    def __init__(
        self,
        ready: bool = True,
        scenario: str = 'confident',
    ) -> None:
        self.ready = ready
        self.scenario = scenario
        self.second_label_threshold = 0.30
        self.calls: list[list[str]] = []

    def predict_batch(self, texts: list[str]) -> list[dict[str, Any]]:
        self.calls.append(list(texts))
        results: list[dict[str, Any]] = []
        for text in texts:
            if self.scenario == 'second_label':
                probs = [0.02, 0.55, 0.05, 0.34, 0.04]
                second = {'label': 'Performa Aplikasi', 'probability': 0.34}
                low_conf = False
                top_label = 'Bug Aplikasi'
                conf = 0.55
            elif self.scenario == 'low_confidence':
                probs = [0.15, 0.42, 0.18, 0.20, 0.05]
                second = None
                low_conf = True
                top_label = 'Bug Aplikasi'
                conf = 0.42
            else:
                probs = [0.01, 0.91, 0.02, 0.04, 0.02]
                second = None
                low_conf = False
                top_label = 'Bug Aplikasi'
                conf = 0.91

            results.append(
                {
                    'text': text,
                    'clean_text': text.lower().strip(),
                    'label': top_label,
                    'confidence': conf,
                    'probabilities': [
                        {'label': label, 'probability': prob}
                        for label, prob in zip(LABELS, probs, strict=True)
                    ],
                    'second_label': second,
                    'low_confidence': low_conf,
                    'truncated': len(text.split()) > 128,
                }
            )
        return results


def make_config(
    *,
    max_text_chars: int = 2000,
    max_batch_size: int = 64,
    allowed_origin_regex: str = r'^https://app-feedback-.*\.vercel\.app$',
) -> AppConfig:
    return AppConfig(
        model_repo='ziona-zyy/indobertweet-app-feedback-ewallet',
        model_subfolder='onnx',
        onnx_file='model_quantized.onnx',
        model_dir=Path('/tmp/unused'),
        allowed_origins=('http://localhost:3000',),
        allowed_origin_regex=allowed_origin_regex,
        ort_threads=1,
        max_text_chars=max_text_chars,
        max_batch_size=max_batch_size,
        port=7860,
    )


def test_health_ready_contract() -> None:
    app = create_app(config=make_config(), classifier=FakeClassifier(ready=True))
    client = app.test_client()

    resp = client.get('/health')
    assert resp.status_code == 200
    data = resp.get_json()
    assert data == {
        'status': 'ok',
        'ready': True,
        'model': 'ziona-zyy/indobertweet-app-feedback-ewallet',
        'engine': 'onnx-int8',
        'labels': list(LABELS),
        'second_label_threshold': 0.3,
        'max_batch_size': 64,
        'max_text_chars': 2000,
        'version': '1.0.0',
    }


def test_health_and_predict_when_model_not_ready() -> None:
    app = create_app(config=make_config(), classifier=FakeClassifier(ready=False))
    client = app.test_client()

    health_resp = client.get('/health')
    assert health_resp.status_code == 503
    assert health_resp.get_json()['ready'] is False

    pred_resp = client.post('/predict', json={'text': 'aplikasi error'})
    assert pred_resp.status_code == 503
    assert pred_resp.get_json()['error']['code'] == 'MODEL_NOT_READY'


@pytest.mark.parametrize(
    ('scenario', 'expected_second', 'expected_low_conf'),
    [
        ('confident', None, False),
        ('second_label', {'label': 'Performa Aplikasi', 'probability': 0.34}, False),
        ('low_confidence', None, True),
    ],
)
def test_predict_contract_scenarios(
    scenario: str,
    expected_second: dict[str, Any] | None,
    expected_low_conf: bool,
) -> None:
    app = create_app(
        config=make_config(),
        classifier=FakeClassifier(ready=True, scenario=scenario),
    )
    client = app.test_client()

    resp = client.post('/predict', json={'text': 'Aplikasi sering error'})
    assert resp.status_code == 200
    data = resp.get_json()

    assert set(data.keys()) == {
        'text',
        'clean_text',
        'label',
        'confidence',
        'probabilities',
        'second_label',
        'low_confidence',
        'truncated',
        'elapsed_ms',
    }
    assert data['text'] == 'Aplikasi sering error'
    assert [item['label'] for item in data['probabilities']] == list(LABELS)
    assert data['second_label'] == expected_second
    assert data['low_confidence'] is expected_low_conf
    assert isinstance(data['elapsed_ms'], float)


def test_predict_validation_errors() -> None:
    app = create_app(
        config=make_config(max_text_chars=20),
        classifier=FakeClassifier(ready=True),
    )
    client = app.test_client()

    malformed = client.post(
        '/predict',
        data='{broken json',
        content_type='application/json',
    )
    assert malformed.status_code == 400
    assert malformed.get_json()['error']['code'] == 'INVALID_JSON'

    missing_field = client.post('/predict', json={'wrong': 'text'})
    assert missing_field.status_code == 400
    assert missing_field.get_json()['error']['code'] == 'INVALID_JSON'

    empty = client.post('/predict', json={'text': '   \n\t '})
    assert empty.status_code == 422
    assert empty.get_json()['error']['code'] == 'EMPTY_TEXT'

    too_long = client.post('/predict', json={'text': 'a' * 21})
    assert too_long.status_code == 413
    assert too_long.get_json()['error']['code'] == 'TEXT_TOO_LONG'


def test_predict_batch_contract_and_errors() -> None:
    app = create_app(
        config=make_config(max_text_chars=50, max_batch_size=3),
        classifier=FakeClassifier(ready=True),
    )
    client = app.test_client()

    ok = client.post('/predict/batch', json={'texts': ['ulasan satu', 'ulasan dua']})
    assert ok.status_code == 200
    data = ok.get_json()
    assert data['count'] == 2
    assert isinstance(data['elapsed_ms'], float)
    assert len(data['results']) == 2
    assert 'elapsed_ms' not in data['results'][0]

    empty_list = client.post('/predict/batch', json={'texts': []})
    assert empty_list.status_code == 422
    assert empty_list.get_json()['error']['code'] == 'EMPTY_TEXT'

    empty_item = client.post('/predict/batch', json={'texts': ['bagus', '   ', 'oke']})
    assert empty_item.status_code == 422
    err = empty_item.get_json()['error']
    assert err['code'] == 'EMPTY_TEXT'
    assert '1' in err['message']

    too_many = client.post('/predict/batch', json={'texts': ['a', 'b', 'c', 'd']})
    assert too_many.status_code == 413
    assert too_many.get_json()['error']['code'] == 'BATCH_TOO_LARGE'


def test_cors_exact_and_regex_origins() -> None:
    app = create_app(config=make_config(), classifier=FakeClassifier(ready=True))
    client = app.test_client()

    allowed = client.get('/health', headers={'Origin': 'http://localhost:3000'})
    assert allowed.headers.get('Access-Control-Allow-Origin') == 'http://localhost:3000'

    preview = client.get(
        '/health',
        headers={'Origin': 'https://app-feedback-pr-12.vercel.app'},
    )
    assert (
        preview.headers.get('Access-Control-Allow-Origin')
        == 'https://app-feedback-pr-12.vercel.app'
    )

    blocked = client.get('/health', headers={'Origin': 'https://evil.example.com'})
    assert blocked.headers.get('Access-Control-Allow-Origin') is None
