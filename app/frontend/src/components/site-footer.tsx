import { Box, GitBranch } from "lucide-react";
import { GITHUB_REPO_URL, HF_MODEL_URL } from "@/lib/config";

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-surface">
      <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-3 px-4 py-5 text-sm text-text-secondary sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p>Kelompok 2 Praktikum NLP</p>
        <div className="flex flex-wrap items-center gap-4">
          <a
            href={GITHUB_REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-text-secondary hover:text-brand-accent"
          >
            <GitBranch className="size-4" aria-hidden="true" />
            <span>GitHub</span>
          </a>
          <a
            href={HF_MODEL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-text-secondary hover:text-brand-accent"
          >
            <Box className="size-4" aria-hidden="true" />
            <span>Model Hugging Face</span>
          </a>
        </div>
      </div>
    </footer>
  );
}
