"use client";

import * as React from "react";
import type { PredictionItem } from "@/lib/api-types";
import { isOfficialLabel } from "@/lib/labels";

export const RECAP_STORAGE_KEY = "app-feedback-rekap-v1";
export const MAX_RECAP_ITEMS = 2000;

export interface RecapItem extends PredictionItem {
  id: string;
  app?: string;
  createdAt: string;
}

export interface RecapDraftItem extends PredictionItem {
  app?: string;
}

interface RecapContextValue {
  items: RecapItem[];
  addItems: (drafts: RecapDraftItem[]) => void;
  clearRecap: () => void;
}

const RecapContext = React.createContext<RecapContextValue | null>(null);

const listeners = new Set<() => void>();
const EMPTY_ITEMS: RecapItem[] = [];
let cachedRaw: string | null | undefined = undefined;
let cachedItems: RecapItem[] = EMPTY_ITEMS;

function isValidRecapItem(value: unknown): value is RecapItem {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const obj = value as Record<string, unknown>;
  return (
    typeof obj.id === "string" &&
    typeof obj.text === "string" &&
    typeof obj.label === "string" &&
    isOfficialLabel(obj.label) &&
    typeof obj.confidence === "number" &&
    Array.isArray(obj.probabilities) &&
    typeof obj.createdAt === "string"
  );
}

function readSnapshot(): RecapItem[] {
  if (typeof window === "undefined") {
    return EMPTY_ITEMS;
  }
  try {
    const raw = window.localStorage.getItem(RECAP_STORAGE_KEY);
    if (raw === cachedRaw) {
      return cachedItems;
    }
    cachedRaw = raw;
    if (!raw) {
      cachedItems = EMPTY_ITEMS;
      return cachedItems;
    }
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) {
      cachedItems = EMPTY_ITEMS;
      return cachedItems;
    }
    cachedItems = parsed.filter(isValidRecapItem).slice(-MAX_RECAP_ITEMS);
    return cachedItems;
  } catch {
    cachedItems = EMPTY_ITEMS;
    return cachedItems;
  }
}

function writeSnapshot(nextItems: RecapItem[]): void {
  const trimmed = nextItems.slice(-MAX_RECAP_ITEMS);
  const raw = JSON.stringify(trimmed);
  cachedRaw = raw;
  cachedItems = trimmed;
  try {
    window.localStorage.setItem(RECAP_STORAGE_KEY, raw);
  } catch {
    // Abaikan kegagalan kuota penyimpanan browser.
  }
  for (const listener of listeners) {
    listener();
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === RECAP_STORAGE_KEY) {
      cachedRaw = undefined;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function createId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function RecapProvider({ children }: { children: React.ReactNode }) {
  const items = React.useSyncExternalStore(
    subscribe,
    readSnapshot,
    () => EMPTY_ITEMS
  );

  const addItems = React.useCallback((drafts: RecapDraftItem[]) => {
    if (drafts.length === 0) {
      return;
    }
    const now = new Date().toISOString();
    const stamped: RecapItem[] = drafts.map((draft) => ({
      ...draft,
      id: createId(),
      createdAt: now,
    }));
    const current = readSnapshot();
    writeSnapshot([...current, ...stamped]);
  }, []);

  const clearRecap = React.useCallback(() => {
    cachedRaw = null;
    cachedItems = EMPTY_ITEMS;
    try {
      window.localStorage.removeItem(RECAP_STORAGE_KEY);
    } catch {
      // Abaikan kegagalan penyimpanan browser.
    }
    for (const listener of listeners) {
      listener();
    }
  }, []);

  const value = React.useMemo(
    () => ({ items, addItems, clearRecap }),
    [items, addItems, clearRecap]
  );

  return (
    <RecapContext.Provider value={value}>{children}</RecapContext.Provider>
  );
}

export function useRecap(): RecapContextValue {
  const ctx = React.useContext(RecapContext);
  if (!ctx) {
    throw new Error("useRecap harus dipanggil di dalam RecapProvider.");
  }
  return ctx;
}
