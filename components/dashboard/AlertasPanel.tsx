import Link from "next/link";
import { addDays } from "date-fns";
import { AlertTriangle, BellRing, ShieldAlert } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { CompraRow, OrcamentoRow } from "@/types";

export function AlertasPanel({
  boletos,
  entregas,
  garantias,
}: {
  boletos: CompraRow[];
  entregas: CompraRow[];
  garantias: OrcamentoRow[];
}) {
  return (
    <Card className="overflow-hidden">
      <CardHeader className="bg-[color:color-mix(in_srgb,var(--card)_82%,white_18%)]">
        <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--muted-foreground)]">Radar operacional</p>
            <CardTitle className="mt-2 text-2xl">Itens que exigem acao imediata</CardTitle>
          </div>
          <p className="max-w-xl text-sm text-[var(--muted-foreground)]">Financeiro, entregas e garantias reunidos em um bloco unico para reduzir perda de prazo.</p>
        </div>
      </CardHeader>
      <CardContent className="grid gap-4 md:grid-cols-3 md:gap-5">
        <AlertList
          icon={BellRing}
          title="Boletos"
          tone="amber"
          items={boletos.map((item) => ({
            id: item.id,
            href: `/compras/${item.id}`,
            title: item.fornecedorNome,
            meta: `${formatDate(item.proximoVencimentoBoleto ?? item.vencimentoBoleto)} • ${formatCurrency(item.valor)}`,
          }))}
        />
        <AlertList
          icon={AlertTriangle}
          title="Entregas atrasadas"
          tone="rose"
          items={entregas.map((item) => ({
            id: item.id,
            href: `/compras/${item.id}`,
            title: item.fornecedorNome,
            meta: `Prazo ${formatDate(item.prazoEntrega)}`,
          }))}
        />
        <AlertList
          icon={ShieldAlert}
          title="Garantias expirando"
          tone="teal"
          items={garantias.map((item) => ({
            id: item.id,
            href: `/orcamentos/${item.id}`,
            title: item.nome,
            meta: `Expira em ${formatDate(item.dataAprovacao ? addDays(new Date(item.dataAprovacao), item.prazoGarantiaDias ?? 0) : null)}`,
          }))}
        />
      </CardContent>
    </Card>
  );
}

function AlertList({
  icon: Icon,
  title,
  tone,
  items,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  tone: "amber" | "rose" | "teal";
  items: { id: string; href: string; title: string; meta: string }[];
}) {
  const toneMap = {
    amber: "border-amber-500/20 bg-amber-500/6",
    rose: "border-rose-500/20 bg-rose-500/6",
    teal: "border-teal-500/20 bg-teal-500/6",
  };
  const compact = title === "Boletos" || title === "Entregas atrasadas";

  return (
    <div className={`rounded-[24px] border p-4 ${toneMap[tone]}`}>
      <div className="mb-4 flex items-center gap-3">
        <div className="rounded-2xl bg-white/70 p-2 shadow-sm dark:bg-white/5">
          <Icon className="h-4 w-4" />
        </div>
        <h3 className="font-semibold">{title}</h3>
      </div>
      <div className="space-y-2.5">
        {items.length ? (
          items.map((item) => (
            <Link key={item.id} href={item.href} className={`block rounded-2xl border border-white/45 bg-white/55 transition hover:-translate-y-0.5 hover:border-[var(--primary)]/35 hover:bg-white/80 dark:border-white/8 dark:bg-white/4 dark:hover:bg-white/8 ${compact ? "px-3 py-2.5" : "px-3.5 py-3"}`}>
              <p className="truncate font-medium">{item.title}</p>
              <p className="mt-0.5 truncate text-sm text-[var(--muted-foreground)]">{item.meta}</p>
            </Link>
          ))
        ) : (
          <p className="text-sm text-[var(--muted-foreground)]">Nenhum alerta.</p>
        )}
      </div>
    </div>
  );
}
