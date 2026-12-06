import path from "node:path";
import { expect, test, type Page, type Route } from "@playwright/test";
import type {
  BatchResponse,
  HealthResponse,
  PredictResponse,
  PredictionItem,
} from "../src/lib/api-types";
import { LABELS, type Label } from "../src/lib/labels";

const HEALTH_OK: HealthResponse = {
  status: "ok",
  ready: true,
  model: "ziona-zyy/indobertweet-app-feedback-ewallet",
  engine: "onnx-int8",
  labels: [...LABELS],
  second_label_threshold: 0.3,
  max_batch_size: 64,
  max_text_chars: 2000,
  version: "1.0.0",
};

function makePrediction(
  text: string,
  primary: Label,
  confidence: number,
  second?: { label: Label; probability: number }
): PredictionItem {
  const used = confidence + (second ? second.probability : 0);
  const remainingCount = LABELS.length - (second ? 2 : 1);
  const remainder = Math.max(0, Number(((1 - used) / remainingCount).toFixed(4)));
  return {
    text,
    clean_text: text.trim().toLowerCase(),
    label: primary,
    confidence,
    probabilities: LABELS.map((label) => ({
      label,
      probability:
        label === primary
          ? confidence
          : second && label === second.label
            ? second.probability
            : remainder,
    })),
    second_label: second ?? null,
    low_confidence: confidence < 0.5,
    truncated: false,
  };
}

function classifyFixtureText(text: string): PredictionItem {
  const lower = text.toLowerCase();
  if (lower.includes("fitur") || lower.includes("ekspor")) {
    return makePrediction(text, "Permintaan Fitur", 0.962);
  }
  if (lower.includes("tampilan") || lower.includes("warna") || lower.includes("kontras")) {
    return makePrediction(text, "Desain Antarmuka", 0.941);
  }
  if (lower.includes("lemot") || lower.includes("loading") || lower.includes("satu menit")) {
    return makePrediction(text, "Performa Aplikasi", 0.935);
  }
  if (lower.includes("dibobol") || lower.includes("otp") || lower.includes("pin")) {
    return makePrediction(text, "Keamanan Aplikasi", 0.974);
  }
  return makePrediction(text, "Bug Aplikasi", 0.999);
}

async function mockDefaultHealth(page: Page): Promise<void> {
  await page.route("**/api/backend/health", async (route: Route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(HEALTH_OK),
    });
  });
}

