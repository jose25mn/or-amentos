"use server";

import { revalidatePath } from "next/cache";

import { requireRole, ROLES_COMPRAS } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import { fornecedorSchema } from "@/lib/validations/fornecedor";

export async function createFornecedorAction(payload: unknown) {
  await requireRole(ROLES_COMPRAS);
  const parsed = fornecedorSchema.parse(payload);
  const fornecedor = await prisma.fornecedor.create({
    data: {
      ...parsed,
      cnpj: parsed.cnpj || null,
      telefone: parsed.telefone || null,
      email: parsed.email || null,
      categoria: parsed.categoria || null,
      observacoes: parsed.observacoes || null,
    },
  });
  revalidatePath("/fornecedores");
  revalidatePath("/compras/nova");
  return fornecedor.id;
}

export async function updateFornecedorAction(id: string, payload: unknown) {
  await requireRole(ROLES_COMPRAS);
  const parsed = fornecedorSchema.parse(payload);
  await prisma.fornecedor.update({
    where: { id },
    data: {
      ...parsed,
      cnpj: parsed.cnpj || null,
      telefone: parsed.telefone || null,
      email: parsed.email || null,
      categoria: parsed.categoria || null,
      observacoes: parsed.observacoes || null,
    },
  });
  revalidatePath("/fornecedores");
  revalidatePath(`/fornecedores/${id}`);
}

export async function deleteFornecedorAction(id: string) {
  await requireRole(ROLES_COMPRAS);
  await prisma.fornecedor.delete({ where: { id } });
  revalidatePath("/fornecedores");
}
