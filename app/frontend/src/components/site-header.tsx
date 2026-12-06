"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Layers } from "lucide-react";
import { ApiStatusBadge } from "@/components/api-status-badge";
import { ThemeToggle } from "@/components/theme-toggle";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "Klasifikasi" },
  { href: "/rekap", label: "Rekap" },
  { href: "/tentang", label: "Tentang model" },
] as const;

export function SiteHeader() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-surface/95 backdrop-blur-sm">
      <div className="mx-auto flex w-full max-w-[1200px] flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-6">
          <Link
            href="/"
            className="inline-flex min-w-0 items-center gap-2 text-sm font-semibold text-text-primary hover:text-brand-accent sm:text-base"
          >
            <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-[var(--radius-chip)] bg-brand-accent-soft text-brand-accent">
              <Layers className="size-4" aria-hidden="true" />
            </span>
            <span className="truncate">Klasifikasi Ulasan</span>
          </Link>

          <nav aria-label="Navigasi utama" className="hidden items-center gap-1 sm:flex">
            {NAV_ITEMS.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "rounded-[var(--radius-chip)] px-3 py-1.5 text-sm font-medium transition-colors",
                    active
                      ? "bg-brand-accent-soft text-brand-accent"
                      : "text-text-secondary hover:bg-surface-subtle hover:text-text-primary"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <ApiStatusBadge />
          <ThemeToggle />
        </div>

        <nav
          aria-label="Navigasi seluler"
          className="flex w-full items-center gap-1 border-t border-border/60 pt-2 sm:hidden"
        >
          {NAV_ITEMS.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex-1 rounded-[var(--radius-chip)] px-2 py-1.5 text-center text-xs font-medium whitespace-nowrap transition-colors",
                  active
                    ? "bg-brand-accent-soft text-brand-accent"
                    : "text-text-secondary hover:bg-surface-subtle hover:text-text-primary"
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
