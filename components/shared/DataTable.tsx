"use client";

import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight } from "lucide-react";
import { useMemo, useState } from "react";

import { cn } from "@/lib/utils";

export type ColumnDef<T> = {
  key: string;
  title: string;
  sortable?: boolean;
  align?: "left" | "right";
  className?: string;
  render: (row: T) => React.ReactNode;
  sortValue?: (row: T) => string | number | Date | null;
};

export function DataTable<T extends { id: string }>({
  rows,
  columns,
  pageSize = 25,
  defaultSort,
  empty,
  footer,
  mobileCard,
  onRowClick,
}: {
  rows: T[];
  columns: ColumnDef<T>[];
  pageSize?: number;
  defaultSort?: { key: string; direction: "asc" | "desc" };
  empty: React.ReactNode;
  footer?: React.ReactNode;
  mobileCard: (row: T) => React.ReactNode;
  onRowClick?: (row: T) => void;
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
      const l = left instanceof Date ? left.getTime() : left;
      const r = right instanceof Date ? right.getTime() : right;
      const comparison = typeof l === "string" && typeof r === "string" ? l.localeCompare(r, "pt-BR") : l > r ? 1 : -1;
      return direction === "asc" ? comparison : -comparison;
    });
  }, [columns, direction, rows, sortKey]);

  const totalPages = Math.max(1, Math.ceil(sortedRows.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pagedRows = sortedRows.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  if (!rows.length) return <>{empty}</>;

  return (
    <div className="overflow-hidden rounded-[10px] border bg-[var(--card)]">
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-[var(--muted-foreground)]">
              {columns.map((column) => {
                const sorted = sortKey === column.key;
                return (
                  <th
                    key={column.key}
                    scope="col"
                    aria-sort={sorted ? (direction === "asc" ? "ascending" : "descending") : undefined}
                    className={cn("px-4 py-2.5 font-medium", column.align === "right" ? "text-right" : "text-left")}
                  >
                    {column.sortable ? (
                      <button
                        type="button"
                        className={cn("inline-flex items-center gap-1 hover:text-[var(--foreground)]", sorted && "text-[var(--foreground)]")}
                        onClick={() => {
                          if (sorted) setDirection((value) => (value === "asc" ? "desc" : "asc"));
                          else {
                            setSortKey(column.key);
                            setDirection("asc");
                          }
                        }}
                      >
                        {column.title}
                        {sorted ? direction === "asc" ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" /> : null}
                      </button>
                    ) : (
                      column.title
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {pagedRows.map((row) => (
              <tr
                key={row.id}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={cn("border-b last:border-b-0", onRowClick && "cursor-pointer hover:bg-[var(--muted)]/60")}
              >
                {columns.map((column) => (
                  <td
                    key={column.key}
                    className={cn("px-4 py-3 align-middle", column.align === "right" && "text-right tabular", column.className)}
                  >
                    {column.render(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="divide-y md:hidden">
        {pagedRows.map((row) => (
          <div key={row.id}>{mobileCard(row)}</div>
        ))}
      </div>

      {footer || totalPages > 1 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3 text-sm">
          <div>{footer}</div>
          {totalPages > 1 ? (
            <div className="flex items-center gap-2 text-[var(--muted-foreground)]">
              <span className="tabular">
                Página {currentPage} de {totalPages}
              </span>
              <button
                type="button"
                aria-label="Página anterior"
                className="rounded p-1.5 hover:bg-[var(--muted)] disabled:opacity-40"
                onClick={() => setPage(Math.max(1, currentPage - 1))}
                disabled={currentPage === 1}
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Próxima página"
                className="rounded p-1.5 hover:bg-[var(--muted)] disabled:opacity-40"
                onClick={() => setPage(Math.min(totalPages, currentPage + 1))}
                disabled={currentPage === totalPages}
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
