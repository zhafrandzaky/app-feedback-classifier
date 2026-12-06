"use client";

import * as React from "react";
import Link from "next/link";
import {
  BarChart3,
  Download,
  History,
  Layers,
  Trash2,
  TrendingUp,
} from "lucide-react";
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
import { Button, buttonVariants } from "@/components/ui/button";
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
import { cn } from "@/lib/utils";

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
      <Card>
        <CardContent className="flex min-h-[280px] flex-col items-center justify-center gap-4 py-10 text-center">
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
          <Link
            href="/"
            className={cn(
              buttonVariants({ variant: "default" }),
              "rounded-[var(--radius-chip)] px-4"
            )}
          >
            Buka halaman Klasifikasi
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="min-w-0 space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="h-full justify-between">
          <CardHeader>
            <CardDescription className="text-xs font-medium text-text-muted">
              Total ulasan
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-1">
            <div className="font-mono text-2xl font-semibold text-text-primary tabular-nums">
              {formatInteger(summary.total)}
            </div>
            <div className="text-xs text-text-secondary">
              Tersimpan di sesi lokal
            </div>
          </CardContent>
        </Card>

        <Card className="h-full justify-between">
          <CardHeader>
            <CardDescription className="text-xs font-medium text-text-muted">
              Kategori terbanyak
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-1.5">
            <LabelChip label={summary.topLabel} size="sm" />
            <div className="font-mono text-xs text-text-secondary tabular-nums">
              {formatInteger(summary.topCount)} ulasan
            </div>
          </CardContent>
        </Card>

        <Card className="h-full justify-between">
          <CardHeader>
            <CardDescription className="text-xs font-medium text-text-muted">
              Rata-rata keyakinan
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-1">
            <div className="font-mono text-2xl font-semibold text-text-primary tabular-nums">
              {formatPercent(summary.averageConfidence, 1)}
            </div>
            <div className="text-xs text-text-secondary">
              Seluruh kategori utama
            </div>
          </CardContent>
        </Card>

        <Card className="h-full justify-between">
          <CardHeader>
            <CardDescription className="text-xs font-medium text-text-muted">
              Ulasan dengan label kedua
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-1">
            <div className="font-mono text-2xl font-semibold text-text-primary tabular-nums">
              {formatInteger(summary.secondLabelCount)}
            </div>
            <div className="font-mono text-xs text-text-secondary tabular-nums">
              Ambang minimal 30,0%
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <CardTitle>
              <BarChart3 className="size-4 text-brand-accent" aria-hidden="true" />
              <span>Jumlah ulasan per kategori</span>
            </CardTitle>
            <CardDescription>
              Diurutkan dari jumlah terbanyak.
            </CardDescription>
          </div>
          <label
            htmlFor="include-second-label-switch"
            className="flex cursor-pointer items-center gap-2 text-sm text-text-primary"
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
          <Card className="h-full">
            <CardHeader>
              <CardTitle>
                <Layers className="size-4 text-brand-accent" aria-hidden="true" />
                <span>Komposisi kategori per aplikasi</span>
              </CardTitle>
              <CardDescription>
                Persentase distribusi kategori untuk setiap aplikasi e-wallet pada kolom app.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <AppCompositionChart items={items} />
            </CardContent>
          </Card>
        )}

        <Card className="h-full">
          <CardHeader>
            <CardTitle>
              <TrendingUp className="size-4 text-brand-accent" aria-hidden="true" />
              <span>Sebaran keyakinan</span>
            </CardTitle>
            <CardDescription>
              Distribusi tingkat keyakinan prediksi ke lima rentang persentase.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ConfidenceHistogramChart items={items} />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <CardTitle>
              <History className="size-4 text-brand-accent" aria-hidden="true" />
              <span>Riwayat prediksi sesi</span>
            </CardTitle>
            <CardDescription>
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
            >
              <Download className="size-4" aria-hidden="true" />
              <span>Unduh rekap (CSV)</span>
            </Button>

            <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
              <DialogTrigger
                render={<Button type="button" variant="destructive" size="sm" />}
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
                    render={<Button type="button" variant="outline" />}
                  >
                    Batal
                  </DialogClose>
                  <Button
                    type="button"
                    variant="destructive"
                    onClick={handleDeleteAll}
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
