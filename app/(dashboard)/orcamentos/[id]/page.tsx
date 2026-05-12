import { notFound } from "next/navigation";

import { OrcamentoForm } from "@/components/orcamentos/OrcamentoForm";
import { getBaseLookups } from "@/lib/data";
import { prisma } from "@/lib/prisma";

export default async function OrcamentoDetalhePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [orcamento, lookups] = await Promise.all([
    prisma.orcamento.findUnique({ where: { id } }),
    getBaseLookups(),
  ]);

  if (!orcamento) notFound();

  return (
    <OrcamentoForm
      clientes={lookups.clientes.map((item) => ({ id: item.id, nome: item.nome }))}
      usuarios={lookups.usuarios.map((item) => ({ id: item.id, nome: item.nome }))}
      orcamento={{
        id: orcamento.id,
        clienteId: orcamento.clienteId,
        valor: orcamento.valor.toString(),
        formaPagamento: orcamento.formaPagamento,
        temGarantia: orcamento.temGarantia,
        prazoGarantiaDias: orcamento.prazoGarantiaDias,
        prazoIniciarDias: orcamento.prazoIniciarDias,
        prazoEntregarDias: orcamento.prazoEntregarDias,
        oQueEstaIncluso: orcamento.oQueEstaIncluso ?? "",
        status: orcamento.status,
        aprovadoPorId: orcamento.aprovadoPorId ?? "",
        observacoes: orcamento.observacoes ?? "",
      }}
    />
  );
}
