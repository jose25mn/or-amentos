import Link from "next/link";
import { addDays } from "date-fns";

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
    <Card>
      <CardHeader>
        <CardTitle>Alertas operacionais</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-6 lg:grid-cols-3">
        <AlertList
          title="Boletos"
          items={boletos.map((item) => ({
            id: item.id,
            href: `/compras/${item.id}`,
            text: `${item.fornecedorNome} • ${formatDate(item.vencimentoBoleto)} • ${formatCurrency(item.valor)}`,
          }))}
        />
        <AlertList
          title="Entregas atrasadas"
          items={entregas.map((item) => ({
            id: item.id,
            href: `/compras/${item.id}`,
            text: `${item.fornecedorNome} • prazo ${formatDate(item.prazoEntrega)}`,
          }))}
        />
        <AlertList
          title="Garantias expirando"
          items={garantias.map((item) => ({
            id: item.id,
            href: `/orcamentos/${item.id}`,
            text: `${item.clienteNome} • expira em ${formatDate(item.dataAprovacao ? addDays(new Date(item.dataAprovacao), item.prazoGarantiaDias ?? 0) : null)}`,
          }))}
        />
      </CardContent>
    </Card>
  );
}

function AlertList({
  title,
  items,
}: {
  title: string;
  items: { id: string; href: string; text: string }[];
}) {
  return (
    <div>
      <h3 className="mb-3 font-medium">{title}</h3>
      <div className="space-y-2">
        {items.length ? (
          items.map((item) => (
            <Link key={item.id} href={item.href} className="block rounded-xl border px-3 py-2 text-sm hover:border-[var(--primary)]">
              {item.text}
            </Link>
          ))
        ) : (
          <p className="text-sm text-[var(--muted-foreground)]">Nenhum alerta.</p>
        )}
      </div>
    </div>
  );
}
