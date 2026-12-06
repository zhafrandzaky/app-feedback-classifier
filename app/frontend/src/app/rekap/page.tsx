import { BarChart3 } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function RekapPage() {
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold text-text-primary">
          Rekap klasifikasi
        </h1>
        <p className="max-w-2xl text-sm text-text-secondary">
          Ringkasan distribusi kategori, tingkat keyakinan, dan riwayat hasil klasifikasi ulasan pada sesi ini.
        </p>
      </div>

      <Card className="rounded-[var(--radius-panel)] border-border bg-surface shadow-none">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base font-semibold text-text-primary">
            <BarChart3 className="size-4 text-brand-accent" aria-hidden="true" />
            <span>Belum ada data klasifikasi</span>
          </CardTitle>
          <CardDescription className="text-sm text-text-secondary">
            Jalankan klasifikasi tunggal atau unggah berkas CSV di halaman Klasifikasi untuk melihat grafik distribusi dan tabel ringkasan.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-[var(--radius-chip)] border border-dashed border-border bg-surface-subtle/60 p-4 text-sm text-text-muted">
            Grafik Recharts dan tabel hasil dapat diurutkan akan ditambahkan pada Fase 6.
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
