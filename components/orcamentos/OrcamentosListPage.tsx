import { TipoOrcamento } from "@prisma/client";
import Link from "next/link";

import { OrcamentoTable } from "@/components/orcamentos/OrcamentoTable";
import { Button } from "@/components/ui/button";
import { getBaseLookups, getOrcamentos } from "@/lib/data";

export async function OrcamentosListPage({
  tipo,
  title,
  novoHref,
}: {
  tipo: TipoOrcamento;
  title: string;
  novoHref: string;
}) {
  const [orcamentos, lookups] = await Promise.all([getOrcamentos(), getBaseLookups()]);
  const filtered = orcamentos.filter((orcamento) => orcamento.tipo === tipo);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">{title}</h1>
          <p className="mt-1 text-sm text-[var(--muted-foreground)]">
            Gerencie os orçamentos desta área sem misturar os fluxos.
          </p>
        </div>
        <Link href={novoHref}>
          <Button>Novo orçamento</Button>
        </Link>
      </div>
      <OrcamentoTable
        orcamentos={filtered}
        fornecedores={lookups.fornecedores.map((item) => ({ id: item.id, nome: item.nome }))}
        usuarios={lookups.usuarios.map((item) => ({ id: item.id, nome: item.nome }))}
      />
    </div>
  );
}
