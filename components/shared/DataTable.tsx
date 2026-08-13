"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export type ColumnDef<T> = {
  key: string;
  title: string;
  sortable?: boolean;
  render: (row: T) => React.ReactNode;
  sortValue?: (row: T) => string | number | Date | null;
  mobileLabel?: string;
};

export function DataTable<T>({
  rows,
  columns,
  pageSize = 20,
  defaultSort,
  emptyMessage,
  footer,
  mobileCard,
}: {
  rows: T[];
  columns: ColumnDef<T>[];
  pageSize?: number;
  defaultSort?: { key: string; direction: "asc" | "desc" };
  emptyMessage: string;
  footer?: React.ReactNode;
  mobileCard: (row: T) => React.ReactNode;
}) {
  const [sortKey, setSortKey] = useState(defaultSort?.key ?? columns[0]?.key);
  const [direction, setDirection] = useState<"asc" | "desc">(defaultSort?.direction ?? "asc");
  const [page, setPage] = useState(1);

  const sortedRows = useMemo(() => {
    const column = columns.find((item) => item.key === sortKey);
    if (!column?.sortValue) return rows;

    return [...rows].sort((a, b) => {
      const left = column.sortValue?.(a);
      const right = column.sortValue?.(b);
      if (left === right) return 0;
      if (left === null || left === undefined) return 1;
      if (right === null || right === undefined) return -1;
      const leftValue = left instanceof Date ? left.getTime() : left;
      const rightValue = right instanceof Date ? right.getTime() : right;
      const comparison = leftValue > rightValue ? 1 : -1;
      return direction === "asc" ? comparison : -comparison;
    });
  }, [columns, direction, rows, sortKey]);

  const totalPages = Math.max(1, Math.ceil(sortedRows.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pagedRows = sortedRows.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return (
    <Card className="overflow-hidden">
      <CardContent className="p-0">
        <div className="hidden md:block">
          <table className="w-full text-sm">
            <thead className="bg-white/28 backdrop-blur-sm dark:bg-white/4">
              <tr>
                {columns.map((column) => (
                  <th key={column.key} className="px-5 py-4 text-left text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--muted-foreground)]">
                    {column.sortable ? (
                      <button
                        type="button"
                        className="transition hover:text-[var(--foreground)]"
                        onClick={() => {
                          if (sortKey === column.key) {
                            setDirection((value) => (value === "asc" ? "desc" : "asc"));
                          } else {
                            setSortKey(column.key);
                            setDirection("asc");
                          }
                        }}
                      >
                        {column.title}
                      </button>
                    ) : (
                      column.title
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {pagedRows.length ? (
                pagedRows.map((row, index) => (
                  <tr key={index} className={cn("border-t border-[var(--border)]/55", index % 2 === 0 ? "bg-transparent" : "bg-white/14 dark:bg-white/3")}>
                    {columns.map((column) => (
                      <td key={column.key} className="px-5 py-4 align-top">
                        {column.render(row)}
                      </td>
                    ))}
                  </tr>
                ))
              ) : (
                <tr>
                  <td className="px-5 py-8 text-center text-[var(--muted-foreground)]" colSpan={columns.length}>
                    {emptyMessage}
                  </td>
                </tr>
              )}
            </tbody>
            {footer ? (
              <tfoot>
                <tr>
                  <td className="border-t border-[var(--border)]/55 px-5 py-4" colSpan={columns.length}>
                    {footer}
                  </td>
                </tr>
              </tfoot>
            ) : null}
          </table>
        </div>

        <div className="space-y-3 p-4 md:hidden">
          {pagedRows.length ? pagedRows.map((row, index) => <div key={index}>{mobileCard(row)}</div>) : <p>{emptyMessage}</p>}
        </div>

        <div className="flex items-center justify-between border-t border-[var(--border)]/55 px-3 py-3 text-sm text-[var(--muted-foreground)] md:px-5 md:py-4">
          <span className="text-xs md:text-sm">
            Pág {currentPage} / {totalPages}
          </span>
          <div className="flex gap-1.5 md:gap-2">
            <Button variant="outline" size="icon" onClick={() => setPage((value) => Math.max(1, value - 1))} disabled={currentPage === 1}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="icon" onClick={() => setPage((value) => Math.min(totalPages, value + 1))} disabled={currentPage === totalPages}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
