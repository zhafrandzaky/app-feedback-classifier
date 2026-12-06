import type { PredictionItem } from "@/lib/api-types";
import { formatInteger, formatPercent } from "@/lib/format";
import { LABEL_META, LABELS, type Label } from "@/lib/labels";

export interface CategoryCountRow {
  label: Label;
  primaryCount: number;
  secondaryCount: number;
  totalCount: number;
  endLabel: string;
  primaryEndLabel: string;
  secondaryEndLabel: string;
  color: string;
}

/**
 * Menghitung jumlah prediksi per kategori dari daftar hasil, dengan opsi menyertakan label kedua.
 */
export function computeCategoryCounts(
  items: ReadonlyArray<PredictionItem>,
  includeSecondLabel: boolean
): CategoryCountRow[] {
  const primaryMap = new Map<Label, number>();
  const secondaryMap = new Map<Label, number>();

  for (const label of LABELS) {
    primaryMap.set(label, 0);
    secondaryMap.set(label, 0);
  }

  for (const item of items) {
    primaryMap.set(item.label, (primaryMap.get(item.label) ?? 0) + 1);
    if (includeSecondLabel && item.second_label) {
      const second = item.second_label.label;
      secondaryMap.set(second, (secondaryMap.get(second) ?? 0) + 1);
    }
  }

  const totalItems = items.length;
  return LABELS.map((label) => {
    const primaryCount = primaryMap.get(label) ?? 0;
    const secondaryCount = includeSecondLabel
      ? (secondaryMap.get(label) ?? 0)
      : 0;
    const totalCount = primaryCount + secondaryCount;
    const share = totalItems > 0 ? totalCount / totalItems : 0;
    const endLabel = `${formatInteger(totalCount)} (${formatPercent(share, 1)})`;
    return {
      label,
      primaryCount,
      secondaryCount,
      totalCount,
      endLabel,
      primaryEndLabel: !includeSecondLabel || secondaryCount === 0 ? endLabel : "",
      secondaryEndLabel: includeSecondLabel && secondaryCount > 0 ? endLabel : "",
      color: LABEL_META[label].colorVar,
    };
  }).sort((a, b) => b.totalCount - a.totalCount);
}