test.describe("App Feedback Classifier E2E", () => {
  test("single review prediction displays label, percentage, and confidence chart", async ({
    page,
  }) => {
    await mockDefaultHealth(page);
    await page.route("**/api/backend/predict", async (route: Route) => {
      const payload = route.request().postDataJSON() as { text: string };
      const body: PredictResponse = {
        ...makePrediction(payload.text, "Bug Aplikasi", 0.999),
        elapsed_ms: 24.5,
      };
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(body),
      });
    });

    await page.goto("/");
    await page.getByRole("button", { name: /Bug Aplikasi/i }).first().click();
    await page.getByRole("button", { name: /^Prediksi$/i }).click();

    await expect(page.getByLabel("Tingkat keyakinan 99,9 persen")).toHaveText(
      "99,9%"
    );
    await expect(
      page.locator('[role="img"][aria-label^="Grafik tingkat keyakinan per kategori:"]')
    ).toBeVisible();
  });

  test("second label chip shows when >= 0.30 and stays hidden when < 0.30", async ({
    page,
  }) => {
    await mockDefaultHealth(page);
    let callCount = 0;
    await page.route("**/api/backend/predict", async (route: Route) => {
      callCount += 1;
      const payload = route.request().postDataJSON() as { text: string };
      const body: PredictResponse =
        callCount === 1
          ? {
              ...makePrediction(payload.text, "Bug Aplikasi", 0.62, {
                label: "Performa Aplikasi",
                probability: 0.34,
              }),
              elapsed_ms: 21.0,
            }
          : {
              ...makePrediction(payload.text, "Bug Aplikasi", 0.69),
              elapsed_ms: 19.0,
            };
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(body),
      });
    });

    await page.goto("/");
    const textarea = page.getByLabel("Teks ulasan");
    await textarea.fill("Aplikasi force close dan sangat lambat saat memuat mutasi.");
    await page.getByRole("button", { name: /^Prediksi$/i }).click();

    await expect(
      page.getByLabel("Juga terkait Performa Aplikasi 34,0 persen")
    ).toBeVisible();

    await textarea.fill("Aplikasi keluar sendiri saat klik konfirmasi transfer.");
    await page.getByRole("button", { name: /^Prediksi$/i }).click();

    await expect(page.getByLabel("Tingkat keyakinan 69,0 persen")).toHaveText(
      "69,0%"
    );
    await expect(page.getByText(/Juga terkait:/i)).toHaveCount(0);
  });

  test("uploading sample.csv populates batch results table and /rekap dashboard", async ({
    page,
  }) => {
    await mockDefaultHealth(page);
    await page.route("**/api/backend/predict/batch", async (route: Route) => {
      const payload = route.request().postDataJSON() as { texts: string[] };
      const body: BatchResponse = {
        results: payload.texts.map((text) => classifyFixtureText(text)),
        count: payload.texts.length,
        elapsed_ms: 68.2,
      };
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(body),
      });
    });

    const fixturePath = path.resolve(__dirname, "./fixtures/sample.csv");
    await page.goto("/");
    await page.getByRole("tab", { name: /Banyak ulasan/i }).click();
    await page.getByRole("tab", { name: /Unggah CSV/i }).click();
    await page.locator('input[type="file"]').setInputFiles(fixturePath);
    await page.getByRole("button", { name: /^Prediksi$/i }).click();

    await expect(page.getByText("Ringkasan hasil (10 ulasan)")).toBeVisible();
    await expect(page.locator('table[data-slot="table"] tbody tr')).toHaveCount(10);

    await page.getByRole("link", { name: /^Rekap$/i }).first().click();
    await expect(page).toHaveURL(/\/rekap$/);
    await expect(
      page.getByRole("heading", { name: "Rekap klasifikasi" })
    ).toBeVisible();
    await expect(
      page.locator('[role="img"][aria-label^="Komposisi kategori per aplikasi:"]')
    ).toBeVisible();
    await expect(
      page.locator('[role="img"][aria-label^="Jumlah ulasan per kategori:"]').first()
    ).toBeVisible();
    await expect(
      page
        .locator('[data-slot="card"]')
        .filter({ hasText: "Riwayat prediksi sesi" })
        .locator('table[data-slot="table"] tbody tr')
    ).toHaveCount(10);
  });

  test("shows clear error messages on API 400 and network failure", async ({
    page,
  }) => {
    await mockDefaultHealth(page);
    let mode: "bad_request" | "network_down" = "bad_request";
    await page.route("**/api/backend/predict", async (route: Route) => {
      if (mode === "bad_request") {
        await route.fulfill({
          status: 400,
          contentType: "application/json",
          body: JSON.stringify({
            error: {
              code: "INVALID_INPUT",
              message: "Teks ulasan tidak memenuhi syarat minimal.",
            },
          }),
        });
        return;
      }
      await route.abort("failed");
    });

    await page.goto("/");
    const textarea = page.getByLabel("Teks ulasan");
    await textarea.fill("tes");
    await page.getByRole("button", { name: /^Prediksi$/i }).click();

    await expect(
      page.getByText("Teks ulasan tidak memenuhi syarat minimal.")
    ).toBeVisible();

    mode = "network_down";
    await textarea.fill("Ulasan kedua saat backend tidak aktif.");
    await page.getByRole("button", { name: /^Prediksi$/i }).click();

    await expect(page.getByText("Prediksi gagal dijalankan")).toBeVisible();
  });

  test("renders cleanly at 360px viewport without horizontal overflow or console errors", async ({
    page,
  }) => {
    await mockDefaultHealth(page);
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];

    page.on("console", (msg) => {
      if (msg.type() === "error") {
        consoleErrors.push(msg.text());
      }
    });
    page.on("pageerror", (err) => {
      pageErrors.push(String(err));
    });

    await page.setViewportSize({ width: 360, height: 800 });
    for (const routePath of ["/", "/rekap", "/tentang"]) {
      await page.goto(routePath, { waitUntil: "networkidle" });
      const dims = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      expect(dims.scrollWidth).toBeLessThanOrEqual(dims.innerWidth);
    }

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});
