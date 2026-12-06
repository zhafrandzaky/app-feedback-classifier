"use client";

import * as React from "react";
import Link from "next/link";
import { BarChart3, Download, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  AppCompositionChart,
  hasRecognizedAppData,
} from "@/components/charts/app-composition-chart";
import { CategoryCountChart } from "@/components/charts/category-count-chart";
import { ConfidenceHistogramChart } from "@/components/charts/confidence-histogram-chart";
import { LabelChip } from "@/components/label-chip";
import { useRecap } from "@/components/recap-provider";
import { ResultsTable } from "@/components/results-table";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { downloadPredictionsCsv } from "@/lib/csv-export";
import { formatInteger, formatPercent } from "@/lib/format";
import { LABELS, type Label } from "@/lib/labels";

export function RecapDashboard() {
  const { items, clearRecap } = useRecap();
  const [includeSecondLabel, setIncludeSecondLabel] = React.useState(false);
  const [confirmOpen, setConfirmOpen] = React.useState(false);

  const summary = React.useMemo(() => {
    const counts = new Map<Label, number>();
    for (const label of LABELS) {
      counts.set(label, 0);
    }

    let confidenceSum = 0;
    let secondLabelCount = 0;

    for (const item of items) {
      counts.set(item.label, (counts.get(item.label) ?? 0) + 1);
      confidenceSum += item.confidence;
      if (item.second_label) {
        secondLabelCount += 1;
      }
    }

    let topLabel: Label = LABELS[0];
    let topCount = -1;
    for (const label of LABELS) {
      const c = counts.get(label) ?? 0;
      if (c > topCount) {
        topCount = c;
        topLabel = label;
      }
    }

    const averageConfidence = items.length > 0 ? confidenceSum / items.length : 0;

    return {
      total: items.length,
      topLabel,
      topCount,
      averageConfidence,
      secondLabelCount,
    };
  }, [items]);

  const showAppComposition = React.useMemo(
    () => hasRecognizedAppData(items),
    [items]
  );

  const handleDeleteAll = () => {
    clearRecap();
    setConfirmOpen(false);
    toast.success("Rekap sesi telah dihapus.");
  };

  if (items.length === 0) {
    return (
      <Card className="rounded-[var(--radius-panel)] border-border bg-surface shadow-none">
        <CardContent className="flex flex-col items-center justify-center gap-4 py-14 text-center">
          <div className="inline-flex size-12 items-center justify-center rounded-[var(--radius-panel)] bg-surface-subtle text-text-muted">
            <BarChart3 className="size-6" aria-hidden="true" />
          </div>
          <div className="max-w-md space-y-1">
            <p className="text-base font-semibold text-text-primary">
              Belum ada data rekap
            </p>
            <p className="text-sm text-text-secondary">
              Belum ada ulasan yang diprediksi. Mulai dari halaman Klasifikasi.
            </p>
          </div>
          <Button
            render={<Link href="/" />}
            className="rounded-[var(--radius-chip)] bg-primary px-4 text-primary-foreground hover:bg-[var(--brand-accent-hover)]"
          >
            Buka halaman Klasifikasi
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="rounded-[var(--radius-panel)] border-border bg-surface shadow-none">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs text-text-muted">
              Total ulasan
            </CardDescription>
            <CardTitle className="font-mono text-2xl font-semibold text-text-primary tabular-nums">
              {formatInteger(summary.total)}
            </CardTitle>
          </CardHeader>
        </Card>

        <Card className="rounded-[var(--radius-panel)] border-border bg-surface shadow-none">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs text-text-muted">
              Kategori terbanyak
            </CardDescription>
            <div className="pt-1">
              <LabelChip label={summary.topLabel} size="sm" />
            </div>
          </CardHeader>
          <CardContent className="pt-0 font-mono text-xs text-text-secondary tabular-nums">
            {formatInteger(summary.topCount)} ulasan
          </CardContent>
        </Card>

        <Card className="rounded-[var(--radius-panel)] border-border bg-surface shadow-none">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs text-text-muted">
              Rata-rata keyakinan
            </CardDescription>
            <CardTitle className="font-mono text-2xl font-semibold text-text-primary tabular-nums">
              {formatPercent(summary.averageConfidence, 1)}
            </CardTitle>
          </CardHeader>
        </Card>

        <Card className="rounded-[var(--radius-panel)] border-border bg-surface shadow-none">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs text-text-muted">
              Ulasan dengan label kedua
            </CardDescription>
            <CardTitle className="font-mono text-2xl font-semibold text-text-primary tabular-nums">
              {formatInteger(summary.secondLabelCount)}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Card className="rounded-[var(--radius-panel)] border-border bg-surface shadow-none">
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-0.5">
            <CardTitle className="text-base font-semibold text-text-primary">
              Jumlah ulasan per kategori
            </CardTitle>
            <CardDescription className="text-xs text-text-secondary">
              Diurutkan dari jumlah terbanyak.
            </CardDescription>
          </div>
          <label
            htmlFor="include-second-label-switch"
            className="flex cursor-pointer items-center gap-2.5 text-sm text-text-primary"
          >
            <Switch
              id="include-second-label-switch"
              checked={includeSecondLabel}
              onCheckedChange={(checked) => setIncludeSecondLabel(checked)}
            />
            <span>Hitung juga label kedua</span>
          </label>
        </CardHeader>
        <CardContent className="space-y-3">
          <CategoryCountChart
            items={items}
            includeSecondLabel={includeSecondLabel}
          />
          <p className="text-xs text-text-muted">
            Jika aktif, total hitungan dapat melebihi jumlah ulasan.
          </p>
        </CardContent>
      </Card>

      <div
        className={`grid gap-6 ${
          showAppComposition ? "lg:grid-cols-2" : "grid-cols-1"
        }`}
      >
        {showAppComposition && (
          <Card className="rounded-[var(--radius-panel)] border-border bg-surface shadow-none">
            <CardHeader>
              <CardTitle className="text-base font-semibold text-text-primary">
                Komposisi kategori per aplikasi
              </CardTitle>
              <CardDescription className="text-xs text-text-secondary">
                Persentase distribusi kategori untuk setiap aplikasi e-wallet pada kolom app.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <AppCompositionChart items={items} />
            </CardContent>
          </Card>
        )}

        <Card className="rounded-[var(--radius-panel)] border-border bg-surface shadow-none">
          <CardHeader>
            <CardTitle className="text-base font-semibold text-text-primary">
              Sebaran keyakinan
            </CardTitle>
            <CardDescription className="text-xs text-text-secondary">
              Distribusi tingkat keyakinan prediksi ke lima rentang persentase.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ConfidenceHistogramChart items={items} />
          </CardContent>
        </Card>
      </div>

      <Card className="rounded-[var(--radius-panel)] border-border bg-surface shadow-none">
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-0.5">
            <CardTitle className="text-base font-semibold text-text-primary">
              Riwayat prediksi sesi
            </CardTitle>
            <CardDescription className="text-xs text-text-secondary">
              Disimpan lokal di browser (maksimal 2.000 ulasan) dan tidak dikirim ke server.
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                downloadPredictionsCsv(items, "rekap-klasifikasi-ulasan.csv")
              }
              className="rounded-[var(--radius-chip)]"
            >
              <Download className="size-4" aria-hidden="true" />
              <span>Unduh rekap (CSV)</span>
            </Button>

            <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
              <DialogTrigger
                render={
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    className="rounded-[var(--radius-chip)]"
                  />
                }
              >
                <Trash2 className="size-4" aria-hidden="true" />
                <span>Hapus rekap</span>
              </DialogTrigger>
              <DialogContent className="rounded-[var(--radius-panel)] border-border bg-surface">
                <DialogHeader>
                  <DialogTitle>Hapus seluruh rekap sesi?</DialogTitle>
                  <DialogDescription>
                    Tindakan ini akan menghapus {formatInteger(items.length)}{" "}
                    ulasan yang tersimpan di penyimpanan lokal browser dan tidak dapat dibatalkan.
                  </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                  <DialogClose
                    render={
                      <Button
                        type="button"
                        variant="outline"
                        className="rounded-[var(--radius-chip)]"
                      />
                    }
                  >
                    Batal
                  </DialogClose>
                  <Button
                    type="button"
                    variant="destructive"
                    onClick={handleDeleteAll}
                    className="rounded-[var(--radius-chip)]"
                  >
                    Hapus seluruhnya
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        <CardContent>
          <ResultsTable rows={[...items].reverse()} />
        </CardContent>
      </Card>
    </div>
  );
}
