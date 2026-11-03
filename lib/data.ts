import "server-only";

import { FormaPagamento, Prisma, StatusCompra, StatusOrcamento } from "@prisma/client";
import { addDays, differenceInCalendarDays, endOfMonth, startOfDay, startOfMonth, subMonths } from "date-fns";

import { STATUS_APROVADOS } from "@/lib/labels";
import { prisma } from "@/lib/prisma";
import { decimalToNumber } from "@/lib/utils";
import type { CompraRow, OrcamentoDocumento, OrcamentoRow } from "@/types";

const compraInclude = { fornecedor: { select: { nome: true } } } satisfies Prisma.CompraInclude;

function toCompraRow(compra: Prisma.CompraGetPayload<{ include: typeof compraInclude }>): CompraRow {
  return {
    id: compra.id,
    numero: compra.numero,
    descricao: compra.descricao,
    fornecedorId: compra.fornecedorId,
    fornecedorNome: compra.fornecedor.nome,
    dataCompra: compra.dataCompra.toISOString(),
    prazoEntrega: compra.prazoEntrega?.toISOString() ?? null,
    status: compra.status,
    formaPagamento: compra.formaPagamento,
    vencimentoBoleto: compra.vencimentoBoleto?.toISOString() ?? null,
    pagoEm: compra.pagoEm?.toISOString() ?? null,
    valor: decimalToNumber(compra.valor),
    observacoes: compra.observacoes,
  };
}

const orcamentoInclude = {
  cliente: { select: { nome: true } },
  aprovadoPor: { select: { nome: true } },
} satisfies Prisma.OrcamentoInclude;

export function toOrcamentoRow(orcamento: Prisma.OrcamentoGetPayload<{ include: typeof orcamentoInclude }>): OrcamentoRow {
  return {
    id: orcamento.id,
    numero: orcamento.numero,
    titulo: orcamento.titulo,
    clienteId: orcamento.clienteId,
    clienteNome: orcamento.cliente.nome,
    dataOrcamento: orcamento.dataOrcamento.toISOString(),
    validoAte: orcamento.validoAte?.toISOString() ?? null,
    valor: decimalToNumber(orcamento.valor),
    formaPagamento: orcamento.formaPagamento,
    temGarantia: orcamento.temGarantia,
    prazoGarantiaDias: orcamento.prazoGarantiaDias,
    status: orcamento.status,
    aprovadoPorNome: orcamento.aprovadoPor?.nome ?? null,
    dataAprovacao: orcamento.dataAprovacao?.toISOString() ?? null,
    visualizadoEm: orcamento.visualizadoEm?.toISOString() ?? null,
    respostaNome: orcamento.respostaNome,
    respostaEm: orcamento.respostaEm?.toISOString() ?? null,
  };
}

export async function getCompras(empresaId: string, where: Prisma.CompraWhereInput = {}) {
  const compras = await prisma.compra.findMany({
    where: { ...where, empresaId },
    include: compraInclude,
    orderBy: [{ dataCompra: "desc" }, { numero: "desc" }],
  });
  return compras.map(toCompraRow);
}

export async function getOrcamentos(empresaId: string, where: Prisma.OrcamentoWhereInput = {}) {
  const orcamentos = await prisma.orcamento.findMany({
    where: { ...where, empresaId },
    include: orcamentoInclude,
    orderBy: [{ dataOrcamento: "desc" }, { numero: "desc" }],
  });
  return orcamentos.map(toOrcamentoRow);
}

export async function getEmpresa(empresaId: string) {
  return prisma.empresa.findUniqueOrThrow({ where: { id: empresaId } });
}

export async function getOrcamentoDocumento(where: Prisma.OrcamentoWhereUniqueInput & Prisma.OrcamentoWhereInput) {
  const orcamento = await prisma.orcamento.findFirst({
    where,
    include: {
      itens: { orderBy: { ordem: "asc" } },
      cliente: true,
      empresa: true,
    },
  });
  if (!orcamento) return null;

  const documento: OrcamentoDocumento = {
    numero: orcamento.numero,
    titulo: orcamento.titulo,
    status: orcamento.status,
    dataOrcamento: orcamento.dataOrcamento.toISOString(),
    validoAte: orcamento.validoAte?.toISOString() ?? null,
    subtotal: decimalToNumber(orcamento.subtotal),
    desconto: decimalToNumber(orcamento.desconto),
    valor: decimalToNumber(orcamento.valor),
    formaPagamento: orcamento.formaPagamento,
    temGarantia: orcamento.temGarantia,
    prazoGarantiaDias: orcamento.prazoGarantiaDias,
    prazoIniciarDias: orcamento.prazoIniciarDias,
    prazoEntregarDias: orcamento.prazoEntregarDias,
    oQueEstaIncluso: orcamento.oQueEstaIncluso,
    condicoes: orcamento.condicoes,
    respostaNome: orcamento.respostaNome,
    respostaCliente: orcamento.respostaCliente,
    respostaEm: orcamento.respostaEm?.toISOString() ?? null,
    itens: orcamento.itens.map((item) => ({
      id: item.id,
      descricao: item.descricao,
      unidade: item.unidade,
      quantidade: decimalToNumber(item.quantidade),
      valorUnitario: decimalToNumber(item.valorUnitario),
    })),
    cliente: {
      nome: orcamento.cliente.nome,
      cnpj: orcamento.cliente.cnpj,
      telefone: orcamento.cliente.telefone,
      email: orcamento.cliente.email,
      endereco: orcamento.cliente.endereco,
    },
    empresa: {
      nome: orcamento.empresa.nome,
      cnpj: orcamento.empresa.cnpj,
      telefone: orcamento.empresa.telefone,
      email: orcamento.empresa.email,
      endereco: orcamento.empresa.endereco,
      cidade: orcamento.empresa.cidade,
      logoUrl: orcamento.empresa.logoUrl,
    },
  };

  return { orcamento, documento };
}

