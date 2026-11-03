import "server-only";

import { Prisma, StatusOrcamento } from "@prisma/client";
import { addDays } from "date-fns";

import { NaoEncontrado, regra } from "@/lib/api";
import { STATUS_APROVADOS } from "@/lib/labels";
import { prisma } from "@/lib/prisma";
import type { Contexto } from "@/lib/tenant";
import { calcularTotais, orcamentoSchema, type OrcamentoParsed } from "@/lib/validations/orcamento";

async function validarRelacoes(empresaId: string, input: OrcamentoParsed) {
  const cliente = await prisma.cliente.findFirst({ where: { id: input.clienteId, empresaId }, select: { id: true } });
  if (!cliente) throw regra("Cliente não encontrado.");
  if (input.aprovadoPorId) {
    const usuario = await prisma.usuario.findFirst({ where: { id: input.aprovadoPorId, empresaId }, select: { id: true } });
    if (!usuario) throw regra("Usuário aprovador não encontrado.");
  }
}

function dados(
  input: OrcamentoParsed,
  atual?: { status: StatusOrcamento; dataAprovacao: Date | null; dataOrcamento: Date },
) {
  const { subtotal, total } = calcularTotais(input.itens, input.desconto);
  const aprovado = STATUS_APROVADOS.includes(input.status);
  const jaEstavaAprovado = atual ? STATUS_APROVADOS.includes(atual.status) : false;
  const base = atual?.dataOrcamento ?? new Date();

  return {
    titulo: input.titulo,
    clienteId: input.clienteId,
    subtotal: new Prisma.Decimal(subtotal),
    desconto: new Prisma.Decimal(input.desconto),
    valor: new Prisma.Decimal(total),
    validoAte: input.validadeDias ? addDays(base, input.validadeDias) : null,
    formaPagamento: input.formaPagamento,
    temGarantia: input.temGarantia,
    prazoGarantiaDias: input.temGarantia ? input.prazoGarantiaDias : null,
    prazoIniciarDias: input.prazoIniciarDias,
    prazoEntregarDias: input.prazoEntregarDias,
    oQueEstaIncluso: input.oQueEstaIncluso || null,
    condicoes: input.condicoes || null,
    status: input.status,
    aprovadoPorId: aprovado ? input.aprovadoPorId || null : null,
    // Mantém a data original se já estava aprovado; não reescreve a cada edição.
    dataAprovacao: aprovado ? (jaEstavaAprovado ? (atual?.dataAprovacao ?? new Date()) : new Date()) : null,
    observacoes: input.observacoes || null,
  };
}

function itensData(input: OrcamentoParsed) {
  return input.itens.map((item, index) => ({
    ordem: index,
    descricao: item.descricao,
    unidade: item.unidade || null,
    quantidade: new Prisma.Decimal(item.quantidade),
    valorUnitario: new Prisma.Decimal(item.valorUnitario),
  }));
}

export async function criarOrcamento(ctx: Contexto, payload: unknown) {
  const input = orcamentoSchema.parse(payload);
  await validarRelacoes(ctx.empresaId, input);

  return prisma.$transaction(async (tx) => {
    const empresa = await tx.empresa.update({
      where: { id: ctx.empresaId },
      data: { proximoNumeroOrcamento: { increment: 1 } },
      select: { proximoNumeroOrcamento: true },
    });
    return tx.orcamento.create({
      data: {
        ...dados(input),
        empresaId: ctx.empresaId,
        numero: empresa.proximoNumeroOrcamento - 1,
        criadoPorId: ctx.userId,
        itens: { create: itensData(input) },
      },
      select: { id: true, numero: true },
    });
  });
}

export async function atualizarOrcamento(ctx: Contexto, id: string, payload: unknown) {
  const input = orcamentoSchema.parse(payload);
  const atual = await prisma.orcamento.findFirst({
    where: { id, empresaId: ctx.empresaId },
    select: { status: true, dataAprovacao: true, dataOrcamento: true },
  });
  if (!atual) throw new NaoEncontrado("Orçamento não encontrado.");
  await validarRelacoes(ctx.empresaId, input);

  await prisma.$transaction([
    prisma.itemOrcamento.deleteMany({ where: { orcamentoId: id } }),
    prisma.orcamento.update({
      where: { id },
      data: { ...dados(input, atual), itens: { create: itensData(input) } },
    }),
  ]);
  return { id };
}

export async function mudarStatusOrcamento(ctx: Contexto, id: string, status: StatusOrcamento) {
  const atual = await prisma.orcamento.findFirst({
    where: { id, empresaId: ctx.empresaId },
    select: { status: true, dataAprovacao: true },
  });
  if (!atual) throw new NaoEncontrado("Orçamento não encontrado.");
  const aprovado = STATUS_APROVADOS.includes(status);
  await prisma.orcamento.update({
    where: { id },
    data: {
      status,
      dataAprovacao: aprovado ? (atual.dataAprovacao ?? new Date()) : null,
      aprovadoPorId: aprovado && !atual.dataAprovacao ? ctx.userId : undefined,
    },
  });
}

/** Marca como enviado (rascunho → enviado) quando o link é copiado/compartilhado. */
export async function marcarEnviado(ctx: Contexto, id: string) {
  await prisma.orcamento.updateMany({
    where: { id, empresaId: ctx.empresaId, status: StatusOrcamento.EM_ANALISE },
    data: { status: StatusOrcamento.AGUARDANDO_RETORNO },
  });
}

export async function duplicarOrcamento(ctx: Contexto, id: string) {
  const original = await prisma.orcamento.findFirst({
    where: { id, empresaId: ctx.empresaId },
    include: { itens: { orderBy: { ordem: "asc" } } },
  });
  if (!original) throw new NaoEncontrado("Orçamento não encontrado.");

  return prisma.$transaction(async (tx) => {
    const empresa = await tx.empresa.update({
      where: { id: ctx.empresaId },
      data: { proximoNumeroOrcamento: { increment: 1 } },
      select: { proximoNumeroOrcamento: true, validadeOrcamentoDias: true },
    });
    return tx.orcamento.create({
      data: {
        empresaId: ctx.empresaId,
        numero: empresa.proximoNumeroOrcamento - 1,
        titulo: original.titulo,
        clienteId: original.clienteId,
        validoAte: addDays(new Date(), empresa.validadeOrcamentoDias),
        subtotal: original.subtotal,
        desconto: original.desconto,
        valor: original.valor,
        formaPagamento: original.formaPagamento,
        temGarantia: original.temGarantia,
        prazoGarantiaDias: original.prazoGarantiaDias,
        prazoIniciarDias: original.prazoIniciarDias,
        prazoEntregarDias: original.prazoEntregarDias,
        oQueEstaIncluso: original.oQueEstaIncluso,
        condicoes: original.condicoes,
        observacoes: original.observacoes,
        criadoPorId: ctx.userId,
        itens: {
          create: original.itens.map((item) => ({
            ordem: item.ordem,
            descricao: item.descricao,
            unidade: item.unidade,
            quantidade: item.quantidade,
            valorUnitario: item.valorUnitario,
          })),
        },
      },
      select: { id: true },
    });
  });
}

export async function excluirOrcamento(ctx: Contexto, id: string) {
  const result = await prisma.orcamento.deleteMany({ where: { id, empresaId: ctx.empresaId } });
  if (!result.count) throw new NaoEncontrado("Orçamento não encontrado.");
}
