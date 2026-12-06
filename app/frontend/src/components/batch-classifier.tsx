"use client";

import * as React from "react";
import Papa from "papaparse";
import {
  AlertCircle,
  BarChart3,
  Download,
  FileSpreadsheet,
  Loader2,
  PlusCircle,
  ScanSearch,
  Table2,
  Upload,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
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
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useApiHealth } from "@/hooks/use-api-health";
import { predictBatch } from "@/lib/api";
import { ApiError } from "@/lib/api-types";
import {
  downloadPredictionsCsv,
  type ExportablePrediction,
} from "@/lib/csv-export";
import { formatInteger } from "@/lib/format";
import { LABELS, type Label } from "@/lib/labels";

const MAX_BATCH_REVIEWS = 500;
const CHUNK_SIZE = 32;
const DEFAULT_MAX_CHARS = 2000;

interface ParsedReviewRow {
  text: string;
  app?: string;
}

const KNOWN_APPS = new Map<string, string>([
  ["dana", "DANA"],
  ["gopay", "GoPay"],
  ["ovo", "OVO"],
  ["shopeepay", "ShopeePay"],
]);

function normalizeAppName(raw: unknown): string | undefined {
  if (typeof raw !== "string") {
    return undefined;
  }
  const trimmed = raw.trim();
  if (!trimmed) {
    return undefined;
  }
  return KNOWN_APPS.get(trimmed.toLowerCase()) ?? trimmed;
}

