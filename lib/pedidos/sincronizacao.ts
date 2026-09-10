import { Prisma, StatusCompra, StatusPedido } from "@prisma/client";

import { notificarSolicitante } from "@/lib/pedidos/notificacoes";

type RecebimentoAnterior = { status: StatusCompra; recebimentoOk: boolean | null } | null;

// Quando a compra gerada por um pedido e recebida, o pedido acompanha:
// inspecao aprovada -> ATENDIDO; inspecao reprovada -> registra a pendencia (RNC) no historico.
export async function sincronizarPedidoComRecebimento(tx: Prisma.TransactionClient, compraId: string, anterior: RecebimentoAnterior) {
  const compra = await tx.compra.findUnique({
    where: { id: compraId },
    select: { status: true, recebimentoOk: true, notaFiscal: true, numeroRnc: true, recebidoPor: true, pedidoOrigem: { select: { id: true, status: true } } },
  });
  const pedido = compra?.pedidoOrigem;
  if (!compra || !pedido || compra.status !== StatusCompra.CHEGOU) return null;
  if (anterior && anterior.status === compra.status && anterior.recebimentoOk === compra.recebimentoOk) return null;

  const detalhes = [compra.notaFiscal ? `NF ${compra.notaFiscal}` : null, compra.recebidoPor ? `inspecionado por ${compra.recebidoPor}` : null]
    .filter(Boolean)
    .join(", ");

  if (compra.recebimentoOk === true && pedido.status === StatusPedido.APROVADO) {
    const descricao = `Material recebido e aprovado na inspeção${detalhes ? ` (${detalhes})` : ""}`;
    await tx.pedido.update({
      where: { id: pedido.id },
      data: {
        status: StatusPedido.ATENDIDO,
        eventos: { create: { statusDe: StatusPedido.APROVADO, statusPara: StatusPedido.ATENDIDO, descricao, publico: true } },
      },
    });
    return { pedidoId: pedido.id, status: StatusPedido.ATENDIDO, descricao };
  }

  if (compra.recebimentoOk === false) {
    const descricao = `Material recebido com pendência na inspeção${compra.numeroRnc ? ` (RNC ${compra.numeroRnc})` : ""}${detalhes ? ` - ${detalhes}` : ""}`;
    await tx.pedidoEvento.create({ data: { pedidoId: pedido.id, descricao, publico: true } });
    return { pedidoId: pedido.id, status: pedido.status, descricao };
  }

  return null;
}

export async function notificarSincronizacao(resultado: Awaited<ReturnType<typeof sincronizarPedidoComRecebimento>>) {
  if (resultado) await notificarSolicitante(resultado.pedidoId, { status: resultado.status, descricao: resultado.descricao });
}
