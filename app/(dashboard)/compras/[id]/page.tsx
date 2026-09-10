import { notFound } from "next/navigation";

import { CompraForm } from "@/components/compras/CompraForm";
import { codigoPedido } from "@/lib/pedidos/regras";
import { prisma } from "@/lib/prisma";

export default async function CompraDetalhePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [compra, fornecedores] = await Promise.all([
    prisma.compra.findUnique({ where: { id }, include: { itens: true, pedidoOrigem: { select: { id: true, numero: true } } } }),
    prisma.fornecedor.findMany({ where: { ativo: true }, orderBy: { nome: "asc" }, select: { id: true, nome: true } }),
  ]);

  if (!compra) notFound();

  return (
    <CompraForm
      fornecedores={fornecedores}
      pedidoOrigem={compra.pedidoOrigem ? { id: compra.pedidoOrigem.id, codigo: codigoPedido(compra.pedidoOrigem.numero) } : null}
      compra={{
        id: compra.id,
        nome: compra.nome,
        fornecedorId: compra.fornecedorId,
        dataCompra: compra.dataCompra.toISOString(),
        prazoEntrega: compra.prazoEntrega?.toISOString() ?? "",
        status: compra.status,
        formaPagamento: compra.formaPagamento,
        vencimentoBoleto: compra.vencimentoBoleto?.toISOString() ?? "",
        recorrente: compra.recorrente,
        frequenciaRecorrencia: compra.frequenciaRecorrencia,
        avisoDiasAntes: compra.avisoDiasAntes,
        notificarEmail: compra.notificarEmail,
        notificarWhatsapp: compra.notificarWhatsapp,
        whatsappDestino: compra.whatsappDestino ?? "",
        valor: compra.valor.toString(),
        frete: compra.frete.toString(),
        desconto: compra.desconto.toString(),
        recebidoPor: compra.recebidoPor ?? "",
        recebidoEm: compra.recebidoEm?.toISOString() ?? "",
        recebimentoOk: compra.recebimentoOk ?? undefined,
        notaFiscal: compra.notaFiscal ?? "",
        numeroRnc: compra.numeroRnc ?? "",
        itens: compra.itens.map((item) => ({
          id: item.id,
          produto: item.produto,
          fabricante: item.fabricante ?? "",
          quantidade: item.quantidade,
          valorUnitario: item.valorUnitario.toString(),
        })),
        observacoes: compra.observacoes ?? "",
      }}
    />
  );
}
