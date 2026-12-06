# App (Part 2)

Aplikasi web klasifikasi ulasan pengguna e-wallet untuk Part 2 menggunakan model IndoBERTweet (`ziona-zyy/indobertweet-app-feedback-ewallet`) dengan prapemrosesan `clean_light`.

## Struktur folder

- `app/backend/`: layanan API Flask (Python 3.11) dengan inferensi ONNX Runtime int8, menyediakan endpoint `/health`, `/predict`, dan `/predict/batch`.
- `app/frontend/`: aplikasi web Next.js (App Router, TypeScript mode `strict`) dengan Tailwind CSS, shadcn/ui, Lucide, dan Recharts.

## Menjalankan secara lokal

Panduan instalasi dependensi, konfigurasi variabel lingkungan, serta perintah untuk menjalankan backend dan frontend secara lokal akan diisi lengkap pada fase implementasi berikutnya.

## Dokumentasi terkait

- [Rencana Part 2](../docs/09-part2-roadmap.md)
- [Dokumentasi model Transformer](../docs/14-transformer.md)
- [Dokumentasi aplikasi](../docs/16-app.md) (dibuat pada Fase 9)
- Pedoman desain dan antarmuka: `.claude/skills/ui-ux-professional/` dan `.claude/skills/frontend-design/`
