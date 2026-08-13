import { notFound } from "next/navigation";
import { TipoOrcamento } from "@prisma/client";

import { OrcamentoForm } from "@/components/orcamentos/OrcamentoForm";
import { getBaseLookups } from "@/lib/data";
import { prisma } from "@/lib/prisma";

export default async function OrcamentoDetalhePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [orcamento, lookups] = await Promise.all([
    prisma.orcamento.findUnique({ where: { id }, include: { compraGerada: true, itens: true } }),
    getBaseLookups(),
  ]);

  if (!orcamento) notFound();

  return (
    <OrcamentoForm
      fornecedores={lookups.fornecedores.map((item) => ({ id: item.id, nome: item.nome }))}
      usuarios={lookups.usuarios.map((item) => ({ id: item.id, nome: item.nome }))}
      redirectPath={orcamento.tipo === TipoOrcamento.MANUTENCAO ? "/orcamentos/manutencoes" : "/orcamentos/compras"}
      orcamento={{
        id: orcamento.id,
        nome: orcamento.nome,
        tipo: orcamento.tipo,
        valor: orcamento.valor.toString(),
        frete: orcamento.frete.toString(),
        itens: orcamento.itens.map((item) => ({
          id: item.id,
          produto: item.produto,
          fabricante: item.fabricante ?? "",
          quantidade: item.quantidade,
          valorUnitario: item.valorUnitario.toString(),
        })),
        formaPagamento: orcamento.formaPagamento,
        temGarantia: orcamento.temGarantia,
        prazoGarantiaDias: orcamento.prazoGarantiaDias,
        prazoIniciarDias: orcamento.prazoIniciarDias,
        prazoEntregarDias: orcamento.prazoEntregarDias,
        oQueEstaIncluso: orcamento.oQueEstaIncluso ?? "",
        status: orcamento.status,
        aprovadoPorId: orcamento.aprovadoPorId ?? "",
        observacoes: orcamento.observacoes ?? "",
        compraNome: orcamento.compraGerada?.nome ?? orcamento.nome,
        compraFornecedorId: orcamento.compraGerada?.fornecedorId ?? "",
        compraDataCompra: orcamento.compraGerada?.dataCompra.toISOString().slice(0, 10) ?? new Date().toISOString().slice(0, 10),
        compraPrazoEntrega: orcamento.compraGerada?.prazoEntrega?.toISOString().slice(0, 10) ?? "",
        compraStatus: orcamento.compraGerada?.status,
        compraFormaPagamento: orcamento.compraGerada?.formaPagamento ?? orcamento.formaPagamento,
        compraVencimentoBoleto: orcamento.compraGerada?.vencimentoBoleto?.toISOString().slice(0, 10) ?? "",
        compraValor: orcamento.compraGerada?.valor.toString() ?? orcamento.valor.toString(),
      }}
    />
  );
}
