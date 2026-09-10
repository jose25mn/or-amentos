import { FormaPagamento, PrioridadeManutencao, Role, StatusCompra, StatusManutencao, StatusOrcamento } from "@prisma/client";
import { addDays, endOfMonth, isAfter, isBefore, startOfMonth, subMonths } from "date-fns";

import { prisma } from "@/lib/prisma";
import { proximoVencimentoRecorrente } from "@/lib/recorrencia";
import { calcularTotaisPedido, codigoPedido } from "@/lib/pedidos/regras";
import { decimalToNumber } from "@/lib/utils";
import type { CompraRow, LinkSolicitacaoRow, ManutencaoRow, OrcamentoRow, PedidoDetalhe, PedidoPublicoView, PedidoRow } from "@/types";

export { pedidoStatusLabels } from "@/lib/pedidos/regras";

export { formaPagamentoLabels } from "@/lib/labels";

export const roleLabels: Record<Role, string> = {
  ADMIN: "Admin",
  COMPRADOR: "Comprador",
  VENDEDOR: "Vendedor",
  VIEWER: "Leitor",
};

export const compraStatusLabels: Record<StatusCompra, string> = {
  PENDENTE: "Pendente",
  PAGO: "Pago",
  CHEGOU: "Chegou",
  CANCELADO: "Cancelado",
};

export const orcamentoStatusLabels: Record<StatusOrcamento, string> = {
  EM_ANALISE: "Em análise",
  APROVADO: "Aprovado",
  REPROVADO: "Reprovado",
  AGUARDANDO_RETORNO: "Aguardando retorno",
  EM_EXECUCAO: "Em execução",
  CONCLUIDO: "Concluído",
  CANCELADO: "Cancelado",
};

export const manutencaoStatusLabels: Record<StatusManutencao, string> = {
  ABERTA: "Aberta",
  EM_ANDAMENTO: "Em andamento",
  AGUARDANDO_PECA: "Aguardando peca",
  CONCLUIDA: "Concluida",
  CANCELADA: "Cancelada",
};

export const prioridadeManutencaoLabels: Record<PrioridadeManutencao, string> = {
  BAIXA: "Baixa",
  MEDIA: "Media",
  ALTA: "Alta",
  CRITICA: "Critica",
};

export async function getCompras() {
  const compras = await prisma.compra.findMany({
    include: {
      fornecedor: true,
      itens: true,
      pedidoOrigem: { select: { id: true, numero: true } },
    },
    orderBy: {
      dataCompra: "desc",
    },
  });

  return compras.map<CompraRow>((compra) => ({
    id: compra.id,
    nome: compra.nome,
    fornecedorId: compra.fornecedorId,
    fornecedorNome: compra.fornecedor.nome,
    dataCompra: compra.dataCompra.toISOString(),
    prazoEntrega: compra.prazoEntrega?.toISOString() ?? null,
    status: compra.status,
    formaPagamento: compra.formaPagamento,
    vencimentoBoleto: compra.vencimentoBoleto?.toISOString() ?? null,
    recorrente: compra.recorrente,
    frequenciaRecorrencia: compra.frequenciaRecorrencia,
    avisoDiasAntes: compra.avisoDiasAntes,
    notificarEmail: compra.notificarEmail,
    notificarWhatsapp: compra.notificarWhatsapp,
    whatsappDestino: compra.whatsappDestino,
    proximoVencimentoBoleto: compra.vencimentoBoleto
      ? (compra.recorrente
          ? proximoVencimentoRecorrente(compra.vencimentoBoleto, compra.frequenciaRecorrencia)
          : compra.vencimentoBoleto
        ).toISOString()
      : null,
    valor: decimalToNumber(compra.valor),
    frete: decimalToNumber(compra.frete),
    desconto: decimalToNumber(compra.desconto),
    recebidoPor: compra.recebidoPor,
    recebidoEm: compra.recebidoEm?.toISOString() ?? null,
    recebimentoOk: compra.recebimentoOk,
    notaFiscal: compra.notaFiscal,
    numeroRnc: compra.numeroRnc,
    pedidoOrigem: compra.pedidoOrigem ? { id: compra.pedidoOrigem.id, codigo: codigoPedido(compra.pedidoOrigem.numero) } : null,
    itens: compra.itens.map((item) => ({
      id: item.id,
      produto: item.produto,
      fabricante: item.fabricante,
      quantidade: item.quantidade,
      valorUnitario: decimalToNumber(item.valorUnitario),
      valorTotal: decimalToNumber(item.valorTotal),
    })),
    observacoes: compra.observacoes,
  }));
}

