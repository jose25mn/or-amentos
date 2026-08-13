import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

type ClassValue = string | false | null | undefined;

export function cn(...inputs: ClassValue[]) {
  return inputs.filter(Boolean).join(" ");
}

export function formatCurrency(value: number | string) {
  const parsed = typeof value === "string" ? Number(value) : value;
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(Number.isNaN(parsed) ? 0 : parsed);
}

export function formatDate(value?: Date | string | null) {
  if (!value) return "-";
  return format(new Date(value), "dd/MM/yyyy", { locale: ptBR });
}

export function formatDateTime(value?: Date | string | null) {
  if (!value) return "-";
  return format(new Date(value), "dd/MM/yyyy HH:mm", { locale: ptBR });
}

export function parseCurrencyInput(value: string): string {
  if (!value) return "";
  // Support comma as decimal separator (Brazilian Portuguese)
  const withDot = value.replace(",", ".");
  // Remove everything except digits and dots
  const cleaned = withDot.replace(/[^\d.]/g, "");
  // Keep only the first dot as decimal separator
  const firstDot = cleaned.indexOf(".");
  if (firstDot === -1) return cleaned;
  const intPart = cleaned.slice(0, firstDot);
  // Limit to 2 decimal places
  const decPart = cleaned.slice(firstDot + 1).replace(/\./g, "").slice(0, 2);
  return intPart + "." + decPart;
}

export function formatCurrencyInput(value: string): string {
  if (!value) return "0.00";
  const num = parseFloat(value.replace(",", "."));
  return isNaN(num) ? "0.00" : num.toFixed(2);
}

export function downloadCSV(filename: string, rows: Record<string, unknown>[]) {
  const headers = rows.length ? Object.keys(rows[0]) : [];
  const csv = [
    headers.join(";"),
    ...rows.map((row) =>
      headers
        .map((header) => {
          const value = row[header] ?? "";
          return `"${String(value).replaceAll('"', '""')}"`;
        })
        .join(";"),
    ),
  ].join("\n");

  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
  URL.revokeObjectURL(link.href);
}

export function decimalToNumber(value: { toString(): string } | number | string) {
  return Number(typeof value === "number" ? value : value.toString());
}

export function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

export function formatDatetimeLocal(date?: Date | string | null) {
  if (!date) return "";
  return format(new Date(date), "yyyy-MM-dd");
}
export function formatDatetimeLocalMinute(date?: Date | string | null) {
  if (!date) return "";
  return format(new Date(date), "yyyy-MM-dd'T'HH:mm");
}