export function BatchClassifier() {
  const { status: apiStatus, health, waitUntilReady } = useApiHealth();
  const { addItems } = useRecap();

  const maxChars = health?.max_text_chars ?? DEFAULT_MAX_CHARS;

  const [inputMode, setInputMode] = React.useState<"lines" | "csv">("lines");
  const [linesText, setLinesText] = React.useState("");
  const [csvFilename, setCsvFilename] = React.useState<string | null>(null);
  const [csvRows, setCsvRows] = React.useState<ParsedReviewRow[]>([]);
  const [isDragging, setIsDragging] = React.useState(false);

  const [autoAddToRecap, setAutoAddToRecap] = React.useState(true);
  const [addedCurrentBatch, setAddedCurrentBatch] = React.useState(false);

  const [running, setRunning] = React.useState(false);
  const [processedCount, setProcessedCount] = React.useState(0);
  const [totalCount, setTotalCount] = React.useState(0);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [results, setResults] = React.useState<ExportablePrediction[]>([]);

  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const abortRef = React.useRef<AbortController | null>(null);

  React.useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const lineRows = React.useMemo<ParsedReviewRow[]>(() => {
    return linesText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line.length > 0)
      .map((text) => ({ text }));
  }, [linesText]);

  const activeRows = inputMode === "lines" ? lineRows : csvRows;

  const handleCsvFile = (file: File) => {
    setErrorMessage(null);
    const isCsvName = file.name.toLowerCase().endsWith(".csv");
    const isCsvMime =
      file.type === "" ||
      file.type === "text/csv" ||
      file.type === "application/vnd.ms-excel" ||
      file.type === "text/plain";

    if (!isCsvName && !isCsvMime) {
      setCsvFilename(null);
      setCsvRows([]);
      setErrorMessage("File harus berformat CSV dan memiliki kolom text.");
      return;
    }

    Papa.parse<Record<string, unknown>>(file, {
      header: true,
      skipEmptyLines: true,
      complete: (parsed) => {
        const fields = (parsed.meta.fields ?? []).map((field) => field.trim());
        if (!fields.includes("text")) {
          setCsvFilename(null);
          setCsvRows([]);
          setErrorMessage("File harus berformat CSV dan memiliki kolom text.");
          return;
        }

        const extracted: ParsedReviewRow[] = [];
        for (const row of parsed.data) {
          const rawText = row.text;
          if (typeof rawText === "string" && rawText.trim().length > 0) {
            extracted.push({
              text: rawText.trim(),
              app: normalizeAppName(row.app),
            });
          }
        }

        if (extracted.length === 0) {
          setCsvFilename(null);
          setCsvRows([]);
          setErrorMessage("Berkas CSV tidak memuat baris teks ulasan yang terisi.");
          return;
        }

        setCsvFilename(file.name);
        setCsvRows(extracted);
      },
      error: () => {
        setCsvFilename(null);
        setCsvRows([]);
        setErrorMessage("File harus berformat CSV dan memiliki kolom text.");
      },
    });
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      handleCsvFile(file);
    }
    event.target.value = "";
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) {
      handleCsvFile(file);
    }
  };

  const handleRunBatch = async () => {
    setErrorMessage(null);

    if (activeRows.length === 0) {
      setErrorMessage(
        inputMode === "lines"
          ? "Masukkan minimal satu baris ulasan terlebih dahulu."
          : "Pilih berkas CSV berkolom text terlebih dahulu."
      );
      return;
    }

    if (activeRows.length > MAX_BATCH_REVIEWS) {
      setErrorMessage(
        `Maksimal ${formatInteger(MAX_BATCH_REVIEWS)} ulasan per proses. Jumlah saat ini ${formatInteger(activeRows.length)} ulasan.`
      );
      return;
    }

    const tooLongIdx = activeRows.findIndex(
      (row) => row.text.length > maxChars
    );
    if (tooLongIdx >= 0) {
      setErrorMessage(
        `Ulasan nomor ${tooLongIdx + 1} melebihi batas ${formatInteger(maxChars)} karakter.`
      );
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setRunning(true);
    setResults([]);
    setAddedCurrentBatch(false);
    setProcessedCount(0);
    setTotalCount(activeRows.length);

    const collected: ExportablePrediction[] = [];

    try {
      if (apiStatus === "waking") {
        const ready = await waitUntilReady(controller.signal);
        if (controller.signal.aborted) {
          return;
        }
        if (!ready) {
          setErrorMessage(
            "API tidak dapat dihubungi. Coba muat ulang halaman atau periksa alamat API."
          );
          return;
        }
      }

      for (let start = 0; start < activeRows.length; start += CHUNK_SIZE) {
        if (controller.signal.aborted) {
          return;
        }
        const slice = activeRows.slice(start, start + CHUNK_SIZE);
        const response = await predictBatch(
          slice.map((row) => row.text),
          controller.signal
        );

        const mappedChunk: ExportablePrediction[] = response.results.map(
          (item, idx) => ({
            ...item,
            app: slice[idx]?.app,
          })
        );
        collected.push(...mappedChunk);
        setProcessedCount(collected.length);
        setResults([...collected]);
      }

      if (autoAddToRecap && collected.length > 0) {
        addItems(collected);
        setAddedCurrentBatch(true);
      }
      toast.success("Selesai diprediksi");
    } catch (error: unknown) {
      if (controller.signal.aborted) {
        return;
      }
      if (error instanceof ApiError) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage("Terjadi kesalahan saat memproses daftar ulasan.");
      }
    } finally {
      if (abortRef.current === controller) {
        setRunning(false);
      }
    }
  };

  const handleCancel = () => {
    abortRef.current?.abort();
    setRunning(false);
    toast.info("Pemrosesan banyak ulasan dibatalkan.");
  };

  const handleManualAddToRecap = () => {
    if (results.length === 0 || addedCurrentBatch) {
      return;
    }
    addItems(results);
    setAddedCurrentBatch(true);
    toast.success("Hasil ditambahkan ke rekap.");
  };

  const miniCounts = React.useMemo(() => {
    const map = new Map<Label, number>();
    for (const label of LABELS) {
      map.set(label, 0);
    }
    for (const item of results) {
      map.set(item.label, (map.get(item.label) ?? 0) + 1);
    }
    return LABELS.map((label) => ({
      label,
      count: map.get(label) ?? 0,
    }));
  }, [results]);

  const progressPct =
    totalCount > 0 ? Math.round((processedCount / totalCount) * 100) : 0;

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="space-y-4">
          <Tabs
            value={inputMode}
            onValueChange={(value) => {
              if (value === "lines" || value === "csv") {
                setInputMode(value);
                setErrorMessage(null);
              }
            }}
            className="space-y-4"
          >
            <TabsList className="rounded-[var(--radius-chip)] bg-surface-subtle p-1">
              <TabsTrigger
                value="lines"
                className="rounded-[var(--radius-chip)] px-3"
              >
                Per baris
              </TabsTrigger>
              <TabsTrigger
                value="csv"
                className="rounded-[var(--radius-chip)] px-3"
              >
                Unggah CSV
              </TabsTrigger>
            </TabsList>

            <TabsContent value="lines" className="space-y-2">
              <div className="flex items-baseline justify-between gap-2">
                <label
                  htmlFor="batch-lines-input"
                  className="text-sm font-medium text-text-primary"
                >
                  Satu ulasan per baris
                </label>
                <span className="font-mono text-xs text-text-muted tabular-nums">
                  {formatInteger(lineRows.length)} / {formatInteger(MAX_BATCH_REVIEWS)} ulasan
                </span>
              </div>
              <Textarea
                id="batch-lines-input"
                rows={6}
                value={linesText}
                onChange={(event) => setLinesText(event.target.value)}
                placeholder={
                  "Tolong tambah fitur dark mode\nAplikasi sering keluar sendiri pas buka riwayat\nLoading saldo lama banget"
                }
                className="min-h-[156px] rounded-[var(--radius-chip)] border-border bg-surface text-sm text-text-primary"
              />
              <p className="text-xs text-text-muted">
                Baris kosong diabaikan otomatis. Maksimal 500 ulasan per proses.
              </p>
            </TabsContent>

            <TabsContent value="csv" className="space-y-3">
              <div
                onDragOver={(event) => {
                  event.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                className={`flex flex-col items-center justify-center gap-3 rounded-[var(--radius-panel)] border border-dashed px-4 py-8 text-center transition-colors ${
                  isDragging
                    ? "border-brand-accent bg-brand-accent-soft/40"
                    : "border-border bg-surface-subtle/50"
                }`}
              >
                <FileSpreadsheet
                  className="size-8 text-text-muted"
                  aria-hidden="true"
                />
                <div className="space-y-1">
                  <p className="text-sm font-medium text-text-primary">
                    Tarik dan lepas berkas CSV ke sini
                  </p>
                  <p className="text-xs text-text-muted">
                    Wajib memiliki kolom <span className="font-mono">text</span>; kolom{" "}
                    <span className="font-mono">app</span> (DANA, GoPay, OVO, ShopeePay) bersifat opsional.
                  </p>
                </div>

                <label htmlFor="batch-csv-file" className="sr-only">
                  Pilih berkas CSV ulasan
                </label>
                <input
                  ref={fileInputRef}
                  id="batch-csv-file"
                  type="file"
                  accept=".csv,text/csv"
                  onChange={handleFileChange}
                  className="sr-only"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload className="size-4" aria-hidden="true" />
                  <span>Pilih file</span>
                </Button>

                {csvFilename && (
                  <p className="font-mono text-xs text-text-secondary tabular-nums">
                    Berkas dimuat: {csvFilename} ({formatInteger(csvRows.length)} ulasan)
                  </p>
                )}
              </div>
            </TabsContent>
          </Tabs>

          <div className="flex flex-col gap-3 border-t border-border/70 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <label
              htmlFor="auto-add-recap"
              className="flex cursor-pointer items-center gap-2 text-sm text-text-primary"
            >
              <Switch
                id="auto-add-recap"
                checked={autoAddToRecap}
                onCheckedChange={(checked) => setAutoAddToRecap(checked)}
              />
              <span>Tambahkan ke rekap</span>
            </label>

            <div className="flex flex-wrap items-center gap-2">
              {running && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleCancel}
                >
                  <XCircle className="size-4" aria-hidden="true" />
                  <span>Batalkan</span>
                </Button>
              )}
              <Button
                type="button"
                onClick={() => void handleRunBatch()}
                disabled={running}
                className="px-4"
              >
                {running ? (
                  <Loader2
                    className="size-4 motion-safe:animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <ScanSearch className="size-4" aria-hidden="true" />
                )}
                <span>{running ? "Memproses..." : "Prediksi"}</span>
              </Button>
            </div>
          </div>

          {running && (
            <div className="space-y-1.5" aria-live="polite">
              <div className="flex items-center justify-between text-xs text-text-secondary">
                <span>Memproses ulasan...</span>
                <span className="font-mono tabular-nums">
                  {formatInteger(processedCount)} dari{" "}
                  {formatInteger(totalCount)} ulasan
                </span>
              </div>
              <Progress
                value={progressPct}
                aria-label="Progres klasifikasi banyak ulasan"
              />
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              style={{
                backgroundColor: "var(--status-danger-bg)",
                color: "var(--status-danger-fg)",
              }}
              className="flex items-start gap-2.5 rounded-[var(--radius-chip)] border border-border px-4 py-3 text-sm"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>{errorMessage}</span>
            </div>
          )}
        </CardContent>
      </Card>

      {results.length > 0 && (
        <>
          <Card>
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <CardTitle>
                  <BarChart3 className="size-4 text-brand-accent" aria-hidden="true" />
                  <span>Ringkasan hasil ({formatInteger(results.length)} ulasan)</span>
                </CardTitle>
                <CardDescription>
                  Sebaran jumlah prediksi per kategori pada proses ini.
                </CardDescription>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {!autoAddToRecap && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={addedCurrentBatch}
                    onClick={handleManualAddToRecap}
                  >
                    <PlusCircle className="size-4" aria-hidden="true" />
                    <span>
                      {addedCurrentBatch
                        ? "Sudah ditambahkan ke rekap"
                        : "Tambahkan ke rekap"}
                    </span>
                  </Button>
                )}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    downloadPredictionsCsv(
                      results,
                      "hasil-klasifikasi-ulasan.csv"
                    )
                  }
                >
                  <Download className="size-4" aria-hidden="true" />
                  <span>Unduh hasil (CSV)</span>
                </Button>
              </div>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              {miniCounts.map((entry) => (
                <div
                  key={entry.label}
                  className="inline-flex items-center gap-2 rounded-[var(--radius-chip)] border border-border bg-surface-subtle/50 px-2.5 py-1"
                >
                  <LabelChip label={entry.label} size="sm" />
                  <span className="font-mono text-xs font-semibold text-text-primary tabular-nums">
                    {formatInteger(entry.count)}
                  </span>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>
                <Table2 className="size-4 text-brand-accent" aria-hidden="true" />
                <span>Daftar hasil klasifikasi</span>
              </CardTitle>
              <CardDescription>
                Klik judul kolom untuk mengurutkan atau buka ulasan penuh per baris.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ResultsTable rows={results} />
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
