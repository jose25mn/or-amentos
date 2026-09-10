"use server";

import { FormaPagamento, Prisma, Role, StatusCompra, StatusPedido } from "@prisma/client";
import { revalidatePath } from "next/cache";

import { RegraNegocioError } from "@/lib/api";
import { ALL_ROLES, AuthorizationError, requireRole } from "@/lib/auth-guard";
import { notificarSolicitante } from "@/lib/pedidos/notificacoes";
import { gerarToken } from "@/lib/pedidos/publico";
import {
  ACOES_PEDIDO,
  acaoPermitida,
  calcularTotaisPedido,
  codigoPedido,
  dataDoFormulario,
  ROLES_GESTAO_PEDIDO,
  STATUS_EDITAVEIS,
} from "@/lib/pedidos/regras";
import { prisma } from "@/lib/prisma";
import { formatCurrency } from "@/lib/utils";
import {
  linkSolicitacaoSchema,
  linkSolicitacaoUpdateSchema,
  pedidoAcaoSchema,
  pedidoCotacaoSchema,
  pedidoDadosCompraSchema,
} from "@/lib/validations/pedido";

type Tx = Prisma.TransactionClient;

function decimal(value: number) {
  return new Prisma.Decimal(value.toFixed(2));
}

function revalidarPedido(id?: string) {
  revalidatePath("/pedidos");
  if (id) revalidatePath(`/pedidos/${id}`);
}

async function carregarPedido(id: string) {
  const pedido = await prisma.pedido.findUnique({ where: { id }, include: { itens: { orderBy: { ordem: "asc" } } } });
  if (!pedido) throw new RegraNegocioError("Pedido nao encontrado", 404);
  return pedido;
}

function garantirEditavel(status: StatusPedido) {
  if (!STATUS_EDITAVEIS.includes(status)) {
    throw new RegraNegocioError("Este pedido ja foi finalizado e nao pode mais ser alterado");
  }
}

// Atualiza o status apenas se ninguem mudou o pedido desde a leitura.
async function trocarStatus(tx: Tx, id: string, de: StatusPedido, data: Prisma.PedidoUpdateManyMutationInput) {
  const { count } = await tx.pedido.updateMany({ where: { id, status: de }, data });
  if (!count) {
    throw new RegraNegocioError("O pedido foi alterado por outra pessoa. Recarregue a pagina e tente novamente.");
  }
}

export async function atualizarDadosPedidoAction(id: string, payload: unknown) {
  await requireRole(ROLES_GESTAO_PEDIDO);
  const parsed = pedidoDadosCompraSchema.parse(payload);
  const pedido = await carregarPedido(id);

  const data: Prisma.PedidoUncheckedUpdateInput = {
    responsavelId: parsed.responsavelId || null,
    observacoesInternas: parsed.observacoesInternas || null,
  };

  const editavel = STATUS_EDITAVEIS.includes(pedido.status);
  const precos = new Map(parsed.itens.map((item) => [item.id, item.valorUnitario]));
  if (editavel) {
    if (parsed.itens.some((item) => !pedido.itens.some((existente) => existente.id === item.id))) {
      throw new RegraNegocioError("Item nao pertence a este pedido", 400);
    }
    const totais = calcularTotaisPedido({
      itens: pedido.itens.map((item) => ({ quantidade: item.quantidade, valorUnitario: precos.has(item.id) ? precos.get(item.id) : item.valorUnitario?.toNumber() })),
      frete: parsed.frete,
      descontoValor: parsed.descontoValor,
    });
    if (totais.desconto > totais.bruto) {
      throw new RegraNegocioError("O desconto nao pode ser maior que o valor bruto", 400);
    }
    const formaPagamento = parsed.formaPagamento || null;
    Object.assign(data, {
      fornecedorId: parsed.fornecedorId || null,
      formaPagamento,
      faturadoPara: formaPagamento === FormaPagamento.FATURADO ? parsed.faturadoPara || null : null,
      vencimentoBoleto: formaPagamento === FormaPagamento.BOLETO && parsed.vencimentoBoleto ? dataDoFormulario(parsed.vencimentoBoleto) : null,
      frete: decimal(totais.frete),
      descontoValor: decimal(totais.desconto),
      descontoPercentual: decimal(totais.descontoPercentual),
    });
  }

  await prisma.$transaction(async (tx) => {
    await tx.pedido.update({ where: { id }, data });
    if (editavel) {
      for (const [itemId, valorUnitario] of precos) {
        await tx.pedidoItem.update({
          where: { id: itemId },
          data: { valorUnitario: valorUnitario === null || valorUnitario === undefined ? null : decimal(valorUnitario) },
        });
      }
    }
  });

  revalidarPedido(id);
}

