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
    <Card>
      <CardContent className="p-0">
        <div className="hidden md:block">
          <table className="w-full text-sm">
            <thead className="bg-slate-100 dark:bg-slate-900">
              <tr>
                {columns.map((column) => (
                  <th key={column.key} className="px-4 py-3 text-left font-medium">
                    {column.sortable ? (
                      <button
                        type="button"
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
                  <tr key={index} className={cn(index % 2 === 0 ? "bg-transparent" : "bg-slate-50 dark:bg-slate-950/40")}>
                    {columns.map((column) => (
                      <td key={column.key} className="px-4 py-3 align-top">
                        {column.render(row)}
                      </td>
                    ))}
                  </tr>
                ))
              ) : (
                <tr>
                  <td className="px-4 py-6 text-center text-[var(--muted-foreground)]" colSpan={columns.length}>
                    {emptyMessage}
                  </td>
                </tr>
              )}
            </tbody>
            {footer ? <tfoot><tr><td className="px-4 py-3" colSpan={columns.length}>{footer}</td></tr></tfoot> : null}
          </table>
        </div>

        <div className="space-y-3 p-4 md:hidden">
          {pagedRows.length ? pagedRows.map((row, index) => <div key={index}>{mobileCard(row)}</div>) : <p>{emptyMessage}</p>}
        </div>

        <div className="flex items-center justify-between border-t px-4 py-3 text-sm">
          <span>
            Página {currentPage} de {totalPages}
          </span>
          <div className="flex gap-2">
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
