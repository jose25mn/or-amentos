import Link from "next/link";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { OrcamentoRow } from "@/types";

export function ClienteHistorico({ orcamentos }: { orcamentos: OrcamentoRow[] }) {
  const total = orcamentos.length;
  const aprovados = orcamentos.filter((item) => item.status === "APROVADO" || item.status === "CONCLUIDO" || item.status === "EM_EXECUCAO");
  const totalAprovado = aprovados.reduce((acc, item) => acc + item.valor, 0);
  const ticketMedio = total ? orcamentos.reduce((acc, item) => acc + item.valor, 0) / total : 0;
  const ultimo = orcamentos[0];

  return (
    <div className="space-y-6">
      <section className="grid gap-4 md:grid-cols-4">
        <Stat title="Taxa de aprovação" value={`${total ? Math.round((aprovados.length / total) * 100) : 0}%`} />
        <Stat title="Ticket médio" value={formatCurrency(ticketMedio)} />
        <Stat title="Total aprovado" value={formatCurrency(totalAprovado)} />
        <Stat title="Último orçamento" value={ultimo ? formatDate(ultimo.dataOrcamento) : "-"} />
      </section>
      <Card>
        <CardHeader>
          <CardTitle>Histórico completo</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {orcamentos.length ? (
            orcamentos.map((orcamento) => (
              <Link key={orcamento.id} href={`/orcamentos/${orcamento.id}`} className="block rounded-xl border p-4 hover:border-[var(--primary)]">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-medium">{formatDate(orcamento.dataOrcamento)}</p>
                    <p className="text-sm text-[var(--muted-foreground)]">{orcamento.status}</p>
                  </div>
                  <p className="font-semibold">{formatCurrency(orcamento.valor)}</p>
                </div>
              </Link>
            ))
          ) : (
            <p className="text-sm text-[var(--muted-foreground)]">Nenhum orçamento para este cliente.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function Stat({ title, value }: { title: string; value: string }) {
  return (
    <Card>
      <CardContent className="space-y-2 p-4">
        <p className="text-sm text-[var(--muted-foreground)]">{title}</p>
        <p className="text-2xl font-semibold">{value}</p>
      </CardContent>
    </Card>
  );
}
