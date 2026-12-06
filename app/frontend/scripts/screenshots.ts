import fs from "node:fs";
import path from "node:path";
import { chromium, type Browser, type BrowserContext, type Page } from "@playwright/test";
import Papa from "papaparse";
import type { HealthResponse, PredictResponse, PredictionItem } from "../src/lib/api-types";

const RECAP_STORAGE_KEY = "app-feedback-rekap-v1";
const SAMPLE_TARGET_COUNT = 200;

interface CsvSplitRow {
  text?: string;
  app?: string;
  split?: string;
}

interface StoredRecapItem extends PredictionItem {
  id: string;
  app?: string;
  createdAt: string;
}

function parseUrlArg(argv: string[]): string {
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--url" && argv[i + 1]) {
      return argv[i + 1].trim().replace(/\/+$/, "");
    }
    if (arg.startsWith("--url=")) {
      return arg.slice("--url=".length).trim().replace(/\/+$/, "");
    }
  }
  return "https://app-feedback-classifier.vercel.app";
}

function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildSeedCsv(repoRoot: string): { csvPath: string; isTemp: boolean; count: number } {
  const splitPath = path.join(repoRoot, "data", "processed", "dataset_split.csv");
  const fallbackPath = path.join(repoRoot, "app", "frontend", "e2e", "fixtures", "sample.csv");

  if (!fs.existsSync(splitPath)) {
    const parsedFallback = Papa.parse<CsvSplitRow>(fs.readFileSync(fallbackPath, "utf-8"), {
      header: true,
      skipEmptyLines: true,
    });
    return {
      csvPath: fallbackPath,
      isTemp: false,
      count: parsedFallback.data.length,
    };
  }

  const rawCsv = fs.readFileSync(splitPath, "utf-8");
  const parsed = Papa.parse<CsvSplitRow>(rawCsv, {
    header: true,
    skipEmptyLines: true,
  });

  const testRows = parsed.data
    .filter(
      (row) =>
        row.split?.trim() === "test" &&
        typeof row.text === "string" &&
        row.text.trim().length >= 10 &&
        row.text.trim().length <= 1800
    )
    .map((row) => ({
      text: row.text!.trim(),
      app: row.app?.trim() ?? "",
    }));

  const rand = mulberry32(42);
  for (let i = testRows.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = testRows[i];
    testRows[i] = testRows[j];
    testRows[j] = tmp;
  }

  const selected = testRows.slice(0, SAMPLE_TARGET_COUNT);
  const tempPath = "/tmp/screenshots-sample-200.csv";
  fs.writeFileSync(tempPath, Papa.unparse(selected), "utf-8");
  return { csvPath: tempPath, isTemp: true, count: selected.length };
}

async function waitForBackendReady(baseUrl: string, timeoutMs = 120_000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  const healthUrl = `${baseUrl}/api/backend/health`;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(healthUrl, { cache: "no-store" });
      if (response.ok) {
        const body = (await response.json()) as HealthResponse;
        if (body.ready) {
          console.log(`Health check ready (${body.engine}, ${body.model})`);
          return;
        }
      }
    } catch {
      // Abaikan sementara server masih bangun dari cold start.
    }
    await new Promise((resolve) => setTimeout(resolve, 3000));
  }
  throw new Error(`Timeout menunggu ${healthUrl} siap dalam ${timeoutMs} ms`);
}

async function ensureTheme(page: Page, theme: "light" | "dark"): Promise<void> {
  const isDark = await page.evaluate(() =>
    document.documentElement.classList.contains("dark")
  );
  const wantDark = theme === "dark";
  if (isDark !== wantDark) {
    await page.getByRole("button", { name: /^Ganti ke tema /i }).first().click();
    await page.waitForFunction(
      (expected) => document.documentElement.classList.contains("dark") === expected,
      wantDark
    );
    await page.waitForTimeout(200);
  }
}

async function waitToastsGone(page: Page): Promise<void> {
  try {
    await page.waitForFunction(
      () => document.querySelectorAll("[data-sonner-toast]").length === 0,
      undefined,
      { timeout: 6000 }
    );
  } catch {
    // Lanjut jika toast masih bertransisi keluar.
  }
  await page.waitForTimeout(250);
}

