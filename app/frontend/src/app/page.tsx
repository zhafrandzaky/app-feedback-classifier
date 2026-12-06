import { FileSpreadsheet, MessageSquareText } from "lucide-react";
import { LabelChip } from "@/components/label-chip";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { LABELS } from "@/lib/labels";

export default function KlasifikasiPage() {
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold text-text-primary">
          Klasifikasi ulasan
        </h1>
        <p className="max-w-2xl text-sm text-text-secondary">
          Klasifikasikan satu ulasan pengguna atau unggah berkas CSV untuk mengelompokkan masukan ke lima kategori pengembangan aplikasi.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="rounded-[var(--radius-panel)] border-border bg-surface shadow-none">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base font-semibold text-text-primary">
              <MessageSquareText className="size-4 text-brand-accent" aria-hidden="true" />
              <span>Klasifikasi satu ulasan</span>
            </CardTitle>
            <CardDescription className="text-sm text-text-secondary">
              Tempel ulasan untuk melihat kategori, probabilitas lima label, dan label kedua bila memenuhi ambang 0,30.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="rounded-[var(--radius-chip)] border border-dashed border-border bg-surface-subtle/60 p-4 text-sm text-text-muted">
              Formulir input ulasan dan panel hasil prediksi akan diaktifkan pada Fase 5.
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-[var(--radius-panel)] border-border bg-surface shadow-none">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base font-semibold text-text-primary">
              <FileSpreadsheet className="size-4 text-brand-accent" aria-hidden="true" />
              <span>Unggah berkas CSV</span>
            </CardTitle>
            <CardDescription className="text-sm text-text-secondary">
              Proses banyak ulasan sekaligus dari berkas CSV berkolom text, lalu lihat distribusi dan unduh hasilnya.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="rounded-[var(--radius-chip)] border border-dashed border-border bg-surface-subtle/60 p-4 text-sm text-text-muted">
              Pemilih berkas CSV dan pemrosesan batch akan diaktifkan pada Fase 5.
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="rounded-[var(--radius-panel)] border-border bg-surface shadow-none">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold text-text-primary">
            Lima kategori resmi
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {LABELS.map((label) => (
            <LabelChip key={label} label={label} size="sm" />
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
