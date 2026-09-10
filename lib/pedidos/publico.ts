import { createHash, randomBytes } from "crypto";
import { StatusPedido } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { subHours } from "date-fns";

import { RegraNegocioError } from "@/lib/api";
import { getLinkSolicitacaoAtivo } from "@/lib/data";
import { notificarNovoPedido } from "@/lib/pedidos/notificacoes";
import { codigoPedido, dataDoFormulario } from "@/lib/pedidos/regras";
import { prisma } from "@/lib/prisma";
import { pedidoPublicSchema, type PedidoPublicData } from "@/lib/validations/pedido";

// Operacoes do formulario publico. Nao sao server actions de proposito:
// so podem ser chamadas pelas rotas /api/public, que aplicam os limites abaixo.

const LIMITE_PEDIDOS_POR_HORA = 10;
const STATUS_CANCELAVEIS_PELO_SOLICITANTE: StatusPedido[] = [
  StatusPedido.SOLICITADO,
  StatusPedido.EM_ANALISE,
  StatusPedido.AJUSTE_SOLICITADO,
  StatusPedido.EM_COTACAO,
];

export function gerarToken() {
  return randomBytes(24).toString("base64url");
}

export function ipDaRequisicao(request: Request) {
  const headers = request.headers;
  return (
    headers.get("x-nf-client-connection-ip") ||
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    headers.get("x-real-ip") ||
    "desconhecido"
  );
}

function hashIp(ip: string) {
  return createHash("sha256").update(`${ip}:${process.env.AUTH_SECRET ?? ""}`).digest("hex");
}

function dadosSolicitante(parsed: PedidoPublicData) {
  return {
    solicitanteNome: parsed.solicitanteNome,
    solicitanteEmail: parsed.solicitanteEmail || null,
    solicitanteTelefone: parsed.solicitanteTelefone || null,
    setor: parsed.setor || null,
    dataPedido: dataDoFormulario(parsed.dataPedido),
    prazoEntrega: parsed.prazoEntrega ? dataDoFormulario(parsed.prazoEntrega) : null,
    fornecedorSugerido: parsed.fornecedorSugerido || null,
    motivo: parsed.motivo,
    observacoesSolicitante: parsed.observacoesSolicitante || null,
  };
}

export async function criarPedidoPublico(payload: unknown, { ip, linkToken }: { ip: string; linkToken?: string | null }) {
  const parsed = pedidoPublicSchema.parse(payload);
  if (parsed.website) {
    throw new RegraNegocioError("Nao foi possivel enviar o pedido", 400);
  }

  const link = linkToken ? await getLinkSolicitacaoAtivo(linkToken) : null;
  if (linkToken && !link) {
    throw new RegraNegocioError("Este link de pedido esta desativado ou expirou", 410);
  }

  const origemIpHash = hashIp(ip);
  const recentes = await prisma.pedido.count({ where: { origemIpHash, criadoEm: { gte: subHours(new Date(), 1) } } });
  if (recentes >= LIMITE_PEDIDOS_POR_HORA) {
    throw new RegraNegocioError("Muitos pedidos enviados em pouco tempo. Tente novamente mais tarde.", 429);
  }

  const dados = dadosSolicitante(parsed);
  const pedido = await prisma.pedido.create({
    data: {
      ...dados,
      setor: dados.setor ?? link?.setor ?? null,
      tokenAcompanhamento: gerarToken(),
      linkId: link?.id ?? null,
      origemIpHash,
      itens: {
        create: parsed.itens.map((item, index) => ({
          ordem: index + 1,
          quantidade: item.quantidade,
          unidade: item.unidade,
          descricao: item.descricao,
        })),
      },
      eventos: {
        create: {
          statusPara: StatusPedido.SOLICITADO,
          descricao: "Pedido enviado pelo solicitante",
          publico: true,
        },
      },
    },
  });

  await notificarNovoPedido(pedido.id);
  revalidatePath("/pedidos");

  return { codigo: codigoPedido(pedido.numero), token: pedido.tokenAcompanhamento };
}

async function pedidoPorToken(token: string) {
  const pedido = token && token.length <= 128 ? await prisma.pedido.findUnique({ where: { tokenAcompanhamento: token }, include: { itens: true } }) : null;
  if (!pedido) throw new RegraNegocioError("Pedido nao encontrado", 404);
  return pedido;
}

export async function reenviarPedidoAjustado(token: string, payload: unknown) {
  const pedido = await pedidoPorToken(token);
  if (pedido.status !== StatusPedido.AJUSTE_SOLICITADO) {
    throw new RegraNegocioError("Este pedido nao esta aguardando ajuste");
  }
  const parsed = pedidoPublicSchema.parse(payload);
  const idsExistentes = new Set(pedido.itens.map((item) => item.id));
  const idsMantidos = new Set(parsed.itens.map((item) => item.id).filter((id): id is string => !!id && idsExistentes.has(id)));

  await prisma.$transaction(async (tx) => {
    await tx.pedidoItem.deleteMany({ where: { pedidoId: pedido.id, id: { notIn: Array.from(idsMantidos) } } });
    for (const [index, item] of parsed.itens.entries()) {
      const data = { ordem: index + 1, quantidade: item.quantidade, unidade: item.unidade, descricao: item.descricao };
      if (item.id && idsMantidos.has(item.id)) {
        await tx.pedidoItem.update({ where: { id: item.id }, data });
      } else {
        await tx.pedidoItem.create({ data: { ...data, pedidoId: pedido.id } });
      }
    }
    await tx.pedido.update({
      where: { id: pedido.id },
      data: {
        ...dadosSolicitante(parsed),
        status: StatusPedido.SOLICITADO,
        motivoDecisao: null,
        eventos: {
          create: {
            statusDe: StatusPedido.AJUSTE_SOLICITADO,
            statusPara: StatusPedido.SOLICITADO,
            descricao: "Pedido ajustado e reenviado pelo solicitante",
            publico: true,
          },
        },
      },
    });
  });

  await notificarNovoPedido(pedido.id, { reenvio: true });
  revalidatePath("/pedidos");
  revalidatePath(`/pedidos/${pedido.id}`);
}

export async function cancelarPeloSolicitante(token: string, motivo: string | undefined) {
  const pedido = await pedidoPorToken(token);
  if (!STATUS_CANCELAVEIS_PELO_SOLICITANTE.includes(pedido.status)) {
    throw new RegraNegocioError("Este pedido nao pode mais ser cancelado");
  }
  const comentario = motivo?.trim().slice(0, 1500) || null;

  await prisma.pedido.update({
    where: { id: pedido.id },
    data: {
      status: StatusPedido.CANCELADO,
      motivoDecisao: comentario,
      eventos: {
        create: {
          statusDe: pedido.status,
          statusPara: StatusPedido.CANCELADO,
          descricao: "Pedido cancelado pelo solicitante",
          comentario,
          publico: true,
        },
      },
    },
  });

  revalidatePath("/pedidos");
  revalidatePath(`/pedidos/${pedido.id}`);
}
