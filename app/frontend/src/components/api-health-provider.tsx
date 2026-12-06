"use client";

import * as React from "react";
import {
  ApiHealthContext,
  type ApiHealthStatus,
} from "@/hooks/use-api-health";
import { checkHealth } from "@/lib/api";
import type { HealthResponse } from "@/lib/api-types";

const POLL_INTERVAL_MS = 5_000;
const MAX_WAIT_SECONDS = 120;
const KEEP_ALIVE_INTERVAL_MS = 600_000;

export function ApiHealthProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [status, setStatus] = React.useState<ApiHealthStatus>("waking");
  const [elapsedSeconds, setElapsedSeconds] = React.useState(0);
  const [health, setHealth] = React.useState<HealthResponse | null>(null);
  const [attemptKey, setAttemptKey] = React.useState(0);

  const statusRef = React.useRef<ApiHealthStatus>("waking");
  const waitersRef = React.useRef<Set<(ready: boolean) => void>>(new Set());

  const updateStatus = React.useCallback((next: ApiHealthStatus) => {
    statusRef.current = next;
    setStatus(next);
    if (next === "ready" || next === "error") {
      const ok = next === "ready";
      for (const resolveWaiter of waitersRef.current) {
        resolveWaiter(ok);
      }
      waitersRef.current.clear();
    }
  }, []);

  React.useEffect(() => {
    let cancelled = false;
    const startMs = Date.now();
    const controller = new AbortController();

    const probe = async () => {
      try {
        const data = await checkHealth(controller.signal);
        if (cancelled) {
          return;
        }
        setHealth(data);
        if (data.ready) {
          updateStatus("ready");
          return;
        }
      } catch {
        if (cancelled) {
          return;
        }
      }

      const elapsed = Math.floor((Date.now() - startMs) / 1000);
      if (elapsed >= MAX_WAIT_SECONDS) {
        updateStatus("error");
      }
    };

    void probe();

    const tickTimer = setInterval(() => {
      if (cancelled || statusRef.current !== "waking") {
        return;
      }
      const elapsed = Math.min(
        MAX_WAIT_SECONDS,
        Math.floor((Date.now() - startMs) / 1000)
      );
      setElapsedSeconds(elapsed);
      if (elapsed >= MAX_WAIT_SECONDS) {
        updateStatus("error");
      }
    }, 1000);

    const pollTimer = setInterval(() => {
      if (cancelled || statusRef.current !== "waking") {
        return;
      }
      void probe();
    }, POLL_INTERVAL_MS);

    return () => {
      cancelled = true;
      controller.abort();
      clearInterval(tickTimer);
      clearInterval(pollTimer);
    };
  }, [attemptKey, updateStatus]);

  React.useEffect(() => {
    if (status !== "ready") {
      return;
    }

    const pingTimer = setInterval(() => {
      if (document.visibilityState !== "visible") {
        return;
      }
      void checkHealth()
        .then((data) => {
          setHealth(data);
          if (!data.ready) {
            updateStatus("waking");
            setElapsedSeconds(0);
            setAttemptKey((prev) => prev + 1);
          }
        })
        .catch(() => {
          // Keep-alive bersifat opsional; jangan ganggu pengguna saat jeda jaringan singkat.
        });
    }, KEEP_ALIVE_INTERVAL_MS);

    return () => clearInterval(pingTimer);
  }, [status, updateStatus]);

  const retry = React.useCallback(() => {
    setElapsedSeconds(0);
    updateStatus("waking");
    setAttemptKey((prev) => prev + 1);
  }, [updateStatus]);

  const waitUntilReady = React.useCallback(
    (signal?: AbortSignal): Promise<boolean> => {
      if (statusRef.current === "ready") {
        return Promise.resolve(true);
      }
      if (statusRef.current === "error") {
        return Promise.resolve(false);
      }
      if (signal?.aborted) {
        return Promise.resolve(false);
      }

      return new Promise<boolean>((resolve) => {
        const onFinish = (ok: boolean) => {
          signal?.removeEventListener("abort", onAbort);
          resolve(ok);
        };
        const onAbort = () => {
          waitersRef.current.delete(onFinish);
          resolve(false);
        };
        waitersRef.current.add(onFinish);
        signal?.addEventListener("abort", onAbort, { once: true });
      });
    },
    []
  );

  const value = React.useMemo(
    () => ({
      status,
      elapsedSeconds,
      maxWaitSeconds: MAX_WAIT_SECONDS,
      health,
      retry,
      waitUntilReady,
    }),
    [status, elapsedSeconds, health, retry, waitUntilReady]
  );

  return (
    <ApiHealthContext.Provider value={value}>
      {children}
    </ApiHealthContext.Provider>
  );
}
