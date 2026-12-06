const rawApiUrl = (process.env.NEXT_PUBLIC_API_URL ?? "").trim().replace(/\/+$/, "");

if (!rawApiUrl) {
  console.error(
    "[config] NEXT_PUBLIC_API_URL belum diatur. " +
      "Atur variabel lingkungan NEXT_PUBLIC_API_URL (misalnya di .env.local atau pengaturan Vercel) " +
      "agar aplikasi dapat menghubungi API inferensi."
  );
}

export const API_URL = rawApiUrl;
export const isApiConfigured = API_URL.length > 0;

export function getApiUrl(): string {
  if (!API_URL) {
    throw new Error(
      "NEXT_PUBLIC_API_URL belum dikonfigurasi. Periksa berkas .env.local atau pengaturan environment."
    );
  }
  return API_URL;
}

export const GITHUB_REPO_URL =
  "https://github.com/zhafrandzaky/app-feedback-classifier";
export const HF_MODEL_URL =
  "https://huggingface.co/ziona-zyy/indobertweet-app-feedback-ewallet";
