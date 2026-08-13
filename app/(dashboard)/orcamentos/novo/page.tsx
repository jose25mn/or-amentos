import { TipoOrcamento } from "@prisma/client";

import { OrcamentoForm } from "@/components/orcamentos/OrcamentoForm";
import { getBaseLookups } from "@/lib/data";

export default async function NovoOrcamentoPage({
  searchParams,
}: {
  searchParams: Promise<{ tipo?: string }>;
}) {
  const [{ fornecedores, usuarios }, params] = await Promise.all([getBaseLookups(), searchParams]);
  const tipoDefault = params.tipo === TipoOrcamento.MANUTENCAO ? TipoOrcamento.MANUTENCAO : TipoOrcamento.COMPRA;

  return (
    <OrcamentoForm
      fornecedores={fornecedores.map((item) => ({ id: item.id, nome: item.nome }))}
      usuarios={usuarios.map((item) => ({ id: item.id, nome: item.nome }))}
      tipoDefault={tipoDefault}
      redirectPath={tipoDefault === TipoOrcamento.MANUTENCAO ? "/orcamentos/manutencoes" : "/orcamentos/compras"}
    />
  );
}
