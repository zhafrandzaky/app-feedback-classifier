# App (Part 2)

Aplikasi web klasifikasi ulasan pengguna e-wallet untuk Part 2 menggunakan model IndoBERTweet (`ziona-zyy/indobertweet-app-feedback-ewallet`) terkuantisasi ONNX int8 (`reduce_range=True`, `187,51 MB`) dengan prapemrosesan `clean_light`.

- Aplikasi web (Vercel): [`https://app-feedback-classifier.vercel.app`](https://app-feedback-classifier.vercel.app)
- API inferensi (Render): [`https://app-feedback-api.onrender.com`](https://app-feedback-api.onrender.com)

## Struktur folder

- `app/backend/`: layanan API Flask (Python 3.11) dengan inferensi ONNX Runtime int8, menyediakan endpoint `/health`, `/predict`, dan `/predict/batch`.
- `app/frontend/`: aplikasi web Next.js 16 (App Router, TypeScript `strict`) dengan Tailwind CSS, shadcn/ui, Lucide, dan Recharts serta proxy *same-origin* `/api/backend/:path*`.

## Menjalankan secara lokal

1. Jalankan backend API (port `7860`):

```bash
cd app/backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt -r requirements-dev.txt
python scripts/download_model.py
flask --app wsgi run --port 7860
```

2. Pada terminal terpisah, jalankan frontend Next.js (port `3000`):

```bash
cd app/frontend
npm install
cp .env.example .env.local
npm run dev
```

Buka `http://localhost:3000`.

## Pengujian singkat

```bash
# Backend
cd app/backend && .venv/bin/pytest -q && .venv/bin/ruff check .

# Frontend unit, lint, typecheck, dan E2E
cd app/frontend && npm run test && npm run lint && npm run typecheck && npm run test:e2e
```

## Dokumentasi terkait

- [Dokumentasi aplikasi web dan hasil pengujian](../docs/16-app.md)
- [Panduan backend API](backend/README.md)
- [Panduan frontend dan deployment Vercel](frontend/README.md)
- [Rencana dan keputusan Part 2](../docs/09-part2-roadmap.md)
- [Dokumentasi model Transformer](../docs/14-transformer.md)
