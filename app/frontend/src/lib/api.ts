import {
  ApiError,
  type ApiErrorEnvelope,
  type BatchResponse,
  type HealthResponse,
  type PredictResponse,
} from "@/lib/api-types";
import { API_URL } from "@/lib/config";

const DEFAULT_TIMEOUT_MS = 60_000;

function isApiErrorEnvelope(value: unknown): value is ApiErrorEnvelope {
  if (typeof value !== "object" || value === null || !("error" in value)) {
    return false;
  }
  const err = (value as { error: unknown }).error;
  if (typeof err !== "object" || err === null) {
    return false;
  }
  return (
    typeof (err as { code?: unknown }).code === "string" &&
    typeof (err as { message?: unknown }).message === "string"
  );
}

async function requestJson<T>(
  path: string,
  init: RequestInit = {},
  externalSignal?: AbortSignal
): Promise<T> {
  if (!API_URL) {
    throw new ApiError(
      "Alamat API belum dikonfigurasi. Atur NEXT_PUBLIC_API_URL terlebih dahulu.",
      "CONFIG_ERROR",
      0
    );
  }

  const controller = new AbortController();
  let timedOut = false;

  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, DEFAULT_TIMEOUT_MS);

  const abortFromCaller = () => {
    controller.abort();
  };

  if (externalSignal) {
    if (externalSignal.aborted) {
      clearTimeout(timer);
      throw new ApiError("Permintaan dibatalkan.", "NETWORK_ERROR", 0);
    }
    externalSignal.addEventListener("abort", abortFromCaller, { once: true });
  }

  try {
    const response = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...init.headers,
      },
      signal: controller.signal,
    });

    const rawText = await response.text();
    let parsed: unknown = null;
    if (rawText) {
      try {
        parsed = JSON.parse(rawText) as unknown;
      } catch {
        parsed = null;
      }
    }

    if (!response.ok) {
      if (isApiErrorEnvelope(parsed)) {
        throw new ApiError(
          parsed.error.message,
          parsed.error.code,
          response.status
        );
      }
      throw new ApiError(
        `Permintaan ke server gagal dengan status ${response.status}.`,
        "HTTP_ERROR",
        response.status
      );
    }

    if (parsed === null) {
      throw new ApiError(
        "Respons server tidak berformat JSON yang valid.",
        "HTTP_ERROR",
        response.status
      );
    }

    return parsed as T;
  } catch (error: unknown) {
    if (error instanceof ApiError) {
      throw error;
    }
    if (timedOut) {
      throw new ApiError(
        "Waktu tunggu server habis setelah 60 detik. Layanan mungkin sedang menyiapkan model, coba kirim ulang.",
        "TIMEOUT",
        0
      );
    }
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new ApiError("Permintaan dibatalkan.", "NETWORK_ERROR", 0);
    }
    throw new ApiError(
      "Tidak dapat terhubung ke server API. Periksa koneksi atau status layanan.",
      "NETWORK_ERROR",
      0
    );
  } finally {
    clearTimeout(timer);
    if (externalSignal) {
      externalSignal.removeEventListener("abort", abortFromCaller);
    }
  }
}

export async function checkHealth(
  signal?: AbortSignal
): Promise<HealthResponse> {
  return requestJson<HealthResponse>(
    "/health",
    { method: "GET", cache: "no-store" },
    signal
  );
}

export async function predictText(
  text: string,
  signal?: AbortSignal
): Promise<PredictResponse> {
  return requestJson<PredictResponse>(
    "/predict",
    {
      method: "POST",
      body: JSON.stringify({ text }),
    },
    signal
  );
}

export async function predictBatch(
  texts: string[],
  signal?: AbortSignal
): Promise<BatchResponse> {
  return requestJson<BatchResponse>(
    "/predict/batch",
    {
      method: "POST",
      body: JSON.stringify({ texts }),
    },
    signal
  );
}
