import {
  AlertTriangle,
  Box,
  Cpu,
  Database,
  GitBranch,
  Layers,
  Scale,
  ShieldCheck,
  Users,
} from "lucide-react";
import { LabelChip } from "@/components/label-chip";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  BACKEND_PUBLIC_URL,
  DATASET_STATS,
  INDOBERTWEET_PER_LABEL_F1,
  MODEL_COMPARISON_ROWS,
  MODEL_LIMITATIONS,
  ONNX_VERIFICATION_ROWS,
  TEAM_MEMBERS,
} from "@/content/model-metrics";
import { GITHUB_REPO_URL, HF_MODEL_URL } from "@/lib/config";
import { LABEL_META, LABELS } from "@/lib/labels";

export default function TentangPage() {
  return (
    <div className="min-w-0 space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold text-text-primary">
          Tentang model dan dataset
        </h1>
        <p className="max-w-[70ch] text-sm text-text-secondary">
          Aplikasi klasifikasi ulasan pengguna e-wallet untuk membantu tim produk memilah masukan dari Google Play ke lima kategori pengembangan aplikasi.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="h-full">
          <CardHeader>
            <CardTitle>
              <Database className="size-4 text-brand-accent" aria-hidden="true" />
              <span>Sumber data dan pembagian</span>
            </CardTitle>
            <CardDescription className="max-w-[70ch]">
              Ulasan Google Play untuk {DATASET_STATS.apps.join(", ")}.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-[var(--radius-chip)] border border-border bg-surface-subtle/50 p-3">
              <div className="text-xs text-text-muted">Total ulasan bersih</div>
              <div className="mt-1 font-mono text-lg font-semibold text-text-primary tabular-nums">
                {DATASET_STATS.totalCleanReviews}
              </div>
            </div>
            <div className="rounded-[var(--radius-chip)] border border-border bg-surface-subtle/50 p-3">
              <div className="text-xs text-text-muted">Data latih / validasi</div>
              <div className="mt-1 font-mono text-sm font-semibold text-text-primary tabular-nums">
                {DATASET_STATS.trainCount} / {DATASET_STATS.valCount}
              </div>
            </div>
            <div className="rounded-[var(--radius-chip)] border border-border bg-surface-subtle/50 p-3">
              <div className="text-xs text-text-muted">Data uji</div>
              <div className="mt-1 font-mono text-lg font-semibold text-text-primary tabular-nums">
                {DATASET_STATS.testCount}
              </div>
            </div>
            <div className="rounded-[var(--radius-chip)] border border-border bg-surface-subtle/50 p-3">
              <div className="text-xs text-text-muted">Test set manual</div>
              <div className="mt-1 font-mono text-lg font-semibold text-text-primary tabular-nums">
                {DATASET_STATS.manualTestCount}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="h-full">
          <CardHeader>
            <CardTitle>
              <Cpu className="size-4 text-brand-accent" aria-hidden="true" />
              <span>Arsitektur inferensi</span>
            </CardTitle>
            <CardDescription className="max-w-[70ch]">
              Model Transformer IndoBERTweet base hasil fine-tuning (notebook 07 v2) yang dijalankan sebagai ONNX int8 di Render Free.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div className="grid gap-3 text-xs sm:grid-cols-2">
              <div className="rounded-[var(--radius-chip)] border border-border bg-surface-subtle/50 p-3">
                <div className="text-text-muted">Prapemrosesan dan token</div>
                <div className="mt-1 font-mono font-medium text-text-primary tabular-nums">
                  clean_light, MAX_LEN 128
                </div>
              </div>
              <div className="rounded-[var(--radius-chip)] border border-border bg-surface-subtle/50 p-3">
                <div className="text-text-muted">Ambang label kedua</div>
                <div className="mt-1 font-mono font-medium text-text-primary tabular-nums">
                  0,30 (30,0%)
                </div>
              </div>
              <div className="rounded-[var(--radius-chip)] border border-border bg-surface-subtle/50 p-3">
                <div className="text-text-muted">Format dan ukuran runtime</div>
                <div className="mt-1 font-mono font-medium text-text-primary tabular-nums">
                  ONNX int8 (187,51 MB)
                </div>
              </div>
              <div className="rounded-[var(--radius-chip)] border border-border bg-surface-subtle/50 p-3">
                <div className="text-text-muted">Memori kontainer Docker</div>
                <div className="mt-1 font-mono font-medium text-text-primary tabular-nums">
                  361,6 MiB (batas 512 MB)
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-4 text-xs">
              <a
                href={HF_MODEL_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-medium text-brand-accent hover:underline"
              >
                <Box className="size-3.5" aria-hidden="true" />
                <span>Model di Hugging Face Hub</span>
              </a>
              <a
                href={BACKEND_PUBLIC_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-mono text-brand-accent hover:underline"
              >
                <span>{BACKEND_PUBLIC_URL}</span>
              </a>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>
            <Layers className="size-4 text-brand-accent" aria-hidden="true" />
            <span>Lima kategori resmi</span>
          </CardTitle>
          <CardDescription className="max-w-[70ch]">
            Setiap ulasan dipetakan ke lima kategori berikut dengan ikon dan warna tetap.
          </CardDescription>
        </CardHeader>
        <CardContent className="divide-y divide-border">
          {LABELS.map((label) => {
            const meta = LABEL_META[label];
            const f1Row = INDOBERTWEET_PER_LABEL_F1.find(
              (entry) => entry.label === label
            );
            return (
              <div
                key={label}
                className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between sm:gap-4"
              >
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:gap-4">
                  <div className="shrink-0 sm:w-48">
                    <LabelChip label={label} size="sm" />
                  </div>
                  <p className="max-w-[70ch] text-sm text-text-secondary">
                    {meta.description}
                  </p>
                </div>
                {f1Row && (
                  <div className="shrink-0 font-mono text-xs text-text-muted tabular-nums">
                    F1 uji: {f1Row.f1Test}
                  </div>
                )}
              </div>
            );
          })}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>
            <Scale className="size-4 text-brand-accent" aria-hidden="true" />
            <span>Perbandingan model Part 1 dan Part 2</span>
          </CardTitle>
          <CardDescription className="max-w-[70ch]">
            Metrik resmi dari notebook 05 v2, 06 v1, 07 v2, dan 08 v1 pada split data yang sama.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="w-full overflow-x-auto rounded-[var(--radius-chip)] border border-border">
            <Table className="text-[14px]">
              <TableHeader className="bg-surface-subtle">
                <TableRow className="border-border hover:bg-surface-subtle">
                  <TableHead className="font-medium text-text-primary">Model</TableHead>
                  <TableHead className="font-medium text-text-primary">Pendekatan</TableHead>
                  <TableHead className="text-right font-medium text-text-primary">Accuracy uji</TableHead>
                  <TableHead className="text-right font-medium text-text-primary">F1 uji</TableHead>
                  <TableHead className="text-right font-medium text-text-primary">F1 validasi</TableHead>
                  <TableHead className="text-right font-medium text-text-primary">F1 manual</TableHead>
                  <TableHead className="text-right font-medium text-text-primary">Ukuran</TableHead>
                  <TableHead className="text-right font-medium text-text-primary">CPU 2 thread</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {MODEL_COMPARISON_ROWS.map((row) => (
                  <TableRow key={row.model} className="border-border/70">
                    <TableCell className="font-medium text-text-primary whitespace-nowrap">
                      <span>{row.model}</span>
                      {row.activeInApp && (
                        <Badge
                          variant="secondary"
                          className="ml-2 rounded-[var(--radius-chip)] bg-brand-accent-soft text-brand-accent"
                        >
                          Dipakai aplikasi
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-text-secondary whitespace-nowrap">
                      {row.approach}
                    </TableCell>
                    <TableCell className="text-right font-mono tabular-nums">
                      {row.accuracyTest}
                    </TableCell>
                    <TableCell className="text-right font-mono tabular-nums">
                      {row.f1Test}
                    </TableCell>
                    <TableCell className="text-right font-mono tabular-nums">
                      {row.f1Val}
                    </TableCell>
                    <TableCell className="text-right font-mono tabular-nums">
                      {row.f1Manual}
                    </TableCell>
                    <TableCell className="text-right font-mono tabular-nums whitespace-nowrap">
                      {row.size}
                    </TableCell>
                    <TableCell className="text-right font-mono tabular-nums whitespace-nowrap">
                      {row.msPerReview}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>
            <ShieldCheck className="size-4 text-brand-accent" aria-hidden="true" />
            <span>Verifikasi konversi ONNX dan kuantisasi int8</span>
          </CardTitle>
          <CardDescription className="max-w-[70ch]">
            Uji kesesuaian pada 1.000 sampel split uji dengan kuantisasi dinamis QInt8 (reduce_range=True, pengecualian 12 lapisan FFN output).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="w-full overflow-x-auto rounded-[var(--radius-chip)] border border-border">
            <Table className="text-[14px]">
              <TableHeader className="bg-surface-subtle">
                <TableRow className="border-border hover:bg-surface-subtle">
                  <TableHead className="font-medium text-text-primary">Mesin inferensi</TableHead>
                  <TableHead className="text-right font-medium text-text-primary">Kesesuaian</TableHead>
                  <TableHead className="text-right font-medium text-text-primary">Selisih prob. maks</TableHead>
                  <TableHead className="text-right font-medium text-text-primary">Accuracy</TableHead>
                  <TableHead className="text-right font-medium text-text-primary">F1 macro</TableHead>
                  <TableHead className="text-right font-medium text-text-primary">Ukuran</TableHead>
                  <TableHead className="text-right font-medium text-text-primary">2 thread</TableHead>
                  <TableHead className="text-right font-medium text-text-primary">1 thread</TableHead>
                  <TableHead className="font-medium text-text-primary">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {ONNX_VERIFICATION_ROWS.map((row) => (
                  <TableRow key={row.engine} className="border-border/70">
                    <TableCell className="font-medium text-text-primary whitespace-nowrap">
                      {row.engine}
                    </TableCell>
                    <TableCell className="text-right font-mono tabular-nums">
                      {row.agreementPct}
                    </TableCell>
                    <TableCell className="text-right font-mono tabular-nums">
                      {row.maxProbDiff}
                    </TableCell>
                    <TableCell className="text-right font-mono tabular-nums">
                      {row.accuracy}
                    </TableCell>
                    <TableCell className="text-right font-mono tabular-nums">
                      {row.f1Macro}
                    </TableCell>
                    <TableCell className="text-right font-mono tabular-nums whitespace-nowrap">
                      {row.sizeMb}
                    </TableCell>
                    <TableCell className="text-right font-mono tabular-nums whitespace-nowrap">
                      {row.ms2Threads}
                    </TableCell>
                    <TableCell className="text-right font-mono tabular-nums whitespace-nowrap">
                      {row.ms1Thread}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <Badge
                        variant="secondary"
                        className="rounded-[var(--radius-chip)]"
                      >
                        {row.status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="h-full">
          <CardHeader>
            <CardTitle>
              <AlertTriangle className="size-4 text-brand-accent" aria-hidden="true" />
              <span>Keterbatasan model</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="max-w-[70ch] list-disc space-y-2 pl-5 text-sm text-text-secondary">
              {MODEL_LIMITATIONS.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card className="h-full">
          <CardHeader>
            <CardTitle>
              <Users className="size-4 text-brand-accent" aria-hidden="true" />
              <span>Anggota Kelompok 2 Praktikum NLP</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="overflow-x-auto rounded-[var(--radius-chip)] border border-border">
              <Table className="text-[14px]">
                <TableHeader className="bg-surface-subtle">
                  <TableRow className="border-border hover:bg-surface-subtle">
                    <TableHead className="font-medium text-text-primary">Nama</TableHead>
                    <TableHead className="text-right font-medium text-text-primary">NIM</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {TEAM_MEMBERS.map((member) => (
                    <TableRow key={member.name} className="border-border/70">
                      <TableCell className="font-medium text-text-primary">
                        {member.name}
                      </TableCell>
                      <TableCell className="text-right font-mono text-text-secondary tabular-nums">
                        {member.nim}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-sm font-medium text-brand-accent hover:underline"
            >
              <GitBranch className="size-4" aria-hidden="true" />
              <span>Repositori GitHub app-feedback-classifier</span>
            </a>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
