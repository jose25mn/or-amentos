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

export function parseCurrencyInput(value: string) {
  const digits = value.replace(/\D/g, "");
  return (Number(digits) / 100).toFixed(2);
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

export function formatDateInput(date?: Date | string | null) {
  if (!date) return "";
  return format(new Date(date), "yyyy-MM-dd");
}

export async function erroDaResposta(response: Response, padrao: string) {
  try {
    const body = (await response.json()) as { error?: string };
    return body.error ?? padrao;
  } catch {
    return padrao;
  }
}

export function formatQuantidade(value: number) {
  return new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 3 }).format(value);
}

/** Converte "1.234,56" ou "1234.56" para número. */
export function parseNumeroBR(value: string) {
  const limpo = value.trim().replace(/\s/g, "");
  if (!limpo) return 0;
  const normalizado = limpo.includes(",") ? limpo.replace(/\./g, "").replace(",", ".") : limpo;
  const parsed = Number(normalizado);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function formatDateLong(value?: Date | string | null) {
  if (!value) return "-";
  return format(new Date(value), "d 'de' MMMM 'de' yyyy", { locale: ptBR });
}

/** "2026-11-03" → Date ao meio-dia UTC, para não virar o dia anterior no fuso do Brasil. */
export function dataDoInput(value: string) {
  return new Date(`${value.slice(0, 10)}T12:00:00.000Z`);
}

/** Verdadeiro se a data foi há menos de `ms` (padrão: 1 minuto). */
export function aconteceuHaPouco(date: Date | null | undefined, ms = 60_000) {
  return !!date && Date.now() - date.getTime() < ms;
}