export async function getOrcamentos() {
  const orcamentos = await prisma.orcamento.findMany({
    include: {
      cliente: true,
      aprovadoPor: true,
      itens: true,
    },
    orderBy: {
      dataOrcamento: "desc",
    },
  });

  return orcamentos.map<OrcamentoRow>((orcamento) => ({
    id: orcamento.id,
    nome: orcamento.nome,
    tipo: orcamento.tipo,
    compraGeradaId: orcamento.compraGeradaId,
    manutencaoGeradaId: orcamento.manutencaoGeradaId,
    clienteId: orcamento.clienteId,
    clienteNome: orcamento.cliente?.nome ?? null,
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
  }));
}

export async function getManutencoes() {
  const manutencoes = await prisma.manutencao.findMany({
    include: {
      criadoPor: true,
    },
    orderBy: {
      dataAbertura: "desc",
    },
  });

  return manutencoes.map<ManutencaoRow>((manutencao) => ({
    id: manutencao.id,
    titulo: manutencao.titulo,
    equipamento: manutencao.equipamento,
    local: manutencao.local,
    responsavel: manutencao.responsavel,
    status: manutencao.status,
    prioridade: manutencao.prioridade,
    dataAbertura: manutencao.dataAbertura.toISOString(),
    previsaoConclusao: manutencao.previsaoConclusao?.toISOString() ?? null,
    dataConclusao: manutencao.dataConclusao?.toISOString() ?? null,
    descricao: manutencao.descricao,
    observacoes: manutencao.observacoes,
    criadoPorId: manutencao.criadoPorId,
    criadoPorNome: manutencao.criadoPor?.nome ?? null,
  }));
}

export async function getPedidos() {
  const pedidos = await prisma.pedido.findMany({
    include: {
      itens: { orderBy: { ordem: "asc" } },
      fornecedor: { select: { nome: true } },
      responsavel: { select: { nome: true } },
      link: { select: { nome: true } },
    },
    orderBy: { criadoEm: "desc" },
  });

  return pedidos.map<PedidoRow>((pedido) => {
    const totais = calcularTotaisPedido({
      itens: pedido.itens.map((item) => ({
        quantidade: item.quantidade,
        valorUnitario: item.valorUnitario === null ? null : decimalToNumber(item.valorUnitario),
      })),
      frete: decimalToNumber(pedido.frete),
      descontoValor: decimalToNumber(pedido.descontoValor),
    });
    const [primeiro, ...resto] = pedido.itens;

    return {
      id: pedido.id,
      numero: pedido.numero,
      codigo: codigoPedido(pedido.numero),
      solicitanteNome: pedido.solicitanteNome,
      setor: pedido.setor,
      dataPedido: pedido.dataPedido.toISOString(),
      prazoEntrega: pedido.prazoEntrega?.toISOString() ?? null,
      motivo: pedido.motivo,
      status: pedido.status,
      itensResumo: primeiro ? `${primeiro.quantidade} ${primeiro.unidade} ${primeiro.descricao}${resto.length ? ` +${resto.length}` : ""}` : "-",
      quantidadeItens: pedido.itens.length,
      valorLiquido: totais.precificado ? totais.liquido : null,
      fornecedorNome: pedido.fornecedor?.nome ?? null,
      responsavelNome: pedido.responsavel?.nome ?? null,
      linkNome: pedido.link?.nome ?? null,
      criadoEm: pedido.criadoEm.toISOString(),
    };
  });
}

