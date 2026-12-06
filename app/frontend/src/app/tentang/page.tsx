import { Info } from "lucide-react";
import { LabelChip } from "@/components/label-chip";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { HF_MODEL_URL } from "@/lib/config";
import { LABEL_META, LABELS } from "@/lib/labels";

export default function TentangPage() {
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold text-text-primary">
          Tentang model dan dataset
        </h1>
        <p className="max-w-2xl text-sm text-text-secondary">
          Informasi singkat mengenai arsitektur model IndoBERTweet, dataset ulasan e-wallet, serta definisi lima kategori klasifikasi.
        </p>
      </div>

      <Card className="rounded-[var(--radius-panel)] border-border bg-surface shadow-none">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base font-semibold text-text-primary">
            <Info className="size-4 text-brand-accent" aria-hidden="true" />
            <span>Ringkasan model inferensi</span>
          </CardTitle>
          <CardDescription className="text-sm text-text-secondary">
            Model IndoBERTweet base yang dilatih pada 27.261 ulasan aplikasi DANA, GoPay, OVO, dan ShopeePay (notebook 07 v2).
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 text-sm sm:grid-cols-3">
          <div className="rounded-[var(--radius-chip)] border border-border bg-surface-subtle/50 p-3">
            <div className="text-xs text-text-muted">Repositori model</div>
            <a
              href={HF_MODEL_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 block break-all font-mono text-xs font-medium text-brand-accent hover:underline"
            >
              ziona-zyy/indobertweet-app-feedback-ewallet
            </a>
          </div>
          <div className="rounded-[var(--radius-chip)] border border-border bg-surface-subtle/50 p-3">
            <div className="text-xs text-text-muted">Prapemrosesan dan panjang</div>
            <div className="mt-1 font-mono text-xs font-medium text-text-primary tabular-nums">
              clean_light, MAX_LEN 128
            </div>
          </div>
          <div className="rounded-[var(--radius-chip)] border border-border bg-surface-subtle/50 p-3">
            <div className="text-xs text-text-muted">Ambang label kedua</div>
            <div className="mt-1 font-mono text-xs font-medium text-text-primary tabular-nums">
              0,30 (single-label)
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-[var(--radius-panel)] border-border bg-surface shadow-none">
        <CardHeader>
          <CardTitle className="text-base font-semibold text-text-primary">
            Definisi lima kategori
          </CardTitle>
          <CardDescription className="text-sm text-text-secondary">
            Acuan pelabelan sesuai pedoman pada dokumentasi proyek.
          </CardDescription>
        </CardHeader>
        <CardContent className="divide-y divide-border">
          {LABELS.map((label) => {
            const meta = LABEL_META[label];
            return (
              <div
                key={label}
                className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:gap-4"
              >
                <div className="shrink-0 sm:w-48">
                  <LabelChip label={label} size="sm" />
                </div>
                <p className="text-sm text-text-secondary">{meta.description}</p>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
