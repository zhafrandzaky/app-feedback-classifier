import Papa from "papaparse";

export interface ParsedReviewRow {
  text: string;
  app?: string;
}

export type CsvParseResult =
  | { ok: true; rows: ParsedReviewRow[] }
  | { ok: false; error: string };

const KNOWN_APPS = new Map<string, string>([
  ["dana", "DANA"],
  ["gopay", "GoPay"],
  ["ovo", "OVO"],
  ["shopeepay", "ShopeePay"],
]);

/**
 * Menormalkan nama aplikasi e-wallet agar konsisten dengan daftar resmi.
 */
export function normalizeAppName(raw: unknown): string | undefined {
  if (typeof raw !== "string") {
    return undefined;
  }
  const trimmed = raw.trim();
  if (!trimmed) {
    return undefined;
  }
  return KNOWN_APPS.get(trimmed.toLowerCase()) ?? trimmed;
}

/**
 * Mengurai teks multiline (satu ulasan per baris) dan mengabaikan baris kosong.
 */
export function parseLinesInput(linesText: string): ParsedReviewRow[] {
  return linesText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .map((text) => ({ text }));
}

/**
 * Memeriksa apakah metadata berkas sesuai format CSV yang didukung.
 */
export function isSupportedCsvFile(file: { name: string; type: string }): boolean {
  const isCsvName = file.name.toLowerCase().endsWith(".csv");
  const isCsvMime =
    file.type === "" ||
    file.type === "text/csv" ||
    file.type === "application/vnd.ms-excel" ||
    file.type === "text/plain";
  return isCsvName || isCsvMime;
}

/**
 * Mengurai isi berkas CSV ulasan dengan kolom wajib text dan kolom opsional app.
 */
export function parseReviewsCsv(csvText: string): CsvParseResult {
  const cleanedText = csvText.replace(/^\uFEFF/, "");
  const parsed = Papa.parse<Record<string, unknown>>(cleanedText, {
    header: true,
    skipEmptyLines: "greedy",
    transformHeader: (header) => header.trim(),
  });

  const fields = (parsed.meta.fields ?? []).map((field) => field.trim());
  if (!fields.includes("text")) {
    return {
      ok: false,
      error: "File harus berformat CSV dan memiliki kolom text.",
    };
  }

  const rows: ParsedReviewRow[] = [];
  for (const row of parsed.data) {
    const rawText = row.text;
    if (typeof rawText === "string" && rawText.trim().length > 0) {
      rows.push({
        text: rawText.trim(),
        app: normalizeAppName(row.app),
      });
    }
  }

  if (rows.length === 0) {
    return {
      ok: false,
      error: "Berkas CSV tidak memuat baris teks ulasan yang terisi.",
    };
  }

  return { ok: true, rows };
}
