import { describe, expect, it } from "vitest";
import {
  normalizeAppName,
  parseLinesInput,
  parseReviewsCsv,
} from "./csv-parser";

describe("csv-parser utilities", () => {
  it("parses CSV with required text and optional normalized app while ignoring blank rows", () => {
    const csv = [
      "text,app",
      '"aplikasi sering keluar sendiri pas buka riwayat",gopay',
      '"   ",dana',
      '"tampilan menu transfer membingungkan",DANA',
      '"saldo lama muncul setelah top up",',
      "",
      '"minta fitur ekspor PDF catatan bulanan",shopeepay',
    ].join("\n");

    const result = parseReviewsCsv(csv);
    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }

    expect(result.rows).toEqual([
      {
        text: "aplikasi sering keluar sendiri pas buka riwayat",
        app: "GoPay",
      },
      {
        text: "tampilan menu transfer membingungkan",
        app: "DANA",
      },
      {
        text: "saldo lama muncul setelah top up",
        app: undefined,
      },
      {
        text: "minta fitur ekspor PDF catatan bulanan",
        app: "ShopeePay",
      },
    ]);
  });

  it("parses CSV without an app column", () => {
    const csv = "text\nulasan satu\n\nulasan dua\n";
    const result = parseReviewsCsv(csv);
    expect(result).toEqual({
      ok: true,
      rows: [{ text: "ulasan satu", app: undefined }, { text: "ulasan dua", app: undefined }],
    });
  });

  it("rejects CSV missing the text column", () => {
    const csv = "ulasan,app\nfitur baru,OVO\n";
    const result = parseReviewsCsv(csv);
    expect(result).toEqual({
      ok: false,
      error: "File harus berformat CSV dan memiliki kolom text.",
    });
  });

  it("rejects CSV whose rows have empty text", () => {
    const csv = "text,app\n   ,GoPay\n,\n";
    const result = parseReviewsCsv(csv);
    expect(result).toEqual({
      ok: false,
      error: "Berkas CSV tidak memuat baris teks ulasan yang terisi.",
    });
  });

  it("normalizes known app names and strips blank lines in line mode", () => {
    expect(normalizeAppName("ovo")).toBe("OVO");
    expect(normalizeAppName("  DompetLain ")).toBe("DompetLain");
    expect(normalizeAppName("   ")).toBeUndefined();

    expect(parseLinesInput("baris satu\n\n  baris dua  \r\n   \n")).toEqual([
      { text: "baris satu" },
      { text: "baris dua" },
    ]);
  });
});
