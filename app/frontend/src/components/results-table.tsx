"use client";

import * as React from "react";
import { ArrowUpDown, ChevronLeft, ChevronRight } from "lucide-react";
import { LabelChip } from "@/components/label-chip";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { ExportablePrediction } from "@/lib/csv-export";
import { formatInteger, formatPercent } from "@/lib/format";

interface ResultsTableProps {
  rows: ExportablePrediction[];
}

type SortKey = "index" | "label" | "confidence" | "app";
type SortDirection = "asc" | "desc";

const PAGE_SIZE = 20;
const SNIPPET_LIMIT = 96;

interface IndexedRow {
  originalIndex: number;
  item: ExportablePrediction;
}

export function ResultsTable({ rows }: ResultsTableProps) {
  const [sortKey, setSortKey] = React.useState<SortKey>("index");
  const [sortDirection, setSortDirection] = React.useState<SortDirection>("asc");
  const [page, setPage] = React.useState(1);
  const [expandedRows, setExpandedRows] = React.useState<Set<number>>(
    () => new Set()
  );

  const hasAppColumn = React.useMemo(
    () => rows.some((row) => Boolean(row.app && row.app.trim().length > 0)),
    [rows]
  );

  const sortedRows = React.useMemo<IndexedRow[]>(() => {
    const indexed = rows.map((item, idx) => ({
      originalIndex: idx + 1,
      item,
    }));

    indexed.sort((a, b) => {
      let cmp = 0;
      if (sortKey === "index") {
        cmp = a.originalIndex - b.originalIndex;
      } else if (sortKey === "label") {
        cmp = a.item.label.localeCompare(b.item.label, "id");
      } else if (sortKey === "confidence") {
        cmp = a.item.confidence - b.item.confidence;
      } else if (sortKey === "app") {
        cmp = (a.item.app ?? "").localeCompare(b.item.app ?? "", "id");
      }
      return sortDirection === "asc" ? cmp : -cmp;
    });

    return indexed;
  }, [rows, sortKey, sortDirection]);

  const totalPages = Math.max(1, Math.ceil(sortedRows.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startOffset = (safePage - 1) * PAGE_SIZE;
  const pageRows = sortedRows.slice(startOffset, startOffset + PAGE_SIZE);

  const handleSort = (nextKey: SortKey) => {
    if (sortKey === nextKey) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(nextKey);
      setSortDirection(nextKey === "confidence" ? "desc" : "asc");
    }
    setPage(1);
  };

  const toggleExpand = (originalIndex: number) => {
    setExpandedRows((prev) => {
      const next = new Set(prev);
      if (next.has(originalIndex)) {
        next.delete(originalIndex);
      } else {
        next.add(originalIndex);
      }
      return next;
    });
  };

  const getAriaSort = (
    key: SortKey
  ): "ascending" | "descending" | "none" => {
    if (sortKey !== key) {
      return "none";
    }
    return sortDirection === "asc" ? "ascending" : "descending";
  };

  if (rows.length === 0) {
    return null;
  }

  return (
    <div className="space-y-3">
      <div className="max-h-[520px] w-full overflow-auto rounded-[var(--radius-panel)] border border-border bg-surface">
        <Table className="text-[14px]">
          <TableHeader className="sticky top-0 z-10 bg-surface-subtle">
            <TableRow className="border-border hover:bg-surface-subtle">
              <TableHead
                aria-sort={getAriaSort("index")}
                className="w-16 whitespace-nowrap"
              >
                <button
                  type="button"
                  onClick={() => handleSort("index")}
                  className="inline-flex items-center gap-1 font-medium text-text-primary hover:text-brand-accent"
                >
                  <span>No</span>
                  <ArrowUpDown className="size-3.5" aria-hidden="true" />
                </button>
              </TableHead>
              <TableHead className="min-w-[220px] font-medium text-text-primary">
                Ulasan
              </TableHead>
              <TableHead
                aria-sort={getAriaSort("label")}
                className="whitespace-nowrap"
              >
                <button
                  type="button"
                  onClick={() => handleSort("label")}
                  className="inline-flex items-center gap-1 font-medium text-text-primary hover:text-brand-accent"
                >
                  <span>Kategori</span>
                  <ArrowUpDown className="size-3.5" aria-hidden="true" />
                </button>
              </TableHead>
              <TableHead
                aria-sort={getAriaSort("confidence")}
                className="text-right whitespace-nowrap"
              >
                <button
                  type="button"
                  onClick={() => handleSort("confidence")}
                  className="ml-auto inline-flex items-center gap-1 font-medium text-text-primary hover:text-brand-accent"
                >
                  <span>Tingkat keyakinan</span>
                  <ArrowUpDown className="size-3.5" aria-hidden="true" />
                </button>
              </TableHead>
              <TableHead className="whitespace-nowrap font-medium text-text-primary">
                Label kedua
              </TableHead>
              {hasAppColumn && (
                <TableHead
                  aria-sort={getAriaSort("app")}
                  className="whitespace-nowrap"
                >
                  <button
                    type="button"
                    onClick={() => handleSort("app")}
                    className="inline-flex items-center gap-1 font-medium text-text-primary hover:text-brand-accent"
                  >
                    <span>Aplikasi</span>
                    <ArrowUpDown className="size-3.5" aria-hidden="true" />
                  </button>
                </TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {pageRows.map(({ originalIndex, item }) => {
              const isLong = item.text.length > SNIPPET_LIMIT;
              const isExpanded = expandedRows.has(originalIndex);
              const displayedText =
                isLong && !isExpanded
                  ? `${item.text.slice(0, SNIPPET_LIMIT)}...`
                  : item.text;

              return (
                <TableRow
                  key={`${originalIndex}-${item.text.slice(0, 16)}`}
                  className="border-border/70 align-top"
                >
                  <TableCell className="font-mono text-xs text-text-muted tabular-nums">
                    {formatInteger(originalIndex)}
                  </TableCell>
                  <TableCell className="max-w-md whitespace-normal text-text-primary">
                    <p className="break-words">{displayedText}</p>
                    {isLong && (
                      <button
                        type="button"
                        onClick={() => toggleExpand(originalIndex)}
                        className="mt-1 text-xs font-medium text-brand-accent hover:underline"
                      >
                        {isExpanded ? "Ringkas" : "Lihat penuh"}
                      </button>
                    )}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    <LabelChip label={item.label} size="sm" />
                  </TableCell>
                  <TableCell className="text-right font-mono font-medium text-text-primary tabular-nums whitespace-nowrap">
                    {formatPercent(item.confidence, 1)}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {item.second_label ? (
                      <div className="flex items-center gap-1.5">
                        <LabelChip label={item.second_label.label} size="sm" />
                        <span className="font-mono text-xs text-text-secondary tabular-nums">
                          {formatPercent(item.second_label.probability, 1)}
                        </span>
                      </div>
                    ) : (
                      <span className="text-xs text-text-muted">-</span>
                    )}
                  </TableCell>
                  {hasAppColumn && (
                    <TableCell className="whitespace-nowrap text-xs font-medium text-text-secondary">
                      {item.app && item.app.trim().length > 0 ? item.app : "-"}
                    </TableCell>
                  )}
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      <div className="flex flex-col gap-2 text-xs text-text-secondary sm:flex-row sm:items-center sm:justify-between">
        <span className="font-mono tabular-nums">
          Menampilkan {formatInteger(startOffset + 1)}-
          {formatInteger(Math.min(startOffset + PAGE_SIZE, sortedRows.length))}{" "}
          dari {formatInteger(sortedRows.length)} ulasan
        </span>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={safePage <= 1}
            onClick={() => setPage((prev) => Math.max(1, prev - 1))}
            className="rounded-[var(--radius-chip)]"
          >
            <ChevronLeft className="size-3.5" aria-hidden="true" />
            <span>Sebelumnya</span>
          </Button>
          <span className="font-mono tabular-nums">
            Halaman {safePage} / {totalPages}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={safePage >= totalPages}
            onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
            className="rounded-[var(--radius-chip)]"
          >
            <span>Berikutnya</span>
            <ChevronRight className="size-3.5" aria-hidden="true" />
          </Button>
        </div>
      </div>
    </div>
  );
}
