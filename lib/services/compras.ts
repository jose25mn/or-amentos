import "server-only";

import { Prisma } from "@prisma/client";

import { NaoEncontrado, regra } from "@/lib/api";
import { dataDoInput } from "@/lib/utils";
import { prisma } from "@/lib/prisma";
import type { Contexto } from "@/lib/tenant";
import { compraSchema } from "@/lib/validations/compra";

async function garantirFornecedor(empresaId: string, fornecedorId: string) {
  const fornecedor = await prisma.fornecedor.findFirst({ where: { id: fornecedorId, empresaId }, select: { id: true } });
  if (!fornecedor) throw regra("Fornecedor não encontrado.");
}

function dados(input: ReturnType<typeof compraSchema.parse>, pagoEmAtual: Date | null = null) {
  return {
    descricao: input.descricao || null,
    fornecedorId: input.fornecedorId,
    dataCompra: dataDoInput(input.dataCompra),
    prazoEntrega: input.prazoEntrega ? dataDoInput(input.prazoEntrega) : null,
    status: input.status,
    formaPagamento: input.formaPagamento,
    vencimentoBoleto: input.formaPagamento === "BOLETO" && input.vencimentoBoleto ? dataDoInput(input.vencimentoBoleto) : null,
    pagoEm: input.pago ? (pagoEmAtual ?? new Date()) : null,
    valor: new Prisma.Decimal(input.valor),
    observacoes: input.observacoes || null,
  };
}

export async function criarCompra(ctx: Contexto, payload: unknown) {
  const input = compraSchema.parse(payload);
  await garantirFornecedor(ctx.empresaId, input.fornecedorId);

  return prisma.$transaction(async (tx) => {
    const empresa = await tx.empresa.update({
      where: { id: ctx.empresaId },
      data: { proximoNumeroCompra: { increment: 1 } },
      select: { proximoNumeroCompra: true },
    });
    return tx.compra.create({
      data: {
        ...dados(input),
        empresaId: ctx.empresaId,
        numero: empresa.proximoNumeroCompra - 1,
        criadoPorId: ctx.userId,
      },
      select: { id: true, numero: true },
    });
  });
}

export async function atualizarCompra(ctx: Contexto, id: string, payload: unknown) {
  const input = compraSchema.parse(payload);
  const atual = await prisma.compra.findFirst({ where: { id, empresaId: ctx.empresaId }, select: { pagoEm: true } });
  if (!atual) throw new NaoEncontrado("Compra não encontrada.");
  await garantirFornecedor(ctx.empresaId, input.fornecedorId);
  await prisma.compra.update({ where: { id }, data: dados(input, atual.pagoEm) });
}

export async function marcarCompraPaga(ctx: Contexto, id: string, pago: boolean) {
  const result = await prisma.compra.updateMany({
    where: { id, empresaId: ctx.empresaId },
    data: { pagoEm: pago ? new Date() : null },
  });
  if (!result.count) throw new NaoEncontrado("Compra não encontrada.");
}

export async function excluirCompra(ctx: Contexto, id: string) {
  const result = await prisma.compra.deleteMany({ where: { id, empresaId: ctx.empresaId } });
  if (!result.count) throw new NaoEncontrado("Compra não encontrada.");
}
