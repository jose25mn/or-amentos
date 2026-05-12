"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { compraSchema } from "@/lib/validations/compra";

function compraData(input: ReturnType<typeof compraSchema.parse>, criadoPorId: string) {
  return {
    fornecedorId: input.fornecedorId,
    dataCompra: new Date(input.dataCompra),
    prazoEntrega: input.prazoEntrega ? new Date(input.prazoEntrega) : null,
    status: input.status,
    formaPagamento: input.formaPagamento,
    vencimentoBoleto: input.vencimentoBoleto ? new Date(input.vencimentoBoleto) : null,
    valor: new Prisma.Decimal(input.valor),
    observacoes: input.observacoes || null,
    criadoPorId,
  };
}

export async function createCompraAction(payload: unknown) {
  const session = await auth();
  const parsed = compraSchema.parse(payload);
  await prisma.compra.create({ data: compraData(parsed, session!.user.id) });
  revalidatePath("/");
  revalidatePath("/compras");
}

export async function updateCompraAction(id: string, payload: unknown) {
  const session = await auth();
  const parsed = compraSchema.parse(payload);
  await prisma.compra.update({
    where: { id },
    data: compraData(parsed, session!.user.id),
  });
  revalidatePath("/");
  revalidatePath("/compras");
  revalidatePath(`/compras/${id}`);
}

export async function deleteCompraAction(id: string) {
  await prisma.compra.delete({ where: { id } });
  revalidatePath("/");
  revalidatePath("/compras");
}
