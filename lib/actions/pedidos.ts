"use server";

import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/prisma";
import { pedidoPublicSchema, pedidoSchema } from "@/lib/validations/pedido";

function pedidoData(input: ReturnType<typeof pedidoSchema.parse>) {
  return {
    nome: input.nome,
    produto: input.produto,
    dataPedido: new Date(input.dataPedido),
    motivo: input.motivo,
    status: input.status,
    observacoes: input.observacoes || null,
  };
}

export async function createPedidoPublicAction(payload: unknown) {
  const parsed = pedidoPublicSchema.parse(payload);
  await prisma.pedido.create({
    data: {
      nome: parsed.nome,
      produto: parsed.produto,
      dataPedido: new Date(parsed.dataPedido),
      motivo: parsed.motivo,
    },
  });
  revalidatePath("/pedidos");
}

export async function updatePedidoAction(id: string, payload: unknown) {
  const parsed = pedidoSchema.parse(payload);
  await prisma.pedido.update({
    where: { id },
    data: pedidoData(parsed),
  });
  revalidatePath("/pedidos");
  revalidatePath(`/pedidos/${id}`);
}

export async function deletePedidoAction(id: string) {
  await prisma.pedido.delete({ where: { id } });
  revalidatePath("/pedidos");
}
