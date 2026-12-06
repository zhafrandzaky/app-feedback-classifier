"use client";

import * as React from "react";
import { RefreshCw } from "lucide-react";
import { checkHealth } from "@/lib/api";
import { isApiConfigured } from "@/lib/config";
import { cn } from "@/lib/utils";

type ApiStatusState = "checking" | "ready" | "warming" | "unreachable";

const STATUS_DISPLAY: Record<
  ApiStatusState,
  { text: string; dotVar: string; bgVar: string; fgVar: string }
> = {
  ready: {
    text: "Model siap",
    dotVar: "var(--status-success)",
    bgVar: "var(--status-success-bg)",
    fgVar: "var(--status-success-fg)",
  },
  checking: {
    text: "Menyiapkan model",
    dotVar: "var(--status-warning)",
    bgVar: "var(--status-warning-bg)",
    fgVar: "var(--status-warning-fg)",
  },
  warming: {
    text: "Menyiapkan model",
    dotVar: "var(--status-warning)",
    bgVar: "var(--status-warning-bg)",
    fgVar: "var(--status-warning-fg)",
  },
  unreachable: {
    text: "API tidak terjangkau",
    dotVar: "var(--status-danger)",
    bgVar: "var(--status-danger-bg)",
    fgVar: "var(--status-danger-fg)",
  },
};

export function ApiStatusBadge() {
  const [status, setStatus] = React.useState<ApiStatusState>(
    isApiConfigured ? "checking" : "unreachable"
  );
  const [refreshTick, setRefreshTick] = React.useState(0);

  React.useEffect(() => {
    if (!isApiConfigured) {
      return;
    }

    const controller = new AbortController();

    checkHealth(controller.signal)
      .then((health) => {
        setStatus(health.ready ? "ready" : "warming");
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setStatus("unreachable");
        }
      });

    return () => controller.abort();
  }, [refreshTick]);

  const handleRefresh = () => {
    if (!isApiConfigured) {
      setStatus("unreachable");
      return;
    }
    setStatus("checking");
    setRefreshTick((prev) => prev + 1);
  };

  const visual = STATUS_DISPLAY[status];

  return (
    <button
      type="button"
      onClick={handleRefresh}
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
      {status === "checking" && (
        <RefreshCw className="size-3 animate-spin" aria-hidden="true" />
      )}
    </button>
  );
}
