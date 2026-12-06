"use client";

import * as React from "react";
import type { HealthResponse } from "@/lib/api-types";

export type ApiHealthStatus = "waking" | "ready" | "error";

export interface ApiHealthContextValue {
  status: ApiHealthStatus;
  elapsedSeconds: number;
  maxWaitSeconds: number;
  health: HealthResponse | null;
  retry: () => void;
  waitUntilReady: (signal?: AbortSignal) => Promise<boolean>;
}

export const ApiHealthContext = React.createContext<ApiHealthContextValue | null>(
  null
);

export function useApiHealth(): ApiHealthContextValue {
  const ctx = React.useContext(ApiHealthContext);
  if (!ctx) {
    throw new Error("useApiHealth harus dipanggil di dalam ApiHealthProvider.");
  }
  return ctx;
}