export async function executarAcaoPedidoAction(id: string, payload: unknown) {
  const user = await requireRole(ALL_ROLES);
  const parsed = pedidoAcaoSchema.parse(payload);
  const pedido = await carregarPedido(id);
  const config = ACOES_PEDIDO[parsed.acao];

  if (!acaoPermitida(parsed.acao, pedido.status, user.role)) {
    if (!config.roles.includes(user.role)) {
      throw new AuthorizationError("Seu perfil nao pode executar esta acao", 403);
    }
    throw new RegraNegocioError(`Nao e possivel "${config.label.toLowerCase()}" um pedido com este status`);
  }

  const comentario = parsed.comentario || null;

  if (parsed.acao === "comentar") {
    const publico = parsed.publico ?? false;
    await prisma.pedidoEvento.create({
      data: { pedidoId: id, descricao: publico ? "Mensagem do responsável" : "Comentário interno", comentario, publico, autorUsuarioId: user.id },
    });
    if (publico) {
      await notificarSolicitante(id, { status: pedido.status, descricao: "Há uma nova mensagem sobre o seu pedido", comentario });
    }
    revalidarPedido(id);
    return;
  }

  if (parsed.acao === "aprovar") {
    await aprovarPedido(pedido, user.id, parsed);
  } else {
    const para = config.para!;
    const data: Prisma.PedidoUpdateManyMutationInput = { status: para };
    const decisao = parsed.acao === "recusar" || parsed.acao === "cancelar" || parsed.acao === "solicitar_ajuste";
    if (decisao) data.motivoDecisao = comentario;
    if (parsed.acao === "recusar") {
      data.decididoEm = new Date();
    }
    if (parsed.acao === "reabrir" || parsed.acao === "iniciar_analise" || parsed.acao === "iniciar_cotacao") {
      data.motivoDecisao = null;
      data.decididoEm = null;
    }

    await prisma.$transaction(async (tx) => {
      await trocarStatus(tx, id, pedido.status, data);
      await tx.pedido.update({
        where: { id },
        data: {
          ...(parsed.acao === "recusar" ? { decididoPorId: user.id } : {}),
          ...(parsed.acao === "reabrir" ? { decididoPorId: null } : {}),
          ...(parsed.acao === "iniciar_analise" && !pedido.responsavelId ? { responsavelId: user.id } : {}),
          eventos: {
            create: { statusDe: pedido.status, statusPara: para, descricao: config.descricao, comentario, publico: config.publico, autorUsuarioId: user.id },
          },
        },
      });
    });
  }

  if (config.publico && config.para) {
    await notificarSolicitante(id, { status: config.para, descricao: config.descricao, comentario });
  }

  revalidarPedido(id);
  if (parsed.acao === "aprovar") {
    revalidatePath("/compras");
    revalidatePath("/");
  }
}

