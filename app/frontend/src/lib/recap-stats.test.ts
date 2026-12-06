import { describe, expect, it } from "vitest";
import type { PredictionItem } from "@/lib/api-types";
import { LABELS, type Label } from "@/lib/labels";
import { computeCategoryCounts } from "./recap-stats";

function makeItem(
  primary: Label,
  confidence: number,
  second?: { label: Label; probability: number }
): PredictionItem {
  return {
    text: "contoh ulasan",
    clean_text: "contoh ulasan",
    label: primary,
    confidence,
    probabilities: LABELS.map((label) => ({
      label,
      probability:
        label === primary
          ? confidence
          : second && label === second.label
            ? second.probability
            : 0.01,
    })),
    second_label: second ?? null,
    low_confidence: confidence < 0.5,
    truncated: false,
  };
}

describe("computeCategoryCounts", () => {
  const sampleItems: PredictionItem[] = [
    makeItem("Bug Aplikasi", 0.61, { label: "Performa Aplikasi", probability: 0.36 }),
    makeItem("Bug Aplikasi", 0.64, { label: "Desain Antarmuka", probability: 0.32 }),
    makeItem("Performa Aplikasi", 0.94),
    makeItem("Keamanan Aplikasi", 0.97),
  ];

  it("counts primary labels only when includeSecondLabel is false", () => {
    const rows = computeCategoryCounts(sampleItems, false);
    const byLabel = new Map(rows.map((row) => [row.label, row]));

    expect(byLabel.get("Bug Aplikasi")?.totalCount).toBe(2);
    expect(byLabel.get("Bug Aplikasi")?.secondaryCount).toBe(0);
    expect(byLabel.get("Bug Aplikasi")?.primaryEndLabel).toBe("2 (50,0%)");

    expect(byLabel.get("Performa Aplikasi")?.totalCount).toBe(1);
    expect(byLabel.get("Desain Antarmuka")?.totalCount).toBe(0);
    expect(byLabel.get("Keamanan Aplikasi")?.totalCount).toBe(1);
  });

  it("adds secondary counts and preserves end labels for primary-only and stacked categories", () => {
    const rows = computeCategoryCounts(sampleItems, true);
    const byLabel = new Map(rows.map((row) => [row.label, row]));

    const bug = byLabel.get("Bug Aplikasi");
    expect(bug?.primaryCount).toBe(2);
    expect(bug?.secondaryCount).toBe(0);
    expect(bug?.totalCount).toBe(2);
    expect(bug?.primaryEndLabel).toBe("2 (50,0%)");
    expect(bug?.secondaryEndLabel).toBe("");

    const performa = byLabel.get("Performa Aplikasi");
    expect(performa?.primaryCount).toBe(1);
    expect(performa?.secondaryCount).toBe(1);
    expect(performa?.totalCount).toBe(2);
    expect(performa?.primaryEndLabel).toBe("");
    expect(performa?.secondaryEndLabel).toBe("2 (50,0%)");

    const desain = byLabel.get("Desain Antarmuka");
    expect(desain?.primaryCount).toBe(0);
    expect(desain?.secondaryCount).toBe(1);
    expect(desain?.totalCount).toBe(1);
    expect(desain?.secondaryEndLabel).toBe("1 (25,0%)");

    const totalHits = rows.reduce((sum, row) => sum + row.totalCount, 0);
    expect(totalHits).toBe(6);
    expect(totalHits).toBeGreaterThan(sampleItems.length);
  });

  it("handles empty item lists cleanly", () => {
    const rows = computeCategoryCounts([], true);
    expect(rows).toHaveLength(LABELS.length);
    expect(rows.every((row) => row.totalCount === 0)).toBe(true);
    expect(rows.every((row) => row.endLabel === "0 (0,0%)")).toBe(true);
  });
});
