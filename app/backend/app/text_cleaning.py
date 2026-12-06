"""Light text cleaning utilities matching notebook 07_indobert.ipynb."""

import re
import unicodedata

URL_RE = re.compile(r'https?://\S+|www\.\S+')
HTML_RE = re.compile(r'<[^>]+>')
EMOJI_RE = re.compile('[\U0001F000-\U0001FAFF\U00002600-\U000027BF'
                      '\U0001F1E6-\U0001F1FF\U0000FE0F\U0000200D\U000020E3]+')
REPEAT_RE = re.compile(r'([a-z])\1{2,}')
SPACE_RE = re.compile(r'\s+')


def clean_light(text: str) -> str:
    """Apply light preprocessing for IndoBERTweet without stemming or stopword removal."""
    text = unicodedata.normalize('NFKC', str(text))
    text = URL_RE.sub(' ', text)
    text = HTML_RE.sub(' ', text)
    text = EMOJI_RE.sub(' ', text)
    text = text.lower()
    text = REPEAT_RE.sub(r'\1\1', text)
    text = SPACE_RE.sub(' ', text).strip()
    return text or '-'
