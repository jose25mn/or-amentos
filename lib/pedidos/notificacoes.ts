import { Role, StatusPedido } from "@prisma/client";

import { resend } from "@/lib/email/resend";
import { PedidoNovoEmail } from "@/lib/email/templates/pedidoNovo";
import { PedidoStatusEmail } from "@/lib/email/templates/pedidoStatus";
import { codigoPedido, pedidoStatusLabels } from "@/lib/pedidos/regras";
import { prisma } from "@/lib/prisma";

function baseUrl() {
  return process.env.AUTH_URL?.replace(/\/$/, "") || null;
}

function remetente() {
  return process.env.EMAIL_FROM || process.env.EMAIL_ADMIN || "sistema@localhost";
}

// Falha de e-mail nunca deve impedir o pedido de ser salvo.
export async function notificarNovoPedido(pedidoId: string, { reenvio = false }: { reenvio?: boolean } = {}) {
  if (!resend) return;
  try {
    const [pedido, gestores] = await Promise.all([
      prisma.pedido.findUnique({ where: { id: pedidoId }, include: { itens: { orderBy: { ordem: "asc" } } } }),
      prisma.usuario.findMany({ where: { ativo: true, role: { in: [Role.ADMIN, Role.COMPRADOR] } }, select: { email: true } }),
    ]);
    if (!pedido) return;

    const destinatarios = Array.from(new Set([process.env.EMAIL_ADMIN, ...gestores.map((item) => item.email)].filter(Boolean) as string[]));
    if (!destinatarios.length) return;

    const codigo = codigoPedido(pedido.numero);
    const url = baseUrl();
    await resend.emails.send({
      from: remetente(),
      to: destinatarios,
      subject: `${reenvio ? "Pedido ajustado" : "Novo pedido de compra"} ${codigo} - ${pedido.solicitanteNome}`,
      react: PedidoNovoEmail({
        codigo,
        solicitante: pedido.solicitanteNome,
        setor: pedido.setor,
        motivo: pedido.motivo,
        itens: pedido.itens.map((item) => ({ quantidade: item.quantidade, unidade: item.unidade, descricao: item.descricao })),
        url: url ? `${url}/pedidos/${pedido.id}` : null,
      }),
    });
  } catch (error) {
    console.error("Falha ao notificar novo pedido", error);
  }
}

export async function notificarSolicitante(pedidoId: string, evento: { status: StatusPedido; descricao: string; comentario?: string | null }) {
  if (!resend) return;
  try {
    const pedido = await prisma.pedido.findUnique({ where: { id: pedidoId } });
    if (!pedido?.solicitanteEmail) return;

    const codigo = codigoPedido(pedido.numero);
    const url = baseUrl();
    await resend.emails.send({
      from: remetente(),
      to: [pedido.solicitanteEmail],
      subject: `Pedido ${codigo}: ${pedidoStatusLabels[evento.status]}`,
      react: PedidoStatusEmail({
        codigo,
        solicitante: pedido.solicitanteNome,
        status: pedidoStatusLabels[evento.status],
        descricao: evento.descricao,
        comentario: evento.comentario ?? null,
        url: url ? `${url}/acompanhar/${pedido.tokenAcompanhamento}` : null,
      }),
    });
  } catch (error) {
    console.error("Falha ao notificar solicitante", error);
  }
}
