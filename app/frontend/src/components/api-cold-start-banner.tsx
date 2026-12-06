"use client";

import { AlertCircle, Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useApiHealth } from "@/hooks/use-api-health";

export function ApiColdStartBanner() {
  const { status, elapsedSeconds, maxWaitSeconds, retry } = useApiHealth();

  if (status === "ready") {
    return null;
  }

  if (status === "waking") {
    const progressPct = Math.min(
      100,
      Math.round((elapsedSeconds / maxWaitSeconds) * 100)
    );

    return (
      <div
        role="status"
        aria-live="polite"
        style={{
          backgroundColor: "var(--status-warning-bg)",
          color: "var(--status-warning-fg)",
        }}
        className="mb-6 rounded-[var(--radius-panel)] border border-border px-4 py-3"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <Loader2
              className="mt-0.5 size-4 shrink-0 motion-safe:animate-spin"
              aria-hidden="true"
            />
            <div className="space-y-0.5 text-sm">
              <p className="font-semibold">
                Membangunkan server, sekitar 1 menit
              </p>
              <p className="text-xs opacity-90">
                Server model sedang dinyalakan. Biasanya butuh sekitar satu menit setelah lama tidak dipakai.
              </p>
            </div>
          </div>
          <span className="font-mono text-xs font-medium tabular-nums">
            {elapsedSeconds} / {maxWaitSeconds} dtk
          </span>
        </div>
        <div className="mt-2.5">
          <Progress value={progressPct} aria-label="Progres menyalakan server model" />
        </div>
      </div>
    );
  }

  return (
    <div
      role="alert"
      style={{
        backgroundColor: "var(--status-danger-bg)",
        color: "var(--status-danger-fg)",
      }}
      className="mb-6 flex flex-col gap-3 rounded-[var(--radius-panel)] border border-border px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-start gap-2.5 text-sm">
        <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <p>
          API tidak dapat dihubungi. Coba muat ulang halaman atau periksa alamat API.
        </p>
      </div>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={retry}
        className="shrink-0 self-start rounded-[var(--radius-chip)] bg-surface text-text-primary hover:bg-surface-subtle sm:self-auto"
      >
        <RefreshCw className="size-3.5" aria-hidden="true" />
        <span>Coba lagi</span>
      </Button>
    </div>
  );
}
