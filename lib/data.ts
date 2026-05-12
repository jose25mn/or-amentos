import { FormaPagamento, Role, StatusCompra, StatusOrcamento } from "@prisma/client";
import { addDays, endOfMonth, isAfter, isBefore, startOfMonth, subMonths } from "date-fns";

import { prisma } from "@/lib/prisma";
import { decimalToNumber } from "@/lib/utils";
import type { CompraRow, OrcamentoRow } from "@/types";

export const formaPagamentoLabels: Record<FormaPagamento, string> = {
  BOLETO: "Boleto",
  PIX: "PIX",
  CARTAO_CREDITO: "Cartão de crédito",
  CARTAO_DEBITO: "Cartão de débito",
  TRANSFERENCIA: "Transferência",
  DINHEIRO: "Dinheiro",
  CHEQUE: "Cheque",
  PARCELADO: "Parcelado",
};

export const roleLabels: Record<Role, string> = {
  ADMIN: "Admin",
  COMPRADOR: "Comprador",
  VENDEDOR: "Vendedor",
  VIEWER: "Leitor",
};

export const compraStatusLabels: Record<StatusCompra, string> = {
  PENDENTE: "Pendente",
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

export async function getCompras() {
  const compras = await prisma.compra.findMany({
    include: {
      fornecedor: true,
    },
    orderBy: {
      dataCompra: "desc",
    },
  });

  return compras.map<CompraRow>((compra) => ({
    id: compra.id,
    fornecedorId: compra.fornecedorId,
    fornecedorNome: compra.fornecedor.nome,
    dataCompra: compra.dataCompra.toISOString(),
    prazoEntrega: compra.prazoEntrega?.toISOString() ?? null,
    status: compra.status,
    formaPagamento: compra.formaPagamento,
    vencimentoBoleto: compra.vencimentoBoleto?.toISOString() ?? null,
    valor: decimalToNumber(compra.valor),
    observacoes: compra.observacoes,
  }));
}

export async function getOrcamentos() {
  const orcamentos = await prisma.orcamento.findMany({
    include: {
      cliente: true,
      aprovadoPor: true,
    },
    orderBy: {
      dataOrcamento: "desc",
    },
  });

  return orcamentos.map<OrcamentoRow>((orcamento) => ({
    id: orcamento.id,
    clienteId: orcamento.clienteId,
    clienteNome: orcamento.cliente.nome,
    dataOrcamento: orcamento.dataOrcamento.toISOString(),
    valor: decimalToNumber(orcamento.valor),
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
      item.vencimentoBoleto &&
      isAfter(new Date(item.vencimentoBoleto), now) &&
      isBefore(new Date(item.vencimentoBoleto), addDays(now, 7)),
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
        if (!item.vencimentoBoleto || item.status === StatusCompra.CANCELADO) return false;
        const due = new Date(item.vencimentoBoleto);
        return due <= addDays(now, 3);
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