export async function getPedidoDetalhe(id: string): Promise<PedidoDetalhe | null> {
  const pedido = await prisma.pedido.findUnique({
    where: { id },
    include: {
      itens: { orderBy: { ordem: "asc" } },
      eventos: { orderBy: { criadoEm: "asc" }, include: { autorUsuario: { select: { nome: true } } } },
      cotacoes: { orderBy: { criadoEm: "asc" }, include: { fornecedor: { select: { nome: true } }, itens: true } },
      fornecedor: { select: { nome: true } },
      responsavel: { select: { nome: true } },
      decididoPor: { select: { nome: true } },
      link: { select: { nome: true } },
      compraGerada: true,
    },
  });
  if (!pedido) return null;

  const quantidadePorItem = new Map(pedido.itens.map((item) => [item.id, item.quantidade]));

  return {
    id: pedido.id,
    numero: pedido.numero,
    codigo: codigoPedido(pedido.numero),
    tokenAcompanhamento: pedido.tokenAcompanhamento,
    linkNome: pedido.link?.nome ?? null,
    solicitanteNome: pedido.solicitanteNome,
    solicitanteEmail: pedido.solicitanteEmail,
    solicitanteTelefone: pedido.solicitanteTelefone,
    setor: pedido.setor,
    dataPedido: pedido.dataPedido.toISOString(),
    prazoEntrega: pedido.prazoEntrega?.toISOString() ?? null,
    motivo: pedido.motivo,
    fornecedorSugerido: pedido.fornecedorSugerido,
    observacoesSolicitante: pedido.observacoesSolicitante,
    status: pedido.status,
    responsavelId: pedido.responsavelId,
    responsavelNome: pedido.responsavel?.nome ?? null,
    fornecedorId: pedido.fornecedorId,
    fornecedorNome: pedido.fornecedor?.nome ?? null,
    formaPagamento: pedido.formaPagamento,
    faturadoPara: pedido.faturadoPara,
    vencimentoBoleto: pedido.vencimentoBoleto?.toISOString() ?? null,
    frete: decimalToNumber(pedido.frete),
    descontoPercentual: decimalToNumber(pedido.descontoPercentual),
    descontoValor: decimalToNumber(pedido.descontoValor),
    observacoesInternas: pedido.observacoesInternas,
    decididoPorNome: pedido.decididoPor?.nome ?? null,
    decididoEm: pedido.decididoEm?.toISOString() ?? null,
    motivoDecisao: pedido.motivoDecisao,
    compraGerada: pedido.compraGerada
      ? {
          id: pedido.compraGerada.id,
          nome: pedido.compraGerada.nome,
          status: pedido.compraGerada.status,
          valor: decimalToNumber(pedido.compraGerada.valor),
          recebidoPor: pedido.compraGerada.recebidoPor,
          recebidoEm: pedido.compraGerada.recebidoEm?.toISOString() ?? null,
          recebimentoOk: pedido.compraGerada.recebimentoOk,
          notaFiscal: pedido.compraGerada.notaFiscal,
          numeroRnc: pedido.compraGerada.numeroRnc,
        }
      : null,
    itens: pedido.itens.map((item) => ({
      id: item.id,
      ordem: item.ordem,
      quantidade: item.quantidade,
      unidade: item.unidade,
      descricao: item.descricao,
      valorUnitario: item.valorUnitario === null ? null : decimalToNumber(item.valorUnitario),
    })),
    eventos: pedido.eventos.map((evento) => ({
      id: evento.id,
      statusDe: evento.statusDe,
      statusPara: evento.statusPara,
      descricao: evento.descricao,
      comentario: evento.comentario,
      publico: evento.publico,
      autorNome: evento.autorUsuario?.nome ?? null,
      criadoEm: evento.criadoEm.toISOString(),
    })),
    cotacoes: pedido.cotacoes.map((cotacao) => {
      const itens = cotacao.itens.map((item) => ({ pedidoItemId: item.pedidoItemId, valorUnitario: decimalToNumber(item.valorUnitario) }));
      const totais = calcularTotaisPedido({
        itens: itens.map((item) => ({ quantidade: quantidadePorItem.get(item.pedidoItemId) ?? 0, valorUnitario: item.valorUnitario })),
        frete: decimalToNumber(cotacao.frete),
        descontoValor: decimalToNumber(cotacao.descontoValor),
      });
      return {
        id: cotacao.id,
        fornecedorId: cotacao.fornecedorId,
        fornecedorNome: cotacao.fornecedor.nome,
        formaPagamento: cotacao.formaPagamento,
        prazoEntregaDias: cotacao.prazoEntregaDias,
        frete: decimalToNumber(cotacao.frete),
        descontoValor: decimalToNumber(cotacao.descontoValor),
        observacoes: cotacao.observacoes,
        selecionada: cotacao.selecionada,
        itens,
        total: totais.liquido,
        criadoEm: cotacao.criadoEm.toISOString(),
      };
    }),
    criadoEm: pedido.criadoEm.toISOString(),
  };
}

export async function getPedidoPublico(token: string): Promise<PedidoPublicoView | null> {
  if (!token || token.length > 128) return null;
  const pedido = await prisma.pedido.findUnique({
    where: { tokenAcompanhamento: token },
    include: {
      itens: { orderBy: { ordem: "asc" } },
      eventos: { where: { publico: true }, orderBy: { criadoEm: "asc" } },
    },
  });
  if (!pedido) return null;

  return {
    codigo: codigoPedido(pedido.numero),
    solicitanteNome: pedido.solicitanteNome,
    solicitanteEmail: pedido.solicitanteEmail,
    solicitanteTelefone: pedido.solicitanteTelefone,
    setor: pedido.setor,
    dataPedido: pedido.dataPedido.toISOString(),
    prazoEntrega: pedido.prazoEntrega?.toISOString() ?? null,
    motivo: pedido.motivo,
    fornecedorSugerido: pedido.fornecedorSugerido,
    observacoesSolicitante: pedido.observacoesSolicitante,
    status: pedido.status,
    motivoDecisao: pedido.motivoDecisao,
    itens: pedido.itens.map((item) => ({ id: item.id, quantidade: item.quantidade, unidade: item.unidade, descricao: item.descricao })),
    eventos: pedido.eventos.map((evento) => ({
      id: evento.id,
      statusPara: evento.statusPara,
      descricao: evento.descricao,
      comentario: evento.comentario,
      criadoEm: evento.criadoEm.toISOString(),
    })),
    criadoEm: pedido.criadoEm.toISOString(),
  };
}

