"use server";

import bcrypt from "bcrypt";
import { Role } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const createUserSchema = z.object({
  nome: z.string().min(2),
  email: z.string().email(),
  senha: z.string().min(6),
  role: z.nativeEnum(Role),
});

const updateUserSchema = z.object({
  role: z.nativeEnum(Role),
  ativo: z.boolean(),
});

export async function createUsuarioAction(payload: unknown) {
  await auth();
  const parsed = createUserSchema.parse(payload);
  await prisma.usuario.create({
    data: {
      nome: parsed.nome,
      email: parsed.email,
      senhaHash: await bcrypt.hash(parsed.senha, 12),
      role: parsed.role,
    },
  });
  revalidatePath("/configuracoes");
}

export async function updateUsuarioAction(userId: string, payload: unknown) {
  const session = await auth();
  const parsed = updateUserSchema.parse(payload);
  if (session?.user.id === userId && !parsed.ativo) {
    throw new Error("Você não pode desativar o próprio usuário.");
  }

  if (parsed.role !== Role.ADMIN || !parsed.ativo) {
    const adminCount = await prisma.usuario.count({
      where: {
        role: Role.ADMIN,
        ativo: true,
        NOT: { id: userId },
      },
    });
    const current = await prisma.usuario.findUnique({ where: { id: userId } });
    if (current?.role === Role.ADMIN && adminCount < 1) {
      throw new Error("Deve existir ao menos um admin ativo.");
    }
  }

  await prisma.usuario.update({
    where: { id: userId },
    data: parsed,
  });
  revalidatePath("/configuracoes");
}