export async function getDashboardData(empresaId: string, opcoes: { compras: boolean; orcamentos: boolean }) {
  const now = new Date();
  const hoje = startOfDay(now);

  const [compras, orcamentos] = await Promise.all([
    opcoes.compras ? getCompras(empresaId, { status: { not: StatusCompra.CANCELADO } }) : Promise.resolve([]),
    opcoes.orcamentos ? getOrcamentos(empresaId) : Promise.resolve([]),
  ]);

  const inicioMes = startOfMonth(now);
  const fimMes = endOfMonth(now);
  const noMes = (iso: string) => {
    const date = new Date(iso);
    return date >= inicioMes && date <= fimMes;
  };

  // Contas a pagar: compras ainda não pagas com vencimento nos próximos 7 dias (ou vencidas).
  const aPagar = compras
    .filter((item) => !item.pagoEm && item.formaPagamento === FormaPagamento.BOLETO && item.vencimentoBoleto)
    .filter((item) => new Date(item.vencimentoBoleto!) <= addDays(hoje, 7))
    .sort((a, b) => new Date(a.vencimentoBoleto!).getTime() - new Date(b.vencimentoBoleto!).getTime());

  const entregasAtrasadas = compras.filter(
    (item) => item.status === StatusCompra.PENDENTE && item.prazoEntrega && new Date(item.prazoEntrega) < hoje,
  );

  const aguardandoCliente = orcamentos.filter((item) => item.status === StatusOrcamento.AGUARDANDO_RETORNO);

  const aprovadosMes = orcamentos.filter(
    (item) => STATUS_APROVADOS.includes(item.status) && noMes(item.dataAprovacao ?? item.dataOrcamento),
  );

  const decididos = orcamentos.filter(
    (item) => STATUS_APROVADOS.includes(item.status) || item.status === StatusOrcamento.REPROVADO,
  );
  const taxaAprovacao = decididos.length
    ? Math.round((decididos.filter((item) => STATUS_APROVADOS.includes(item.status)).length / decididos.length) * 100)
    : null;

  const garantiasExpirando = orcamentos
    .filter((item) => item.temGarantia && item.prazoGarantiaDias && item.dataAprovacao)
    .map((item) => ({ ...item, expiraEm: addDays(new Date(item.dataAprovacao!), item.prazoGarantiaDias!) }))
    .filter((item) => item.expiraEm >= hoje && item.expiraEm <= addDays(hoje, 30));

  const meses = Array.from({ length: 6 }).map((_, index) => {
    const referencia = subMonths(now, 5 - index);
    const inicio = startOfMonth(referencia);
    const fim = endOfMonth(referencia);
    const dentro = (iso: string | null) => !!iso && new Date(iso) >= inicio && new Date(iso) <= fim;
    return {
      mes: inicio.toLocaleDateString("pt-BR", { month: "short" }).replace(".", ""),
      compras: compras.filter((item) => dentro(item.dataCompra)).reduce((acc, item) => acc + item.valor, 0),
      aprovados: orcamentos
        .filter((item) => STATUS_APROVADOS.includes(item.status) && dentro(item.dataAprovacao ?? item.dataOrcamento))
        .reduce((acc, item) => acc + item.valor, 0),
    };
  });

  return {
    kpis: {
      gastoMes: compras.filter((item) => noMes(item.dataCompra)).reduce((acc, item) => acc + item.valor, 0),
      aPagarValor: aPagar.reduce((acc, item) => acc + item.valor, 0),
      aPagarQtd: aPagar.length,
      aguardandoValor: aguardandoCliente.reduce((acc, item) => acc + item.valor, 0),
      aguardandoQtd: aguardandoCliente.length,
      aprovadosMesValor: aprovadosMes.reduce((acc, item) => acc + item.valor, 0),
      aprovadosMesQtd: aprovadosMes.length,
      taxaAprovacao,
    },
    aPagar: aPagar.slice(0, 6).map((item) => ({
      ...item,
      dias: differenceInCalendarDays(new Date(item.vencimentoBoleto!), hoje),
    })),
    entregasAtrasadas: entregasAtrasadas.slice(0, 6),
    aguardandoCliente: aguardandoCliente.slice(0, 6),
    garantiasExpirando: garantiasExpirando.slice(0, 6).map((item) => ({ ...item, expiraEm: item.expiraEm.toISOString() })),
    meses,
    temDados: compras.length > 0 || orcamentos.length > 0,
  };
}

export async function getLookups(empresaId: string) {
  const [fornecedores, clientes, usuarios] = await Promise.all([
    prisma.fornecedor.findMany({ where: { empresaId, ativo: true }, orderBy: { nome: "asc" }, select: { id: true, nome: true } }),
    prisma.cliente.findMany({ where: { empresaId, ativo: true }, orderBy: { nome: "asc" }, select: { id: true, nome: true } }),
    prisma.usuario.findMany({ where: { empresaId, ativo: true }, orderBy: { nome: "asc" }, select: { id: true, nome: true } }),
  ]);
  return { fornecedores, clientes, usuarios };
}