async function restoreSnapshotAndOpen(
  page: Page,
  baseUrl: string,
  pathName: string,
  snapshotJson: string,
  theme: "light" | "dark"
): Promise<void> {
  await page.goto(`${baseUrl}${pathName}`, { waitUntil: "networkidle" });
  await page.evaluate(
    ({ key, val }) => {
      window.localStorage.setItem(key, val);
    },
    { key: RECAP_STORAGE_KEY, val: snapshotJson }
  );
  await page.reload({ waitUntil: "networkidle" });
  await ensureTheme(page, theme);
  await page.waitForTimeout(350);
}

async function probeSpecialText(
  baseUrl: string,
  candidates: string[],
  predicate: (res: PredictResponse) => boolean
): Promise<string | null> {
  for (const text of candidates) {
    try {
      const response = await fetch(`${baseUrl}/api/backend/predict`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      if (!response.ok) {
        continue;
      }
      const data = (await response.json()) as PredictResponse;
      if (predicate(data)) {
        return text;
      }
    } catch {
      // Lanjutkan kandidat berikutnya.
    }
  }
  return null;
}

async function createHiDpiContext(
  browser: Browser,
  viewport: { width: number; height: number }
): Promise<BrowserContext> {
  return browser.newContext({
    viewport,
    deviceScaleFactor: 2,
  });
}

async function run(): Promise<void> {
  const baseUrl = parseUrlArg(process.argv.slice(2));
  const frontendDir = path.resolve(__dirname, "..");
  const repoRoot = path.resolve(frontendDir, "..", "..");
  const outDir = path.join(repoRoot, "docs", "assets", "app");
  fs.mkdirSync(outDir, { recursive: true });

  console.log(`Target URL: ${baseUrl}`);
  console.log(`Output dir: ${outDir}`);

  await waitForBackendReady(baseUrl);
  const seedCsv = buildSeedCsv(repoRoot);
  console.log(`CSV seed: ${seedCsv.csvPath} (${seedCsv.count} ulasan)`);

  const browser = await chromium.launch({ headless: true });

  try {
    const desktopCtx = await createHiDpiContext(browser, { width: 1440, height: 900 });
    const page = await desktopCtx.newPage();

    // 1. 01_beranda_kosong.png
    await page.goto(`${baseUrl}/`, { waitUntil: "networkidle" });
    await page.evaluate((key) => {
      window.localStorage.removeItem(key);
    }, RECAP_STORAGE_KEY);
    await page.reload({ waitUntil: "networkidle" });
    await ensureTheme(page, "light");
    await page.waitForTimeout(300);
    await page.screenshot({
      path: path.join(outDir, "01_beranda_kosong.png"),
      fullPage: true,
    });
    console.log("Saved 01_beranda_kosong.png");

    // 2. Unggah CSV -> 05_banyak_ulasan_progres.png & 06_banyak_ulasan_tabel.png
    await page.getByRole("tab", { name: /Banyak ulasan/i }).click();
    await page.getByRole("tab", { name: /Unggah CSV/i }).click();
    await page.locator('input[type="file"]').setInputFiles(seedCsv.csvPath);
    await page.getByRole("button", { name: /^Prediksi$/i }).click();

    await page.getByText("Memproses ulasan...").waitFor({ timeout: 15_000 });
    try {
      await page
        .getByText(new RegExp(`^[1-9]\\d* dari ${seedCsv.count} ulasan$`))
        .waitFor({ timeout: 15_000 });
    } catch {
      // Tetap lanjut memotret progres bila batch cepat selesai atau masih pada tahap pertama.
    }
    await page.screenshot({
      path: path.join(outDir, "05_banyak_ulasan_progres.png"),
      fullPage: false,
    });
    console.log("Saved 05_banyak_ulasan_progres.png");

    const doneLocator = page.getByText(`Ringkasan hasil (${seedCsv.count} ulasan)`);
    const alertLocator = page.locator('main [role="alert"]').first();
    const outcome = await Promise.race([
      doneLocator.waitFor({ timeout: 300_000 }).then(() => "done" as const),
      alertLocator
        .waitFor({ timeout: 300_000 })
        .then(async () => (await alertLocator.textContent()) ?? "Error banner"),
    ]);
    if (outcome !== "done") {
      throw new Error(`Proses banyak ulasan gagal di UI: ${outcome}`);
    }
    await waitToastsGone(page);
    await page.screenshot({
      path: path.join(outDir, "06_banyak_ulasan_tabel.png"),
      fullPage: true,
    });
    console.log("Saved 06_banyak_ulasan_tabel.png");

    const snapshotJson = await page.evaluate(
      (key) => window.localStorage.getItem(key) ?? "[]",
      RECAP_STORAGE_KEY
    );
    const seededItems = JSON.parse(snapshotJson) as StoredRecapItem[];

    let secondLabelText =
      seededItems.find((item) => item.second_label !== null)?.text ?? null;
    if (!secondLabelText) {
      secondLabelText = await probeSpecialText(
        baseUrl,
        [
          "Aplikasi sering force close dan loadingnya lambat banget saat buka saldo",
          "Setelah update tampilan tombol pembayaran jadi berantakan dan sering error",
          "Tolong tambahkan fitur keamanan verifikasi dua langkah saat transfer",
        ],
        (res) => res.second_label !== null
      );
    }

    let lowConfText =
      seededItems.find((item) => item.low_confidence === true)?.text ?? null;
    if (!lowConfText) {
      lowConfText = await probeSpecialText(
        baseUrl,
        [
          "biasa saja sih tidak tahu",
          "lumayan tapi agak aneh kadang",
          "terima kasih sudah membantu",
          "tolong dicek lagi ya min",
          "cukup baik namun masih ragu",
        ],
        (res) => res.low_confidence === true
      );
    }

    // 3. 02_hasil_satu_ulasan.png
    await restoreSnapshotAndOpen(page, baseUrl, "/", snapshotJson, "light");
    await page.getByRole("button", { name: /Bug Aplikasi/i }).first().click();
    await page.getByRole("button", { name: /^Prediksi$/i }).click();
    await page.getByRole("heading", { name: "Tingkat keyakinan per kategori" }).waitFor({ timeout: 30_000 });
    await waitToastsGone(page);
    await page.screenshot({
      path: path.join(outDir, "02_hasil_satu_ulasan.png"),
      fullPage: true,
    });
    console.log("Saved 02_hasil_satu_ulasan.png");

    // 4. 03_label_kedua.png
    if (secondLabelText) {
      await restoreSnapshotAndOpen(page, baseUrl, "/", snapshotJson, "light");
      await page.getByLabel("Teks ulasan").fill(secondLabelText);
      await page.getByRole("button", { name: /^Prediksi$/i }).click();
      await page.getByText(/Juga terkait:/i).waitFor({ timeout: 30_000 });
      await waitToastsGone(page);
      await page.screenshot({
        path: path.join(outDir, "03_label_kedua.png"),
        fullPage: true,
      });
      console.log("Saved 03_label_kedua.png");
    } else {
      console.warn("Tidak ditemukan contoh pemicu second_label untuk 03_label_kedua.png");
    }

    // 5. 04_keyakinan_rendah.png
    if (lowConfText) {
      await restoreSnapshotAndOpen(page, baseUrl, "/", snapshotJson, "light");
      await page.getByLabel("Teks ulasan").fill(lowConfText);
      await page.getByRole("button", { name: /^Prediksi$/i }).click();
      await page.getByText(/Model kurang yakin/i).waitFor({ timeout: 30_000 });
      await waitToastsGone(page);
      await page.screenshot({
        path: path.join(outDir, "04_keyakinan_rendah.png"),
        fullPage: true,
      });
      console.log("Saved 04_keyakinan_rendah.png");
    } else {
      console.warn("Tidak ditemukan contoh pemicu low_confidence untuk 04_keyakinan_rendah.png");
    }

    // 6. 07_rekap.png & 08_rekap_label_kedua.png
    await restoreSnapshotAndOpen(page, baseUrl, "/rekap", snapshotJson, "light");
    await page.waitForTimeout(500);
    await page.screenshot({
      path: path.join(outDir, "07_rekap.png"),
      fullPage: true,
    });
    console.log("Saved 07_rekap.png");

    await page.getByRole("switch").first().click();
    await page.getByText("Label utama (warna penuh)").waitFor({ timeout: 5000 });
    await page.waitForTimeout(450);
    await page.screenshot({
      path: path.join(outDir, "08_rekap_label_kedua.png"),
      fullPage: true,
    });
    console.log("Saved 08_rekap_label_kedua.png");

    // 7. 09_tentang_model.png
    await restoreSnapshotAndOpen(page, baseUrl, "/tentang", snapshotJson, "light");
    await page.waitForTimeout(350);
    await page.screenshot({
      path: path.join(outDir, "09_tentang_model.png"),
      fullPage: true,
    });
    console.log("Saved 09_tentang_model.png");

    // 8. 11_tema_gelap.png
    await restoreSnapshotAndOpen(page, baseUrl, "/", snapshotJson, "dark");
    await page.getByRole("button", { name: /Bug Aplikasi/i }).first().click();
    await page.getByRole("button", { name: /^Prediksi$/i }).click();
    await page.getByRole("heading", { name: "Tingkat keyakinan per kategori" }).waitFor({ timeout: 30_000 });
    await waitToastsGone(page);
    await page.screenshot({
      path: path.join(outDir, "11_tema_gelap.png"),
      fullPage: true,
    });
    console.log("Saved 11_tema_gelap.png");

    await desktopCtx.close();

    // 9. 10_mobile_hasil.png (390x844, deviceScaleFactor 2)
    const mobileCtx = await createHiDpiContext(browser, { width: 390, height: 844 });
    const mobilePage = await mobileCtx.newPage();
    await restoreSnapshotAndOpen(mobilePage, baseUrl, "/", snapshotJson, "light");
    await mobilePage.getByRole("button", { name: /Bug Aplikasi/i }).first().click();
    await mobilePage.getByRole("button", { name: /^Prediksi$/i }).click();
    await mobilePage.getByRole("heading", { name: "Tingkat keyakinan per kategori" }).waitFor({ timeout: 30_000 });
    await waitToastsGone(mobilePage);
    await mobilePage.screenshot({
      path: path.join(outDir, "10_mobile_hasil.png"),
      fullPage: true,
    });
    console.log("Saved 10_mobile_hasil.png");
    await mobileCtx.close();

    // 10. 12_menyiapkan_model.png (cold start /health delay)
    const coldCtx = await createHiDpiContext(browser, { width: 1440, height: 900 });
    const coldPage = await coldCtx.newPage();
    await coldPage.route("**/api/backend/health", async (route) => {
      await route.fulfill({
        status: 503,
        contentType: "application/json",
        body: JSON.stringify({ status: "starting", ready: false }),
      });
    });
    await coldPage.goto(`${baseUrl}/`, { waitUntil: "domcontentloaded" });
    await ensureTheme(coldPage, "light");
    await coldPage.getByText("Membangunkan server, sekitar 1 menit").waitFor({
      timeout: 15_000,
    });
    await coldPage.waitForTimeout(3200);
    await coldPage.screenshot({
      path: path.join(outDir, "12_menyiapkan_model.png"),
      fullPage: false,
    });
    console.log("Saved 12_menyiapkan_model.png");
    await coldCtx.close();

    // 11. 13_contoh_respons_api.txt
    const predictResponse = await fetch(`${baseUrl}/api/backend/predict`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text: "Setelah update kemarin aplikasi sering keluar sendiri dan error terus pas mau scan QRIS.",
      }),
    });
    const predictJson = (await predictResponse.json()) as PredictResponse;
    fs.writeFileSync(
      path.join(outDir, "13_contoh_respons_api.txt"),
      `${JSON.stringify(predictJson, null, 2)}\n`,
      "utf-8"
    );
    console.log("Saved 13_contoh_respons_api.txt");
  } finally {
    await browser.close();
    if (seedCsv.isTemp && fs.existsSync(seedCsv.csvPath)) {
      fs.unlinkSync(seedCsv.csvPath);
    }
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