export async function getLinkSolicitacaoAtivo(token: string) {
  if (!token || token.length > 128) return null;
  const link = await prisma.linkSolicitacao.findUnique({ where: { token } });
  if (!link || !link.ativo) return null;
  if (link.expiraEm && link.expiraEm < new Date()) return null;
  return link;
}

export async function getLinksSolicitacao() {
  const links = await prisma.linkSolicitacao.findMany({
    include: { criadoPor: { select: { nome: true } }, _count: { select: { pedidos: true } } },
    orderBy: { criadoEm: "desc" },
  });

  return links.map<LinkSolicitacaoRow>((link) => ({
    id: link.id,
    token: link.token,
    nome: link.nome,
    setor: link.setor,
    ativo: link.ativo,
    expiraEm: link.expiraEm?.toISOString() ?? null,
    criadoPorNome: link.criadoPor?.nome ?? null,
    totalPedidos: link._count.pedidos,
    criadoEm: link.criadoEm.toISOString(),
  }));
}

export async function getDashboardData() {
  const [compras, orcamentos] = await Promise.all([getCompras(), getOrcamentos()]);
  const now = new Date();
  const startMonth = startOfMonth(now);
  const endMonth = endOfMonth(now);

  const comprasMes = compras.filter((item) => {
    const date = new Date(item.dataCompra);
    return date >= startMonth && date <= endMonth;
  });

  const orcamentosAprovadosMes = orcamentos.filter((item) => {
    const date = new Date(item.dataOrcamento);
    return (
      item.status === StatusOrcamento.APROVADO &&
      date >= startMonth &&
      date <= endMonth
    );
  });

  const comprasPendentes = compras.filter(
    (item) => item.status === StatusCompra.PENDENTE && item.prazoEntrega && isBefore(new Date(item.prazoEntrega), now),
  );

  const boletosSeteDias = compras.filter(
    (item) =>
      item.formaPagamento === FormaPagamento.BOLETO &&
      item.proximoVencimentoBoleto &&
      isAfter(new Date(item.proximoVencimentoBoleto), now) &&
      isBefore(new Date(item.proximoVencimentoBoleto), addDays(now, 7)),
  );

  const comprasMensais = Array.from({ length: 6 }).map((_, index) => {
    const reference = subMonths(now, 5 - index);
    const start = startOfMonth(reference);
    const end = endOfMonth(reference);
    const total = compras
      .filter((item) => {
        const date = new Date(item.dataCompra);
        return date >= start && date <= end;
      })
      .reduce((acc, item) => acc + item.valor, 0);
    return {
      mes: start.toLocaleDateString("pt-BR", { month: "short" }),
      total,
    };
  });

  const orcamentosPorStatus = Object.values(StatusOrcamento).map((status) => ({
    status,
    quantidade: orcamentos.filter((item) => item.status === status).length,
  }));

  const garantiasExpirando = orcamentos.filter((item) => {
    if (!item.temGarantia || !item.prazoGarantiaDias || !item.dataAprovacao) return false;
    const expiration = addDays(new Date(item.dataAprovacao), item.prazoGarantiaDias);
    return expiration >= now && expiration <= addDays(now, 30);
  });

  return {
    compras,
    orcamentos,
    kpis: {
      totalGastoMes: comprasMes.reduce((acc, item) => acc + item.valor, 0),
      totalOrcamentosAprovadosMes: orcamentosAprovadosMes.reduce((acc, item) => acc + item.valor, 0),
      comprasEntregaPendente: comprasPendentes.length,
      boletosSeteDias: boletosSeteDias.length,
    },
    alertas: {
      boletos: compras.filter((item) => {
        if (!item.proximoVencimentoBoleto || item.status !== StatusCompra.PENDENTE) return false;
        const due = new Date(item.proximoVencimentoBoleto);
        return due <= addDays(now, item.avisoDiasAntes);
      }),
      entregas: comprasPendentes,
      garantias: garantiasExpirando,
    },
    comprasMensais,
    orcamentosPorStatus,
  };
}

export async function getBaseLookups() {
  const [fornecedores, clientes, usuarios] = await Promise.all([
    prisma.fornecedor.findMany({ where: { ativo: true }, orderBy: { nome: "asc" } }),
    prisma.cliente.findMany({ where: { ativo: true }, orderBy: { nome: "asc" } }),
    prisma.usuario.findMany({ where: { ativo: true }, orderBy: { nome: "asc" } }),
  ]);

  return { fornecedores, clientes, usuarios };
}
