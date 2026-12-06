"""Unit tests for clean_light preprocessing."""

from __future__ import annotations

from app.text_cleaning import clean_light


def test_clean_light_removes_urls_and_html() -> None:
    text = 'Cek https://dana.id atau www.example.com <br><b>gagal</b> masuk'
    assert clean_light(text) == 'cek atau gagal masuk'


def test_clean_light_removes_unicode_emojis() -> None:
    text = 'Saldo belum masuk \U0001F621\U0001F62D tolong bantu \u2764\ufe0f'
    assert clean_light(text) == 'saldo belum masuk tolong bantu'


def test_clean_light_collapses_repeated_letters_and_whitespace() -> None:
    text = '  Aplikasi   lamaaaa\n\tbangettt   loadingnya   '
    assert clean_light(text) == 'aplikasi lamaa bangett loadingnya'


def test_clean_light_returns_dash_for_empty_or_emoji_only() -> None:
    assert clean_light('') == '-'
    assert clean_light('   \n\t  ') == '-'
    assert clean_light('\U0001F621\U0001F44E') == '-'


def test_clean_light_normalizes_nfkc_fullwidth() -> None:
    fullwidth = '\uff21\uff30\uff2c\uff29\uff2b\uff21\uff33\uff29 lemot'
    assert clean_light(fullwidth) == 'aplikasi lemot'
