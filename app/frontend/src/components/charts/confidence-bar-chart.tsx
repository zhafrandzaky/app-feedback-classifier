"use client";

import * as React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { LabelProbability } from "@/lib/api-types";
import { formatPercent } from "@/lib/format";
import { LABEL_META, type Label } from "@/lib/labels";

interface ConfidenceBarChartProps {
  probabilities: LabelProbability[];
}

interface ChartDatum {
  label: Label;
  percent: number;
  probability: number;
  formatted: string;
  color: string;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: ReadonlyArray<{ payload: ChartDatum }>;
}

function ConfidenceTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }
  const item = payload[0].payload;
  return (
    <div className="rounded-[var(--radius-chip)] border border-border bg-surface px-3 py-2 text-xs text-text-primary shadow-sm">
      <div className="font-semibold">{item.label}</div>
      <div className="mt-0.5 font-mono text-text-secondary tabular-nums">
        Tingkat keyakinan: {item.formatted}
      </div>
    </div>
  );
}

export function ConfidenceBarChart({ probabilities }: ConfidenceBarChartProps) {
  const data = React.useMemo<ChartDatum[]>(() => {
    return [...probabilities]
      .sort((a, b) => b.probability - a.probability)
      .map((entry) => ({
        label: entry.label,
        probability: entry.probability,
        percent: Number((entry.probability * 100).toFixed(1)),
        formatted: formatPercent(entry.probability, 1),
        color: LABEL_META[entry.label].colorVar,
      }));
  }, [probabilities]);

  const ariaSummary = data
    .map((item) => `${item.label} ${item.formatted}`)
    .join(", ");

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-sm font-semibold text-text-primary">
          Tingkat keyakinan per kategori
        </h3>
        <span className="inline-flex items-center gap-1.5 text-xs text-text-muted">
          <span
            aria-hidden="true"
            className="inline-block w-4 border-t-2 border-dashed border-text-secondary"
          />
          <span>Ambang label kedua (30%)</span>
        </span>
      </div>

      <div
        role="img"
        aria-label={`Grafik tingkat keyakinan per kategori: ${ariaSummary}`}
        className="h-[240px] w-full min-w-0"
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            layout="vertical"
            margin={{ top: 8, right: 56, left: 4, bottom: 4 }}
          >
            <CartesianGrid
              horizontal={false}
              stroke="var(--border-token)"
              strokeDasharray="3 3"
            />
            <XAxis
              type="number"
              domain={[0, 100]}
              tickFormatter={(value: number) => `${value}%`}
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
              content={<ConfidenceTooltip />}
            />
            <ReferenceLine
              x={30}
              stroke="var(--text-secondary)"
              strokeDasharray="4 4"
              strokeWidth={1.5}
            />
            <Bar dataKey="percent" radius={[0, 6, 6, 0]} barSize={22}>
              {data.map((entry) => (
                <Cell key={entry.label} fill={entry.color} />
              ))}
              <LabelList
                dataKey="formatted"
                position="right"
                style={{
                  fill: "var(--text-primary)",
                  fontSize: 12,
                  fontFamily: "var(--font-mono)",
                  fontVariantNumeric: "tabular-nums",
                }}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="sr-only">
        <table>
          <caption>Tingkat keyakinan per kategori</caption>
          <thead>
            <tr>
              <th>Kategori</th>
              <th>Tingkat keyakinan</th>
            </tr>
          </thead>
          <tbody>
            {data.map((row) => (
              <tr key={row.label}>
                <td>{row.label}</td>
                <td>{row.formatted}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
