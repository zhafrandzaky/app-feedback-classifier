"use client";

import * as React from "react";
import { Eraser, Loader2, ScanSearch } from "lucide-react";
import { toast } from "sonner";
import { useRecap } from "@/components/recap-provider";
import { SingleResultPanel } from "@/components/single-result-panel";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { SAMPLE_REVIEWS } from "@/content/sample-reviews";
import { useApiHealth } from "@/hooks/use-api-health";
import { predictText } from "@/lib/api";
import { ApiError, type PredictResponse } from "@/lib/api-types";
import { formatInteger } from "@/lib/format";
import { LABEL_META, LABELS, type Label } from "@/lib/labels";

const DEFAULT_MAX_CHARS = 2000;

export function SingleClassifier() {
  const { status: apiStatus, health, waitUntilReady } = useApiHealth();
  const { addItems } = useRecap();

  const maxChars = health?.max_text_chars ?? DEFAULT_MAX_CHARS;

  const [text, setText] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [waitingForServer, setWaitingForServer] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [result, setResult] = React.useState<PredictResponse | null>(null);

  const abortRef = React.useRef<AbortController | null>(null);

  React.useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const trimmed = text.trim();
  const isOverLimit = text.length > maxChars;

  const handlePredict = async () => {
    if (!trimmed) {
      setErrorMessage("Teks ulasan tidak boleh kosong.");
      return;
    }
    if (isOverLimit) {
      setErrorMessage(
        `Teks ulasan maksimal ${formatInteger(maxChars)} karakter.`
      );
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setErrorMessage(null);
    setWaitingForServer(apiStatus === "waking");

    try {
      if (apiStatus === "waking") {
        const ready = await waitUntilReady(controller.signal);
        setWaitingForServer(false);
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

      const prediction = await predictText(text, controller.signal);
      if (controller.signal.aborted) {
        return;
      }
      setResult(prediction);
      addItems([prediction]);
      toast.success("Selesai diprediksi");
    } catch (error: unknown) {
      if (controller.signal.aborted) {
        return;
      }
      if (error instanceof ApiError) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage("Terjadi kesalahan saat memproses prediksi.");
      }
    } finally {
      if (abortRef.current === controller) {
        setLoading(false);
        setWaitingForServer(false);
      }
    }
  };

  const handleClear = () => {
    abortRef.current?.abort();
    setText("");
    setResult(null);
    setErrorMessage(null);
    setLoading(false);
    setWaitingForServer(false);
  };

  const handleExample = (label: Label) => {
    setText(SAMPLE_REVIEWS[label]);
    setErrorMessage(null);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
      event.preventDefault();
      void handlePredict();
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="space-y-4 lg:col-span-5">
        <Card className="rounded-[var(--radius-panel)] border-border bg-surface shadow-none">
          <CardContent className="space-y-4 pt-6">
            <div className="space-y-2">
              <div className="flex items-baseline justify-between gap-2">
                <label
                  htmlFor="single-review-input"
                  className="text-sm font-medium text-text-primary"
                >
                  Teks ulasan
                </label>
                <span
                  className={`font-mono text-xs tabular-nums ${
                    isOverLimit
                      ? "font-semibold text-[var(--status-danger-fg)]"
                      : "text-text-muted"
                  }`}
                >
                  {formatInteger(text.length)} / {formatInteger(maxChars)}
                </span>
              </div>

              <Textarea
                id="single-review-input"
                rows={5}
                value={text}
                onChange={(event) => setText(event.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Contoh: Setelah update aplikasi sering keluar sendiri saat buka riwayat."
                aria-describedby="single-review-hint"
                className="min-h-[124px] rounded-[var(--radius-chip)] border-border bg-surface text-base text-text-primary"
              />
              <p id="single-review-hint" className="text-xs text-text-muted">
                Tempel satu ulasan pengguna aplikasi e-wallet. Tekan Ctrl+Enter untuk langsung memprediksi.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                onClick={() => void handlePredict()}
                disabled={loading || isOverLimit}
                className="rounded-[var(--radius-chip)] bg-primary px-4 text-primary-foreground hover:bg-[var(--brand-accent-hover)]"
              >
                {loading ? (
                  <Loader2
                    className="size-4 motion-safe:animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <ScanSearch className="size-4" aria-hidden="true" />
                )}
                <span>{loading ? "Memprediksi..." : "Prediksi"}</span>
              </Button>

              <Button
                type="button"
                variant="outline"
                onClick={handleClear}
                disabled={loading && !text}
                className="rounded-[var(--radius-chip)]"
              >
                <Eraser className="size-4" aria-hidden="true" />
                <span>Bersihkan</span>
              </Button>
            </div>

            <div className="space-y-2 border-t border-border/70 pt-4">
              <div className="text-xs font-medium text-text-secondary">
                Coba contoh
              </div>
              <div className="flex flex-wrap gap-1.5">
                {LABELS.map((label) => {
                  const meta = LABEL_META[label];
                  const Icon = meta.icon;
                  return (
                    <button
                      key={label}
                      type="button"
                      onClick={() => handleExample(label)}
                      style={{
                        backgroundColor: meta.softVar,
                        color: meta.fgVar,
                        borderColor: `color-mix(in srgb, ${meta.colorVar} 30%, transparent)`,
                      }}
                      className="inline-flex items-center gap-1.5 rounded-[var(--radius-chip)] border px-2 py-1 text-xs font-medium transition-opacity hover:opacity-85"
                    >
                      <Icon className="size-3.5 shrink-0" aria-hidden="true" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="lg:col-span-7">
        <SingleResultPanel
          result={result}
          loading={loading}
          waitingForServer={waitingForServer}
          errorMessage={errorMessage}
        />
      </div>
    </div>
  );
}
