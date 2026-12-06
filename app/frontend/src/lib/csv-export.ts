import Papa from "papaparse";
import type { PredictionItem } from "@/lib/api-types";
import { LABELS, type Label } from "@/lib/labels";

export interface ExportablePrediction extends PredictionItem {
  app?: string;
}

function getLabelProbability(
  item: PredictionItem,
  targetLabel: Label
): string {
  const match = item.probabilities.find((entry) => entry.label === targetLabel);
  return match ? match.probability.toFixed(4) : "0.0000";
}

export function buildPredictionsCsv(items: ExportablePrediction[]): string {
  const rows = items.map((item) => {
    const base: Record<string, string> = {
      text: item.text,
      label: item.label,
      confidence: item.confidence.toFixed(4),
      second_label: item.second_label ? item.second_label.label : "",
      app: item.app ?? "",
    };
    for (const label of LABELS) {
      base[`prob_${label}`] = getLabelProbability(item, label);
    }
    return base;
  });

  const columns = [
    "text",
    "label",
    "confidence",
    "second_label",
    "app",
    ...LABELS.map((label) => `prob_${label}`),
  ];

  return Papa.unparse(rows, { columns });
}

export function downloadPredictionsCsv(
  items: ExportablePrediction[],
  filename: string
): void {
  const csv = buildPredictionsCsv(items);
  const blob = new Blob([`\uFEFF${csv}`], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
