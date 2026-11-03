import Link from "next/link";

import { OrcamentoStatusBadge } from "@/components/orcamentos/OrcamentoStatusBadge";
import { EmptyState } from "@/components/shared/EmptyState";
import { numeroDoc, STATUS_APROVADOS } from "@/lib/labels";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { OrcamentoRow } from "@/types";

export function ClienteHistorico({ orcamentos }: { orcamentos: OrcamentoRow[] }) {
  const aprovados = orcamentos.filter((item) => STATUS_APROVADOS.includes(item.status));
  const decididos = orcamentos.filter((item) => STATUS_APROVADOS.includes(item.status) || item.status === "REPROVADO");
  const totalAprovado = aprovados.reduce((acc, item) => acc + item.valor, 0);

  return (
    <div className="space-y-4">
      <dl className="grid grid-cols-3 gap-px overflow-hidden rounded-[10px] border bg-[var(--border)]">
        <Stat rotulo="Orçamentos" valor={String(orcamentos.length)} />
        <Stat rotulo="Aprovação" valor={decididos.length ? `${Math.round((aprovados.length / decididos.length) * 100)}%` : "—"} />
        <Stat rotulo="Total aprovado" valor={formatCurrency(totalAprovado)} />
      </dl>
      {orcamentos.length ? (
        <ul className="divide-y overflow-hidden rounded-[10px] border bg-[var(--card)]">
          {orcamentos.map((item) => (
            <li key={item.id}>
              <Link href={`/orcamentos/${item.id}`} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-[var(--muted)]/60">
                <span className="min-w-0">
                  <span className="block truncate font-medium">
                    <span className="mr-2 font-display font-bold text-[var(--primary)] tabular">{numeroDoc(item.numero)}</span>
                    {item.titulo}
                  </span>
                  <span className="block text-sm text-[var(--muted-foreground)] tabular">{formatDate(item.dataOrcamento)}</span>
                </span>
                <span className="flex shrink-0 flex-col items-end gap-1">
                  <span className="font-semibold tabular">{formatCurrency(item.valor)}</span>
                  <OrcamentoStatusBadge status={item.status} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title="Sem orçamentos para este cliente" />
      )}
    </div>
  );
}

function Stat({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <div className="bg-[var(--card)] px-4 py-3">
      <dt className="text-sm text-[var(--muted-foreground)]">{rotulo}</dt>
      <dd className="mt-0.5 font-display text-xl font-bold tabular">{valor}</dd>
    </div>
  );
}
