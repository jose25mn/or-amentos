import { notFound } from "next/navigation";

import { ClienteHistorico } from "@/components/clientes/ClienteHistorico";
import { ClienteForm } from "@/components/clientes/ClienteForm";
import { DeleteButton } from "@/components/shared/DeleteButton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { decimalToNumber } from "@/lib/utils";
import { prisma } from "@/lib/prisma";

export default async function ClienteDetalhePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const cliente = await prisma.cliente.findUnique({
    where: { id },
    include: {
      orcamentos: {
        include: { cliente: true, aprovadoPor: true, itens: true },
        orderBy: { dataOrcamento: "desc" },
      },
    },
  });

  if (!cliente) notFound();

  return (
    <div className="space-y-6">
      <Card>
      <CardHeader>
        <CardTitle>Dados do cliente</CardTitle>
      </CardHeader>
      <CardContent>
        <ClienteForm
          cliente={{
            id: cliente.id,
            nome: cliente.nome,
            cnpj: cliente.cnpj ?? "",
            telefone: cliente.telefone ?? "",
            email: cliente.email ?? "",
            observacoes: cliente.observacoes ?? "",
            ativo: cliente.ativo,
          }}
        />
        <div className="mt-6">
          <DeleteButton endpoint={`/api/clientes/${cliente.id}`} label="Cliente" redirectTo="/clientes" />
        </div>
      </CardContent>
    </Card>
      <ClienteHistorico
        orcamentos={cliente.orcamentos.map((orcamento) => ({
          id: orcamento.id,
          nome: orcamento.nome,
          tipo: orcamento.tipo,
          compraGeradaId: orcamento.compraGeradaId,
          manutencaoGeradaId: orcamento.manutencaoGeradaId,
          clienteId: orcamento.clienteId,
          clienteNome: cliente.nome,
          dataOrcamento: orcamento.dataOrcamento.toISOString(),
          valor: decimalToNumber(orcamento.valor),
          frete: decimalToNumber(orcamento.frete),
          itens: orcamento.itens.map((item) => ({
            id: item.id,
            produto: item.produto,
            fabricante: item.fabricante,
            quantidade: item.quantidade,
            valorUnitario: decimalToNumber(item.valorUnitario),
            valorTotal: decimalToNumber(item.valorTotal),
          })),
          formaPagamento: orcamento.formaPagamento,
          temGarantia: orcamento.temGarantia,
          prazoGarantiaDias: orcamento.prazoGarantiaDias,
          prazoIniciarDias: orcamento.prazoIniciarDias,
          prazoEntregarDias: orcamento.prazoEntregarDias,
          oQueEstaIncluso: orcamento.oQueEstaIncluso,
          status: orcamento.status,
          aprovadoPorId: orcamento.aprovadoPorId,
          aprovadoPorNome: orcamento.aprovadoPor?.nome ?? null,
          dataAprovacao: orcamento.dataAprovacao?.toISOString() ?? null,
          observacoes: orcamento.observacoes,
        }))}
      />
    </div>
  );
}
