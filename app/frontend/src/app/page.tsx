"use client";

import Link from "next/link";
import { ArrowRight, BarChart3 } from "lucide-react";
import { CategoryCountChart } from "@/components/charts/category-count-chart";
import { useRecap } from "@/components/recap-provider";
import { SingleClassifier } from "@/components/single-classifier";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatInteger } from "@/lib/format";

export default function KlasifikasiPage() {
  const { items } = useRecap();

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

      <Tabs defaultValue="single" className="space-y-4">
        <TabsList className="rounded-[var(--radius-chip)] bg-surface-subtle p-1">
          <TabsTrigger
            value="single"
            className="rounded-[var(--radius-chip)] px-4"
          >
            Satu ulasan
          </TabsTrigger>
          <TabsTrigger
            value="batch"
            className="rounded-[var(--radius-chip)] px-4"
          >
            Banyak ulasan
          </TabsTrigger>
        </TabsList>

        <TabsContent value="single">
          <SingleClassifier />
        </TabsContent>

        <TabsContent value="batch">
          <Card className="rounded-[var(--radius-panel)] border-border bg-surface shadow-none">
            <CardHeader>
              <CardTitle className="text-base font-semibold text-text-primary">
                Klasifikasi banyak ulasan
              </CardTitle>
              <CardDescription className="text-sm text-text-secondary">
                Fitur input per baris dan unggah CSV disiapkan pada langkah berikutnya.
              </CardDescription>
            </CardHeader>
          </Card>
        </TabsContent>
      </Tabs>

      <Card className="rounded-[var(--radius-panel)] border-border bg-surface shadow-none">
        <CardHeader className="flex flex-col gap-2 pb-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-0.5">
            <CardTitle className="flex items-center gap-2 text-base font-semibold text-text-primary">
              <BarChart3 className="size-4 text-brand-accent" aria-hidden="true" />
              <span>Jumlah ulasan per kategori (sesi ini)</span>
            </CardTitle>
            <CardDescription className="text-xs text-text-secondary">
              {items.length > 0
                ? `${formatInteger(items.length)} ulasan tersimpan di rekap lokal browser.`
                : "Belum ada ulasan tersimpan. Hasil prediksi akan langsung memperbarui grafik ini."}
            </CardDescription>
          </div>
          <Link
            href="/rekap"
            className="inline-flex items-center gap-1 text-xs font-medium text-brand-accent hover:underline"
          >
            <span>Buka halaman rekap</span>
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </CardHeader>
        <CardContent>
          <CategoryCountChart items={items} compact />
        </CardContent>
      </Card>
    </div>
  );
}
