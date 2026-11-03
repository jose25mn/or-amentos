import "server-only";

import { Prisma } from "@prisma/client";

import { NaoEncontrado, regra } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import type { Contexto } from "@/lib/tenant";
import { clienteSchema } from "@/lib/validations/cliente";
import { fornecedorSchema } from "@/lib/validations/fornecedor";

const vazioParaNull = (value?: string | null) => (value ? value : null);

function dadosCliente(payload: unknown) {
  const input = clienteSchema.parse(payload);
  return {
    nome: input.nome,
    cnpj: vazioParaNull(input.cnpj),
    telefone: vazioParaNull(input.telefone),
    email: vazioParaNull(input.email),
    endereco: vazioParaNull(input.endereco),
    observacoes: vazioParaNull(input.observacoes),
    ativo: input.ativo,
  };
}

function dadosFornecedor(payload: unknown) {
  const input = fornecedorSchema.parse(payload);
  return {
    nome: input.nome,
    cnpj: vazioParaNull(input.cnpj),
    telefone: vazioParaNull(input.telefone),
    email: vazioParaNull(input.email),
    categoria: vazioParaNull(input.categoria),
    prazoMedioDias: input.prazoMedioDias ?? null,
    avaliacao: input.avaliacao ?? null,
    observacoes: vazioParaNull(input.observacoes),
    ativo: input.ativo,
  };
}

function cnpjDuplicado(error: unknown) {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
    return regra("Já existe um fornecedor com esse CNPJ.");
  }
  return error;
}

export async function criarCliente(ctx: Contexto, payload: unknown) {
  return prisma.cliente.create({ data: { ...dadosCliente(payload), empresaId: ctx.empresaId }, select: { id: true, nome: true } });
}

export async function atualizarCliente(ctx: Contexto, id: string, payload: unknown) {
  const result = await prisma.cliente.updateMany({ where: { id, empresaId: ctx.empresaId }, data: dadosCliente(payload) });
  if (!result.count) throw new NaoEncontrado("Cliente não encontrado.");
}

export async function excluirCliente(ctx: Contexto, id: string) {
  const emUso = await prisma.orcamento.count({ where: { clienteId: id, empresaId: ctx.empresaId } });
  if (emUso) throw regra("Este cliente tem orçamentos. Desative em vez de excluir.");
  const result = await prisma.cliente.deleteMany({ where: { id, empresaId: ctx.empresaId } });
  if (!result.count) throw new NaoEncontrado("Cliente não encontrado.");
}

export async function criarFornecedor(ctx: Contexto, payload: unknown) {
  try {
    return await prisma.fornecedor.create({
      data: { ...dadosFornecedor(payload), empresaId: ctx.empresaId },
      select: { id: true, nome: true },
    });
  } catch (error) {
    throw cnpjDuplicado(error);
  }
}

export async function atualizarFornecedor(ctx: Contexto, id: string, payload: unknown) {
  try {
    const result = await prisma.fornecedor.updateMany({ where: { id, empresaId: ctx.empresaId }, data: dadosFornecedor(payload) });
    if (!result.count) throw new NaoEncontrado("Fornecedor não encontrado.");
  } catch (error) {
    throw cnpjDuplicado(error);
  }
}

export async function excluirFornecedor(ctx: Contexto, id: string) {
  const emUso = await prisma.compra.count({ where: { fornecedorId: id, empresaId: ctx.empresaId } });
  if (emUso) throw regra("Este fornecedor tem compras. Desative em vez de excluir.");
  const result = await prisma.fornecedor.deleteMany({ where: { id, empresaId: ctx.empresaId } });
  if (!result.count) throw new NaoEncontrado("Fornecedor não encontrado.");
}
