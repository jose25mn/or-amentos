"use server";

import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/prisma";
import { clienteSchema } from "@/lib/validations/cliente";

export async function createClienteAction(payload: unknown) {
  const parsed = clienteSchema.parse(payload);
  await prisma.cliente.create({
    data: {
      ...parsed,
      cnpj: parsed.cnpj || null,
      telefone: parsed.telefone || null,
      email: parsed.email || null,
      observacoes: parsed.observacoes || null,
    },
  });
  revalidatePath("/clientes");
  revalidatePath("/orcamentos/novo");
}

export async function updateClienteAction(id: string, payload: unknown) {
  const parsed = clienteSchema.parse(payload);
  await prisma.cliente.update({
    where: { id },
    data: {
      ...parsed,
      cnpj: parsed.cnpj || null,
      telefone: parsed.telefone || null,
      email: parsed.email || null,
      observacoes: parsed.observacoes || null,
    },
  });
  revalidatePath("/clientes");
  revalidatePath(`/clientes/${id}`);
}

export async function deleteClienteAction(id: string) {
  await prisma.cliente.delete({ where: { id } });
  revalidatePath("/clientes");
}
