#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${1:-${API_BASE_URL:-https://app-feedback-api.onrender.com}}"
BASE_URL="${BASE_URL%/}"

echo "Target API: ${BASE_URL}"
echo "--- GET /health ---"

HEALTH_RESP="$(curl -sS --max-time 90 -w $'\nHTTP_STATUS:%{http_code}\nTIME_TOTAL:%{time_total}' "${BASE_URL}/health")"
HEALTH_TIME="$(printf '%s\n' "${HEALTH_RESP}" | sed -n 's/^TIME_TOTAL://p')"
HEALTH_STATUS="$(printf '%s\n' "${HEALTH_RESP}" | sed -n 's/^HTTP_STATUS://p')"
HEALTH_BODY="$(printf '%s\n' "${HEALTH_RESP}" | sed '/^HTTP_STATUS:/d;/^TIME_TOTAL:/d')"

if [ "${HEALTH_STATUS}" != "200" ]; then
  echo "Health check failed with HTTP ${HEALTH_STATUS}: ${HEALTH_BODY}" >&2
  exit 1
fi

python3 - "${HEALTH_BODY}" "${HEALTH_TIME}" <<'PY'
import json, sys

body = json.loads(sys.argv[1])
elapsed = float(sys.argv[2])
ready = body.get("ready")
engine = body.get("engine")
model = body.get("model")
print(f"Status: HTTP 200 | ready={ready} | engine={engine} | model={model} | http={elapsed:.3f}s")
if not ready:
    raise SystemExit("Model is not ready")
PY

echo "--- POST /predict (5 Lampiran B examples) ---"

python3 - "${BASE_URL}" <<'PY'
import json, subprocess, sys

base_url = sys.argv[1]
cases = [
    (
        "Permintaan Fitur",
        "Tolong tambahkan fitur catatan pengeluaran bulanan dan mode gelap agar lebih nyaman dipakai malam hari.",
    ),
    (
        "Bug Aplikasi",
        "Setelah update kemarin aplikasi sering keluar sendiri dan error terus pas mau scan QRIS.",
    ),
    (
        "Desain Antarmuka",
        "Tampilan menu terlalu penuh dan ukuran huruf terlalu kecil sehingga tombol bayar susah dicari.",
    ),
    (
        "Performa Aplikasi",
        "Aplikasi lemot banget saat buka beranda dan loading riwayat transaksi butuh waktu sangat lama.",
    ),
    (
        "Keamanan Aplikasi",
        "Akun saya tiba-tiba dibobol dan ada transaksi tanpa izin padahal kode OTP tidak pernah dibagikan.",
    ),
]

failures = 0
for idx, (expected, text) in enumerate(cases, 1):
    payload = json.dumps({"text": text}, ensure_ascii=False)
    proc = subprocess.run(
        [
            "curl",
            "-sS",
            "--max-time",
            "60",
            "-X",
            "POST",
            "-H",
            "Content-Type: application/json",
            "-d",
            payload,
            "-w",
            "\nHTTP_STATUS:%{http_code}\nTIME_TOTAL:%{time_total}",
            f"{base_url}/predict",
        ],
        capture_output=True,
        text=True,
        check=True,
    )
    lines = proc.stdout.splitlines()
    status = next((l.split(":", 1)[1] for l in lines if l.startswith("HTTP_STATUS:")), "")
    http_time = float(next((l.split(":", 1)[1] for l in lines if l.startswith("TIME_TOTAL:")), "0"))
    raw_body = "\n".join(
        l for l in lines if not l.startswith("HTTP_STATUS:") and not l.startswith("TIME_TOTAL:")
    )
    if status != "200":
        print(f"[{idx}] GAGAL HTTP {status}: {raw_body}", file=sys.stderr)
        failures += 1
        continue
    data = json.loads(raw_body)
    predicted = data.get("label")
    conf_pct = float(data.get("confidence", 0.0)) * 100.0
    srv_ms = data.get("elapsed_ms", 0.0)
    ok = predicted == expected
    if not ok:
        failures += 1
    mark = "COCOK" if ok else "BEDA"
    print(
        f"[{idx}] {mark} | expected={expected} | predicted={predicted} | "
        f"conf={conf_pct:.1f}% | server={srv_ms}ms | http={http_time:.3f}s"
    )

if failures > 0:
    sys.exit(1)
PY
