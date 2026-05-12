import Link from "next/link";
import { StatusOrcamento } from "@prisma/client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { orcamentoStatusLabels } from "@/lib/data";
import { formatCurrency } from "@/lib/utils";
import type { OrcamentoRow } from "@/types";

export function OrcamentoPipeline({ orcamentos }: { orcamentos: OrcamentoRow[] }) {
  return (
    <div className="grid gap-4 xl:grid-cols-4 2xl:grid-cols-7">
      {Object.values(StatusOrcamento).map((status) => {
        const items = orcamentos.filter((orcamento) => orcamento.status === status);
        return (
          <Card key={status}>
            <CardHeader>
              <CardTitle className="text-base">
                {orcamentoStatusLabels[status]} ({items.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {items.length ? (
                items.map((item) => (
                  <Link key={item.id} href={`/orcamentos/${item.id}`} className="block rounded-xl border p-3 hover:border-[var(--primary)]">
                    <p className="font-medium">{item.clienteNome}</p>
                    <p className="text-sm text-[var(--muted-foreground)]">{formatCurrency(item.valor)}</p>
                  </Link>
                ))
              ) : (
                <p className="text-sm text-[var(--muted-foreground)]">Sem itens</p>
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
