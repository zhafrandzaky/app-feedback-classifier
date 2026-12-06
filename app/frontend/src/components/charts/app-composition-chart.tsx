"use client";

import * as React from "react";
import { BarChart3 } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { RecapItem } from "@/components/recap-provider";
import { formatInteger, formatPercent } from "@/lib/format";
import { LABEL_META, LABELS, type Label } from "@/lib/labels";

interface AppCompositionChartProps {
  items: RecapItem[];
}

const EWALLET_APPS = ["DANA", "GoPay", "OVO", "ShopeePay"] as const;
type EwalletApp = (typeof EWALLET_APPS)[number];

const APP_LOOKUP = new Map<string, EwalletApp>([
  ["dana", "DANA"],
  ["gopay", "GoPay"],
  ["ovo", "OVO"],
  ["shopeepay", "ShopeePay"],
]);

interface AppCompositionDatum {
  app: EwalletApp;
  total: number;
  "Permintaan Fitur": number;
  "Bug Aplikasi": number;
  "Desain Antarmuka": number;
  "Performa Aplikasi": number;
  "Keamanan Aplikasi": number;
  counts: Record<Label, number>;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: ReadonlyArray<{ payload: AppCompositionDatum }>;
}

function AppCompositionTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }
  const row = payload[0].payload;
  return (
    <div className="rounded-[var(--radius-chip)] border border-border bg-surface px-3 py-2 text-xs text-text-primary shadow-sm">
      <div className="font-semibold">
        {row.app} ({formatInteger(row.total)} ulasan)
      </div>
      <div className="mt-1 space-y-0.5 font-mono text-text-secondary tabular-nums">
        {LABELS.map((label) => (
          <div key={label} className="flex items-center justify-between gap-4">
            <span>{label}</span>
            <span>
              {formatInteger(row.counts[label])} ({row[label].toFixed(1).replace(".", ",")}%)
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function hasRecognizedAppData(items: RecapItem[]): boolean {
  return items.some(
    (item) => item.app && APP_LOOKUP.has(item.app.trim().toLowerCase())
  );
}

export function AppCompositionChart({ items }: AppCompositionChartProps) {
  const data = React.useMemo<AppCompositionDatum[]>(() => {
    const grouped = new Map<EwalletApp, Record<Label, number>>();

    for (const item of items) {
      if (!item.app) {
        continue;
      }
      const normalized = APP_LOOKUP.get(item.app.trim().toLowerCase());
      if (!normalized) {
        continue;
      }
      let counts = grouped.get(normalized);
      if (!counts) {
        counts = {
          "Permintaan Fitur": 0,
          "Bug Aplikasi": 0,
          "Desain Antarmuka": 0,
          "Performa Aplikasi": 0,
          "Keamanan Aplikasi": 0,
        };
        grouped.set(normalized, counts);
      }
      counts[item.label] += 1;
    }

    const rows: AppCompositionDatum[] = [];
    for (const app of EWALLET_APPS) {
      const counts = grouped.get(app);
      if (!counts) {
        continue;
      }
      const total = LABELS.reduce((acc, label) => acc + counts[label], 0);
      if (total === 0) {
        continue;
      }
      rows.push({
        app,
        total,
        "Permintaan Fitur": Number(((counts["Permintaan Fitur"] / total) * 100).toFixed(1)),
        "Bug Aplikasi": Number(((counts["Bug Aplikasi"] / total) * 100).toFixed(1)),
        "Desain Antarmuka": Number(((counts["Desain Antarmuka"] / total) * 100).toFixed(1)),
        "Performa Aplikasi": Number(((counts["Performa Aplikasi"] / total) * 100).toFixed(1)),
        "Keamanan Aplikasi": Number(((counts["Keamanan Aplikasi"] / total) * 100).toFixed(1)),
        counts,
      });
    }

    return rows;
  }, [items]);

  if (data.length === 0) {
    return (
      <div className="flex h-[200px] flex-col items-center justify-center gap-2 rounded-[var(--radius-chip)] border border-dashed border-border bg-surface-subtle/50 px-4 text-center">
        <BarChart3 className="size-6 text-text-muted" aria-hidden="true" />
        <p className="text-sm font-medium text-text-primary">
          Belum ada data aplikasi e-wallet
        </p>
        <p className="text-xs text-text-muted">
          Unggah berkas CSV dengan kolom app (DANA, GoPay, OVO, ShopeePay) untuk melihat komposisi.
        </p>
      </div>
    );
  }

  const ariaSummary = data
    .map((row) => `${row.app} (${formatInteger(row.total)} ulasan)`)
    .join(", ");

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-3 text-xs text-text-secondary">
        {LABELS.map((label) => {
          const meta = LABEL_META[label];
          const Icon = meta.icon;
          return (
            <div key={label} className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                style={{ backgroundColor: meta.colorVar }}
                className="size-3 rounded-[2px]"
              />
              <Icon className="size-3.5" aria-hidden="true" />
              <span>{label}</span>
            </div>
          );
        })}
      </div>

      <div
        role="img"
        aria-label={`Komposisi kategori per aplikasi: ${ariaSummary}`}
        style={{ height: `${Math.max(168, data.length * 48 + 40)}px` }}
        className="w-full min-w-0"
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            layout="vertical"
            margin={{ top: 4, right: 16, left: 4, bottom: 4 }}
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
              dataKey="app"
              width={96}
              interval={0}
              tick={{ fill: "var(--text-primary)", fontSize: 12 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              cursor={{ fill: "var(--surface-subtle)", fillOpacity: 0.6 }}
              content={<AppCompositionTooltip />}
            />
            {LABELS.map((label) => (
              <Bar
                key={label}
                dataKey={label}
                stackId="app"
                fill={LABEL_META[label].colorVar}
                barSize={24}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="sr-only">
        <table>
          <caption>Komposisi kategori per aplikasi</caption>
          <thead>
            <tr>
              <th>Aplikasi</th>
              {LABELS.map((label) => (
                <th key={label}>{label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((row) => (
              <tr key={row.app}>
                <td>{row.app}</td>
                {LABELS.map((label) => (
                  <td key={label}>
                    {row.counts[label]} ({formatPercent(row.counts[label] / row.total, 1)})
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
