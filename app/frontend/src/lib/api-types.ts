import type { Label } from "@/lib/labels";

export interface LabelProbability {
  label: Label;
  probability: number;
}

export interface SecondLabelMatch {
  label: Label;
  probability: number;
}

export interface PredictionItem {
  text: string;
  clean_text: string;
  label: Label;
  confidence: number;
  probabilities: LabelProbability[];
  second_label: SecondLabelMatch | null;
  low_confidence: boolean;
  truncated: boolean;
}

export interface PredictResponse extends PredictionItem {
  elapsed_ms: number;
}

export interface BatchResponse {
  results: PredictionItem[];
  count: number;
  elapsed_ms: number;
}

export interface HealthResponse {
  status: string;
  ready: boolean;
  model: string;
  engine: string;
  labels: Label[];
  second_label_threshold: number;
  max_batch_size: number;
  max_text_chars: number;
  version: string;
}

export type ApiErrorCode =
  | "EMPTY_TEXT"
  | "TEXT_TOO_LONG"
  | "BATCH_TOO_LARGE"
  | "INVALID_JSON"
  | "MODEL_NOT_READY"
  | "CONFIG_ERROR"
  | "TIMEOUT"
  | "NETWORK_ERROR"
  | "HTTP_ERROR"
  | "INTERNAL_ERROR";

export interface ApiErrorEnvelope {
  error: {
    code: string;
    message: string;
  };
}

export class ApiError extends Error {
  readonly code: ApiErrorCode | string;
  readonly status: number;

  constructor(
    message: string,
    code: ApiErrorCode | string = "HTTP_ERROR",
    status = 0
  ) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
  }
}
