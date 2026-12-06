"use client";

import * as React from "react";
import { BarChart3 } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { RecapItem } from "@/components/recap-provider";
import { formatInteger } from "@/lib/format";

interface ConfidenceHistogramChartProps {
  items: RecapItem[];
}

interface HistogramBin {
  range: string;
  count: number;
  countText: string;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: ReadonlyArray<{ payload: HistogramBin }>;
}

function HistogramTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }
  const bin = payload[0].payload;
  return (
    <div className="rounded-[var(--radius-chip)] border border-border bg-surface px-3 py-2 text-xs text-text-primary shadow-sm">
      <div className="font-semibold">Rentang {bin.range}</div>
      <div className="mt-0.5 font-mono text-text-secondary tabular-nums">
        Jumlah: {bin.countText} ulasan
      </div>
    </div>
  );
}

const BIN_DEFINITIONS = [
  { range: "< 50%", test: (p: number) => p < 0.5 },
  { range: "50-70%", test: (p: number) => p >= 0.5 && p < 0.7 },
  { range: "70-90%", test: (p: number) => p >= 0.7 && p < 0.9 },
  { range: "90-95%", test: (p: number) => p >= 0.9 && p < 0.95 },
  { range: "95-100%", test: (p: number) => p >= 0.95 },
] as const;

export function ConfidenceHistogramChart({
  items,
}: ConfidenceHistogramChartProps) {
  const data = React.useMemo<HistogramBin[]>(() => {
    const counts = BIN_DEFINITIONS.map(() => 0);
    for (const item of items) {
      const idx = BIN_DEFINITIONS.findIndex((bin) => bin.test(item.confidence));
      if (idx >= 0) {
        counts[idx] += 1;
      }
    }
    return BIN_DEFINITIONS.map((bin, idx) => ({
      range: bin.range,
      count: counts[idx],
      countText: formatInteger(counts[idx]),
    }));
  }, [items]);

  if (items.length === 0) {
    return (
      <div className="flex h-[240px] flex-col items-center justify-center gap-2 rounded-[var(--radius-chip)] border border-dashed border-border bg-surface-subtle/50 px-4 text-center">
        <BarChart3 className="size-6 text-text-muted" aria-hidden="true" />
        <p className="text-sm font-medium text-text-primary">
          Belum ada ulasan yang diprediksi
        </p>
        <p className="text-xs text-text-muted">
          Sebaran tingkat keyakinan akan tampil setelah ada hasil prediksi pada sesi ini.
        </p>
      </div>
    );
  }

  const maxCount = Math.max(1, ...data.map((bin) => bin.count));
  const ariaSummary = data
    .map((bin) => `${bin.range} ${bin.countText} ulasan`)
    .join(", ");

  return (
    <div className="space-y-2">
      <div
        role="img"
        aria-label={`Sebaran tingkat keyakinan: ${ariaSummary}`}
        className="h-[240px] w-full min-w-0"
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            margin={{ top: 20, right: 12, left: 0, bottom: 4 }}
          >
            <CartesianGrid
              vertical={false}
              stroke="var(--border-token)"
              strokeDasharray="3 3"
            />
            <XAxis
              dataKey="range"
              interval={0}
              tick={{ fill: "var(--text-primary)", fontSize: 11 }}
              axisLine={{ stroke: "var(--border-token)" }}
              tickLine={false}
            />
            <YAxis
              width={32}
              allowDecimals={false}
              domain={[0, Math.ceil(maxCount * 1.18)]}
              tick={{ fill: "var(--text-muted)", fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              cursor={{ fill: "var(--surface-subtle)", fillOpacity: 0.6 }}
              content={<HistogramTooltip />}
            />
            <Bar
              dataKey="count"
              fill="var(--primary)"
              radius={[6, 6, 0, 0]}
              barSize={38}
            >
              <LabelList
                dataKey="countText"
                position="top"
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
          <caption>Sebaran tingkat keyakinan</caption>
          <thead>
            <tr>
              <th>Rentang keyakinan</th>
              <th>Jumlah ulasan</th>
            </tr>
          </thead>
          <tbody>
            {data.map((bin) => (
              <tr key={bin.range}>
                <td>{bin.range}</td>
                <td>{bin.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
