"use client";

import { Download } from "lucide-react";

import { Button } from "@/components/ui/button";
import { downloadCSV } from "@/lib/utils";

export function ExportButton({ filename, rows, label = "Exportar CSV" }: { filename: string; rows: Record<string, unknown>[]; label?: string }) {
  return (
    <Button variant="outline" onClick={() => downloadCSV(filename, rows)} disabled={!rows.length}>
      <Download /> {label}
    </Button>
  );
}
