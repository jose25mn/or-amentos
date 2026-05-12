"use client";

import { Download } from "lucide-react";

import { Button } from "@/components/ui/button";
import { downloadCSV } from "@/lib/utils";

export function ExportButton({
  filename,
  rows,
}: {
  filename: string;
  rows: Record<string, unknown>[];
}) {
  return (
    <Button type="button" variant="outline" onClick={() => downloadCSV(filename, rows)}>
      <Download className="mr-2 h-4 w-4" />
      Exportar CSV
    </Button>
  );
}