async function aprovarPedido(
  pedido: Awaited<ReturnType<typeof carregarPedido>>,
  usuarioId: string,
  parsed: ReturnType<typeof pedidoAcaoSchema.parse>,
) {
  if (!pedido.fornecedorId) throw new RegraNegocioError("Defina o fornecedor antes de aprovar", 400);
  if (!pedido.formaPagamento) throw new RegraNegocioError("Defina a forma de pagamento antes de aprovar", 400);
  if (pedido.formaPagamento === FormaPagamento.BOLETO && !pedido.vencimentoBoleto) {
    throw new RegraNegocioError("Informe o vencimento do boleto antes de aprovar", 400);
  }
  if (pedido.itens.some((item) => item.valorUnitario === null)) {
    throw new RegraNegocioError("Informe o valor unitario de todos os itens antes de aprovar", 400);
  }

  const totais = calcularTotaisPedido({
    itens: pedido.itens.map((item) => ({ quantidade: item.quantidade, valorUnitario: item.valorUnitario!.toNumber() })),
    frete: pedido.frete.toNumber(),
    descontoValor: pedido.descontoValor.toNumber(),
  });
  if (totais.bruto <= 0) throw new RegraNegocioError("O valor total do pedido precisa ser maior que zero", 400);

  const codigo = codigoPedido(pedido.numero);
  const dataCompra = parsed.dataCompra ? dataDoFormulario(parsed.dataCompra) : new Date();
  const prazoEntrega = parsed.prazoEntrega ? dataDoFormulario(parsed.prazoEntrega) : pedido.prazoEntrega;
  if (prazoEntrega && prazoEntrega.toISOString().slice(0, 10) < dataCompra.toISOString().slice(0, 10)) {
    throw new RegraNegocioError("O prazo de entrega nao pode ser anterior a data da compra", 400);
  }
  const nome = (parsed.compraNome || `Pedido ${codigo} - ${pedido.itens[0]?.descricao ?? pedido.solicitanteNome}`).slice(0, 120);
  const observacoes = [
    `Gerada a partir do pedido ${codigo} (solicitante: ${pedido.solicitanteNome}${pedido.setor ? `, ${pedido.setor}` : ""}).`,
    pedido.faturadoPara ? `Faturado para: ${pedido.faturadoPara}.` : null,
    pedido.observacoesSolicitante ? `Obs. do solicitante: ${pedido.observacoesSolicitante}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  await prisma.$transaction(async (tx) => {
    await trocarStatus(tx, pedido.id, pedido.status, {
      status: StatusPedido.APROVADO,
      decididoEm: new Date(),
      motivoDecisao: parsed.comentario || null,
    });

    const compra = await tx.compra.create({
      data: {
        nome,
        fornecedorId: pedido.fornecedorId!,
        dataCompra,
        prazoEntrega,
        status: StatusCompra.PENDENTE,
        formaPagamento: pedido.formaPagamento!,
        vencimentoBoleto: pedido.formaPagamento === FormaPagamento.BOLETO ? pedido.vencimentoBoleto : null,
        valor: decimal(totais.liquido),
        frete: decimal(totais.frete),
        desconto: decimal(totais.desconto),
        observacoes,
        criadoPorId: usuarioId,
        itens: {
          create: pedido.itens.map((item) => ({
            produto: `${item.descricao} (${item.unidade})`.slice(0, 160),
            quantidade: item.quantidade,
            valorUnitario: item.valorUnitario!,
            valorTotal: item.valorUnitario!.mul(item.quantidade),
          })),
        },
      },
    });

    await tx.pedido.update({
      where: { id: pedido.id },
      data: {
        compraGeradaId: compra.id,
        decididoPorId: usuarioId,
        eventos: {
          create: {
            statusDe: pedido.status,
            statusPara: StatusPedido.APROVADO,
            descricao: `${ACOES_PEDIDO.aprovar.descricao} (${formatCurrency(totais.liquido)})`,
            comentario: parsed.comentario || null,
            publico: true,
            autorUsuarioId: usuarioId,
          },
        },
      },
    });
  });
}

async function aplicarCotacao(tx: Tx, pedidoId: string, cotacaoId: string) {
  const cotacao = await tx.pedidoCotacao.findUnique({ where: { id: cotacaoId }, include: { itens: true } });
  if (!cotacao || cotacao.pedidoId !== pedidoId) throw new RegraNegocioError("Cotacao nao encontrada", 404);

  const itens = await tx.pedidoItem.findMany({ where: { pedidoId } });
  const precos = new Map(cotacao.itens.map((item) => [item.pedidoItemId, item.valorUnitario]));
  const totais = calcularTotaisPedido({
    itens: itens.map((item) => ({ quantidade: item.quantidade, valorUnitario: precos.get(item.id)?.toNumber() ?? null })),
    frete: cotacao.frete.toNumber(),
    descontoValor: cotacao.descontoValor.toNumber(),
  });

  await tx.pedidoCotacao.updateMany({ where: { pedidoId }, data: { selecionada: false } });
  await tx.pedidoCotacao.update({ where: { id: cotacaoId }, data: { selecionada: true } });
  for (const item of itens) {
    await tx.pedidoItem.update({ where: { id: item.id }, data: { valorUnitario: precos.get(item.id) ?? null } });
  }
  await tx.pedido.update({
    where: { id: pedidoId },
    data: {
      fornecedorId: cotacao.fornecedorId,
      ...(cotacao.formaPagamento ? { formaPagamento: cotacao.formaPagamento } : {}),
      frete: cotacao.frete,
      descontoValor: cotacao.descontoValor,
      descontoPercentual: decimal(totais.descontoPercentual),
    },
  });
  return totais;
}

export async function salvarCotacaoAction(pedidoId: string, payload: unknown, cotacaoId?: string) {
  const user = await requireRole(ROLES_GESTAO_PEDIDO);
  const parsed = pedidoCotacaoSchema.parse(payload);
  const pedido = await carregarPedido(pedidoId);
  garantirEditavel(pedido.status);

  const idsPedido = new Set(pedido.itens.map((item) => item.id));
  const idsCotacao = new Set(parsed.itens.map((item) => item.pedidoItemId));
  if (idsCotacao.size !== idsPedido.size || [...idsCotacao].some((itemId) => !idsPedido.has(itemId))) {
    throw new RegraNegocioError("Informe o valor de todos os itens do pedido", 400);
  }
  const totais = calcularTotaisPedido({
    itens: pedido.itens.map((item) => ({ quantidade: item.quantidade, valorUnitario: parsed.itens.find((cotado) => cotado.pedidoItemId === item.id)?.valorUnitario })),
    frete: parsed.frete,
    descontoValor: parsed.descontoValor,
  });
  if (totais.desconto > totais.bruto) throw new RegraNegocioError("O desconto nao pode ser maior que o valor bruto", 400);

  const fornecedor = await prisma.fornecedor.findUnique({ where: { id: parsed.fornecedorId }, select: { nome: true } });
  if (!fornecedor) throw new RegraNegocioError("Fornecedor nao encontrado", 400);

  const data = {
    fornecedorId: parsed.fornecedorId,
    formaPagamento: parsed.formaPagamento || null,
    prazoEntregaDias: parsed.prazoEntregaDias ?? null,
    frete: decimal(totais.frete),
    descontoValor: decimal(totais.desconto),
    observacoes: parsed.observacoes || null,
  };
  const itens = parsed.itens.map((item) => ({ pedidoItemId: item.pedidoItemId, valorUnitario: decimal(item.valorUnitario) }));

  await prisma.$transaction(async (tx) => {
    let selecionada = false;
    if (cotacaoId) {
      const atual = await tx.pedidoCotacao.findUnique({ where: { id: cotacaoId } });
      if (!atual || atual.pedidoId !== pedidoId) throw new RegraNegocioError("Cotacao nao encontrada", 404);
      selecionada = atual.selecionada;
      await tx.pedidoCotacaoItem.deleteMany({ where: { cotacaoId } });
      await tx.pedidoCotacao.update({ where: { id: cotacaoId }, data: { ...data, itens: { create: itens } } });
    } else {
      await tx.pedidoCotacao.create({ data: { ...data, pedidoId, itens: { create: itens } } });
    }

    const entrandoEmCotacao = pedido.status === StatusPedido.SOLICITADO || pedido.status === StatusPedido.EM_ANALISE;
    if (entrandoEmCotacao) {
      await trocarStatus(tx, pedidoId, pedido.status, { status: StatusPedido.EM_COTACAO });
      await tx.pedidoEvento.create({
        data: {
          pedidoId,
          statusDe: pedido.status,
          statusPara: StatusPedido.EM_COTACAO,
          descricao: ACOES_PEDIDO.iniciar_cotacao.descricao,
          publico: true,
          autorUsuarioId: user.id,
        },
      });
    }
    await tx.pedidoEvento.create({
      data: {
        pedidoId,
        descricao: `Cotação de ${fornecedor.nome} ${cotacaoId ? "atualizada" : "registrada"} (${formatCurrency(totais.liquido)})`,
        autorUsuarioId: user.id,
      },
    });
    if (cotacaoId && selecionada) await aplicarCotacao(tx, pedidoId, cotacaoId);
  });

  if (pedido.status === StatusPedido.SOLICITADO || pedido.status === StatusPedido.EM_ANALISE) {
    await notificarSolicitante(pedidoId, { status: StatusPedido.EM_COTACAO, descricao: ACOES_PEDIDO.iniciar_cotacao.descricao });
  }
  revalidarPedido(pedidoId);
}

export async function selecionarCotacaoAction(pedidoId: string, cotacaoId: string) {
  const user = await requireRole(ROLES_GESTAO_PEDIDO);
  const pedido = await carregarPedido(pedidoId);
  garantirEditavel(pedido.status);

  await prisma.$transaction(async (tx) => {
    const totais = await aplicarCotacao(tx, pedidoId, cotacaoId);
    const cotacao = await tx.pedidoCotacao.findUnique({ where: { id: cotacaoId }, include: { fornecedor: { select: { nome: true } } } });
    await tx.pedidoEvento.create({
      data: { pedidoId, descricao: `Cotação de ${cotacao?.fornecedor.nome} escolhida (${formatCurrency(totais.liquido)})`, autorUsuarioId: user.id },
    });
  });
  revalidarPedido(pedidoId);
}

export async function excluirCotacaoAction(pedidoId: string, cotacaoId: string) {
  const user = await requireRole(ROLES_GESTAO_PEDIDO);
  const pedido = await carregarPedido(pedidoId);
  garantirEditavel(pedido.status);

  const cotacao = await prisma.pedidoCotacao.findUnique({ where: { id: cotacaoId }, include: { fornecedor: { select: { nome: true } } } });
  if (!cotacao || cotacao.pedidoId !== pedidoId) throw new RegraNegocioError("Cotacao nao encontrada", 404);

  await prisma.$transaction([
    prisma.pedidoCotacao.delete({ where: { id: cotacaoId } }),
    prisma.pedidoEvento.create({ data: { pedidoId, descricao: `Cotação de ${cotacao.fornecedor.nome} excluída`, autorUsuarioId: user.id } }),
  ]);
  revalidarPedido(pedidoId);
}

export async function excluirPedidoAction(id: string) {
  await requireRole([Role.ADMIN]);
  await carregarPedido(id);
  await prisma.pedido.delete({ where: { id } });
  revalidarPedido();
}

export async function criarLinkSolicitacaoAction(payload: unknown) {
  const user = await requireRole(ROLES_GESTAO_PEDIDO);
  const parsed = linkSolicitacaoSchema.parse(payload);
  const link = await prisma.linkSolicitacao.create({
    data: {
      nome: parsed.nome,
      setor: parsed.setor || null,
      expiraEm: parsed.expiraEm ? new Date(`${parsed.expiraEm}T23:59:59`) : null,
      token: gerarToken(),
      criadoPorId: user.id,
    },
  });
  revalidatePath("/pedidos/links");
  return { id: link.id, token: link.token };
}

export async function atualizarLinkSolicitacaoAction(id: string, payload: unknown) {
  await requireRole(ROLES_GESTAO_PEDIDO);
  const parsed = linkSolicitacaoUpdateSchema.parse(payload);
  const alterarValidade = typeof payload === "object" && payload !== null && "expiraEm" in payload;
  await prisma.linkSolicitacao.update({
    where: { id },
    data: {
      ...(parsed.ativo !== undefined ? { ativo: parsed.ativo } : {}),
      ...(alterarValidade ? { expiraEm: parsed.expiraEm ? new Date(`${parsed.expiraEm}T23:59:59`) : null } : {}),
    },
  });
  revalidatePath("/pedidos/links");
}

export async function excluirLinkSolicitacaoAction(id: string) {
  await requireRole(ROLES_GESTAO_PEDIDO);
  await prisma.linkSolicitacao.delete({ where: { id } });
  revalidatePath("/pedidos/links");
}
