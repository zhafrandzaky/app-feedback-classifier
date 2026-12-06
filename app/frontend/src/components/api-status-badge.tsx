"use client";

import { RefreshCw } from "lucide-react";
import { useApiHealth, type ApiHealthStatus } from "@/hooks/use-api-health";
import { cn } from "@/lib/utils";

const STATUS_DISPLAY: Record<
  ApiHealthStatus,
  { text: string; dotVar: string; bgVar: string; fgVar: string }
> = {
  ready: {
    text: "Model siap",
    dotVar: "var(--status-success)",
    bgVar: "var(--status-success-bg)",
    fgVar: "var(--status-success-fg)",
  },
  waking: {
    text: "Menyiapkan model",
    dotVar: "var(--status-warning)",
    bgVar: "var(--status-warning-bg)",
    fgVar: "var(--status-warning-fg)",
  },
  error: {
    text: "API tidak terjangkau",
    dotVar: "var(--status-danger)",
    bgVar: "var(--status-danger-bg)",
    fgVar: "var(--status-danger-fg)",
  },
};

export function ApiStatusBadge() {
  const { status, retry } = useApiHealth();
  const visual = STATUS_DISPLAY[status];

  return (
    <button
      type="button"
      onClick={retry}
      aria-live="polite"
      aria-label={`Status layanan API: ${visual.text}. Klik untuk memeriksa ulang.`}
      title="Periksa ulang status API"
      style={{
        backgroundColor: visual.bgVar,
        color: visual.fgVar,
      }}
      className={cn(
        "inline-flex items-center gap-2 rounded-[var(--radius-chip)] border border-border/60 px-2.5 py-1 text-xs font-medium transition-opacity hover:opacity-90"
      )}
    >
      <span
        aria-hidden="true"
        style={{ backgroundColor: visual.dotVar }}
        className="size-2 shrink-0 rounded-full"
      />
      <span className="whitespace-nowrap">{visual.text}</span>
      {status === "waking" && (
        <RefreshCw
          className="size-3 motion-safe:animate-spin"
          aria-hidden="true"
        />
      )}
    </button>
  );
}
