"use client";

import * as React from "react";
import { BarChart3 } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { RecapItem } from "@/components/recap-provider";
import { formatInteger, formatPercent } from "@/lib/format";
import { LABEL_META, LABELS, type Label } from "@/lib/labels";

interface CategoryCountChartProps {
  items: RecapItem[];
  compact?: boolean;
  includeSecondLabel?: boolean;
}

interface CategoryDatum {
  label: Label;
  primaryCount: number;
  secondaryCount: number;
  totalCount: number;
  endLabel: string;
  primaryEndLabel: string;
  secondaryEndLabel: string;
  color: string;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: ReadonlyArray<{ payload: CategoryDatum }>;
  includeSecondLabel: boolean;
}

function CategoryCountTooltip({
  active,
  payload,
  includeSecondLabel,
}: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }
  const item = payload[0].payload;
  return (
    <div className="rounded-[var(--radius-chip)] border border-border bg-surface px-3 py-2 text-xs text-text-primary shadow-sm">
      <div className="font-semibold">{item.label}</div>
      <div className="mt-1 space-y-0.5 font-mono text-text-secondary tabular-nums">
        <div>Label utama: {formatInteger(item.primaryCount)}</div>
        {includeSecondLabel && (
          <div>Label kedua: {formatInteger(item.secondaryCount)}</div>
        )}
        <div>Total: {item.endLabel}</div>
      </div>
    </div>
  );
}

export function CategoryCountChart({
  items,
  compact = false,
  includeSecondLabel = false,
}: CategoryCountChartProps) {
  const data = React.useMemo<CategoryDatum[]>(() => {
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
  }, [items, includeSecondLabel]);

  const heightClass = compact ? "h-[210px]" : "h-[256px]";

  if (items.length === 0) {
    return (
      <div
        className={`${heightClass} flex flex-col items-center justify-center gap-2 rounded-[var(--radius-chip)] border border-dashed border-border bg-surface-subtle/50 px-4 text-center`}
      >
        <BarChart3 className="size-6 text-text-muted" aria-hidden="true" />
        <p className="text-sm font-medium text-text-primary">
          Belum ada ulasan yang diprediksi
        </p>
        <p className="text-xs text-text-muted">
          Distribusi jumlah per kategori akan tampil setelah ada hasil prediksi pada sesi ini.
        </p>
      </div>
    );
  }

  const maxCount = Math.max(1, ...data.map((entry) => entry.totalCount));
  const hasAnySecondary =
    includeSecondLabel && data.some((entry) => entry.secondaryCount > 0);
  const ariaSummary = data
    .map((entry) => `${entry.label} ${entry.endLabel}`)
    .join(", ");

  return (
    <div className="space-y-3">
      {includeSecondLabel && (
        <div className="flex flex-wrap items-center gap-4 text-xs text-text-secondary">
          <div className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="inline-block h-3 w-4 rounded-[3px] bg-text-secondary"
            />
            <span>Label utama (warna penuh)</span>
          </div>
          <div className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="inline-block h-3 w-4 rounded-[3px] border border-text-secondary/55 bg-text-secondary/45"
            />
            <span>Label kedua (opasitas 45%)</span>
          </div>
        </div>
      )}

      <div
        role="img"
        aria-label={`Jumlah ulasan per kategori: ${ariaSummary}`}
        className={`${heightClass} w-full min-w-0`}
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            layout="vertical"
            margin={{ top: 4, right: 100, left: 4, bottom: 4 }}
          >
            <CartesianGrid
              horizontal={false}
              stroke="var(--border-token)"
              strokeDasharray="3 3"
            />
            <XAxis
              type="number"
              domain={[0, Math.ceil(maxCount * 1.15)]}
              allowDecimals={false}
              tick={{ fill: "var(--text-muted)", fontSize: 12 }}
              axisLine={{ stroke: "var(--border-token)" }}
              tickLine={false}
            />
            <YAxis
              type="category"
              dataKey="label"
              width={148}
              interval={0}
              tick={{ fill: "var(--text-primary)", fontSize: 12 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              cursor={{ fill: "var(--surface-subtle)", fillOpacity: 0.6 }}
              content={
                <CategoryCountTooltip includeSecondLabel={includeSecondLabel} />
              }
            />
            <Bar
              dataKey="primaryCount"
              name="Label utama"
              stackId="count"
              isAnimationActive={false}
              radius={hasAnySecondary ? [0, 0, 0, 0] : [0, 6, 6, 0]}
              barSize={compact ? 18 : 22}
            >
              {data.map((entry) => (
                <Cell key={`${entry.label}-primary`} fill={entry.color} />
              ))}
              <LabelList
                dataKey="primaryEndLabel"
                position="right"
                style={{
                  fill: "var(--text-primary)",
                  fontSize: 12,
                  fontFamily: "var(--font-mono)",
                  fontVariantNumeric: "tabular-nums",
                }}
              />
            </Bar>
            {includeSecondLabel && (
              <Bar
                dataKey="secondaryCount"
                name="Label kedua"
                stackId="count"
                isAnimationActive={false}
                radius={[0, 6, 6, 0]}
                barSize={compact ? 18 : 22}
              >
                {data.map((entry) => (
                  <Cell
                    key={`${entry.label}-secondary`}
                    fill={entry.color}
                    fillOpacity={0.45}
                  />
                ))}
                <LabelList
                  dataKey="secondaryEndLabel"
                  position="right"
                  style={{
                    fill: "var(--text-primary)",
                    fontSize: 12,
                    fontFamily: "var(--font-mono)",
                    fontVariantNumeric: "tabular-nums",
                  }}
                />
              </Bar>
            )}
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="sr-only">
        <table>
          <caption>Jumlah ulasan per kategori</caption>
          <thead>
            <tr>
              <th>Kategori</th>
              <th>Label utama</th>
              {includeSecondLabel && <th>Label kedua</th>}
              <th>Total</th>
            </tr>
          </thead>
          <tbody>
            {data.map((row) => (
              <tr key={row.label}>
                <td>{row.label}</td>
                <td>{row.primaryCount}</td>
                {includeSecondLabel && <td>{row.secondaryCount}</td>}
                <td>{row.endLabel}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
