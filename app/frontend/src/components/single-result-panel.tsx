"use client";

import {
  AlertCircle,
  ChevronDown,
  CircleHelp,
  Info,
  MessageSquareText,
} from "lucide-react";
import { ConfidenceBarChart } from "@/components/charts/confidence-bar-chart";
import { LabelChip } from "@/components/label-chip";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { PredictResponse } from "@/lib/api-types";
import { formatPercent, formatPercentWords } from "@/lib/format";
import { LABEL_META } from "@/lib/labels";

interface SingleResultPanelProps {
  result: PredictResponse | null;
  loading: boolean;
  waitingForServer: boolean;
  errorMessage: string | null;
}

export function SingleResultPanel({
  result,
  loading,
  waitingForServer,
  errorMessage,
}: SingleResultPanelProps) {
  if (loading) {
    return (
      <Card>
        <CardContent className="grid min-h-[320px] gap-6 md:grid-cols-12">
          <div className="space-y-4 md:col-span-5">
            <div className="flex items-center justify-between gap-2">
              <Skeleton className="h-7 w-40" />
              <Skeleton className="h-8 w-24" />
            </div>
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-4/5" />
            {waitingForServer && (
              <p className="text-xs text-text-muted">
                Menunggu server model siap sebelum menjalankan prediksi...
              </p>
            )}
            <Skeleton className="h-10 w-full" />
          </div>
          <div className="md:col-span-7">
            <Skeleton className="h-[280px] w-full" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (errorMessage) {
    return (
      <Card role="alert">
        <CardContent className="flex min-h-[320px] items-center justify-center">
          <div
            style={{
              backgroundColor: "var(--status-danger-bg)",
              color: "var(--status-danger-fg)",
            }}
            className="flex w-full max-w-xl items-start gap-2.5 rounded-[var(--radius-chip)] border border-border px-4 py-3 text-sm"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <div className="space-y-1">
              <p className="font-semibold">Prediksi gagal dijalankan</p>
              <p>{errorMessage}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!result) {
    return (
      <Card>
        <CardContent className="flex min-h-[320px] flex-col items-center justify-center gap-3 text-center">
          <div className="inline-flex size-12 items-center justify-center rounded-[var(--radius-panel)] bg-surface-subtle text-text-muted">
            <MessageSquareText className="size-6" aria-hidden="true" />
          </div>
          <div className="max-w-sm space-y-1">
            <p className="text-sm font-semibold text-text-primary">
              Hasil klasifikasi akan tampil di sini
            </p>
            <p className="text-sm text-text-muted">
              Tempel ulasan lalu tekan Prediksi untuk melihat kategorinya.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const primaryMeta = LABEL_META[result.label];
  const sortedProbs = [...result.probabilities].sort(
    (a, b) => b.probability - a.probability
  );
  const topOneLabel = sortedProbs[0]?.label ?? result.label;
  const topTwoLabel = sortedProbs[1]?.label ?? result.label;

  const secondMeta = result.second_label
    ? LABEL_META[result.second_label.label]
    : null;
  const SecondIcon = secondMeta?.icon;

  return (
    <Card className="transition-opacity duration-200">
      <CardContent className="grid min-h-[320px] gap-6 md:grid-cols-12">
        <div className="flex flex-col justify-between gap-4 md:col-span-5 md:border-r md:border-border/70 md:pr-6">
          <div className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1.5">
                <div className="text-xs font-medium text-text-muted">
                  Kategori utama
                </div>
                <LabelChip label={result.label} size="md" />
              </div>
              <div className="text-left sm:text-right">
                <div className="text-xs font-medium text-text-muted">
                  Tingkat keyakinan
                </div>
                <div
                  aria-label={`Tingkat keyakinan ${formatPercentWords(result.confidence, 1)}`}
                  className="font-mono text-2xl font-semibold text-text-primary tabular-nums"
                >
                  {formatPercent(result.confidence, 1)}
                </div>
              </div>
            </div>

            <p className="text-sm leading-relaxed text-text-secondary">
              {primaryMeta.description}
            </p>

            {result.second_label && secondMeta && SecondIcon && (
              <div className="flex flex-wrap items-center gap-2">
                <span
                  style={{
                    backgroundColor: secondMeta.softVar,
                    color: secondMeta.fgVar,
                    borderColor: `color-mix(in srgb, ${secondMeta.colorVar} 30%, transparent)`,
                  }}
                  className="inline-flex items-center gap-1.5 rounded-[var(--radius-chip)] border px-2.5 py-1 text-xs font-medium"
                >
                  <SecondIcon className="size-3.5 shrink-0" aria-hidden="true" />
                  <span
                    aria-label={`Juga terkait ${result.second_label.label} ${formatPercentWords(result.second_label.probability, 1)}`}
                  >
                    Juga terkait: {result.second_label.label}{" "}
                    <span className="font-mono tabular-nums">
                      {formatPercent(result.second_label.probability, 1)}
                    </span>
                  </span>
                </span>

                <Tooltip>
                  <TooltipTrigger
                    render={
                      <button
                        type="button"
                        aria-label="Penjelasan ambang label kedua"
                        className="inline-flex size-6 items-center justify-center rounded-[var(--radius-chip)] text-text-muted hover:bg-surface-subtle hover:text-text-primary"
                      />
                    }
                  >
                    <Info className="size-3.5" aria-hidden="true" />
                  </TooltipTrigger>
                  <TooltipContent>
                    Probabilitas label kedua di atas 30 persen. Ulasan ini kemungkinan menyentuh dua kategori.
                  </TooltipContent>
                </Tooltip>
              </div>
            )}

            {result.low_confidence && (
              <div
                role="status"
                className="flex items-start gap-2 rounded-[var(--radius-chip)] border border-border bg-surface-subtle px-3 py-2 text-xs text-text-secondary"
              >
                <CircleHelp className="mt-0.5 size-4 shrink-0 text-text-primary" aria-hidden="true" />
                <span>
                  Model kurang yakin. Dua kategori teratas: {topOneLabel} dan{" "}
                  {topTwoLabel}.
                </span>
              </div>
            )}
          </div>

          <details className="group rounded-[var(--radius-chip)] border border-border bg-surface-subtle/50 px-3 py-2">
            <summary className="flex cursor-pointer list-none items-center justify-between text-xs font-medium text-text-primary">
              <span>Teks yang dibaca model</span>
              <ChevronDown
                className="size-4 text-text-muted transition-transform group-open:rotate-180"
                aria-hidden="true"
              />
            </summary>
            <div className="mt-2 space-y-2 border-t border-border/70 pt-2 text-xs text-text-secondary">
              <p className="font-mono break-words">{result.clean_text}</p>
              {result.truncated && (
                <p
                  style={{ color: "var(--status-warning-fg)" }}
                  className="font-medium"
                >
                  Catatan: ulasan melebihi 128 token sehingga dipotong pada bagian akhir oleh model.
                </p>
              )}
              <p className="font-mono text-text-muted tabular-nums">
                Waktu proses API: {result.elapsed_ms.toLocaleString("id-ID")} ms
              </p>
            </div>
          </details>
        </div>

        <div className="flex flex-col justify-center md:col-span-7">
          <ConfidenceBarChart probabilities={result.probabilities} />
        </div>
      </CardContent>
    </Card>
  );
}
