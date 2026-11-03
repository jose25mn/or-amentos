"use server";

import bcrypt from "bcrypt";
import { Prisma, Role } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { PLANOS } from "@/lib/brand";
import { prisma } from "@/lib/prisma";
import { exigirContexto } from "@/lib/tenant";

type Resultado = { ok: true } | { ok: false; erro: string };

const createUserSchema = z.object({
  nome: z.string().trim().min(2, "Informe o nome"),
  email: z.string().trim().toLowerCase().email("E-mail inválido"),
  senha: z.string().min(8, "A senha precisa de pelo menos 8 caracteres"),
  role: z.nativeEnum(Role),
});

const updateUserSchema = z.object({
  role: z.nativeEnum(Role),
  ativo: z.boolean(),
});

export async function createUsuarioAction(payload: unknown): Promise<Resultado> {
  const ctx = await exigirContexto("config", "escrever");
  const parsed = createUserSchema.safeParse(payload);
  if (!parsed.success) return { ok: false, erro: parsed.error.issues[0]?.message ?? "Dados inválidos." };

  const empresa = await prisma.empresa.findUniqueOrThrow({ where: { id: ctx.empresaId }, select: { plano: true } });
  const limite = PLANOS[empresa.plano].maxUsuarios;
  if (limite !== null) {
    const ativos = await prisma.usuario.count({ where: { empresaId: ctx.empresaId, ativo: true } });
    if (ativos >= limite) {
      return { ok: false, erro: `Seu plano permite ${limite} usuários ativos. Passe para o plano Equipe para adicionar mais.` };
    }
  }

  try {
    await prisma.usuario.create({
      data: {
        empresaId: ctx.empresaId,
        nome: parsed.data.nome,
        email: parsed.data.email,
        senhaHash: await bcrypt.hash(parsed.data.senha, 12),
        role: parsed.data.role,
      },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { ok: false, erro: "Esse e-mail já está em uso." };
    }
    throw error;
  }
  revalidatePath("/configuracoes");
  return { ok: true };
}

export async function updateUsuarioAction(userId: string, payload: unknown): Promise<Resultado> {
  const ctx = await exigirContexto("config", "escrever");
  const parsed = updateUserSchema.safeParse(payload);
  if (!parsed.success) return { ok: false, erro: "Dados inválidos." };

  const alvo = await prisma.usuario.findFirst({ where: { id: userId, empresaId: ctx.empresaId } });
  if (!alvo) return { ok: false, erro: "Usuário não encontrado." };

  if (ctx.userId === userId && (!parsed.data.ativo || parsed.data.role !== Role.ADMIN)) {
    return { ok: false, erro: "Você não pode desativar nem rebaixar o próprio usuário." };
  }

  if (alvo.role === Role.ADMIN && (parsed.data.role !== Role.ADMIN || !parsed.data.ativo)) {
    const outrosAdmins = await prisma.usuario.count({
      where: { empresaId: ctx.empresaId, role: Role.ADMIN, ativo: true, NOT: { id: userId } },
    });
    if (outrosAdmins < 1) return { ok: false, erro: "A empresa precisa de pelo menos um administrador ativo." };
  }

  if (!alvo.ativo && parsed.data.ativo) {
    const empresa = await prisma.empresa.findUniqueOrThrow({ where: { id: ctx.empresaId }, select: { plano: true } });
    const limite = PLANOS[empresa.plano].maxUsuarios;
    const ativos = await prisma.usuario.count({ where: { empresaId: ctx.empresaId, ativo: true } });
    if (limite !== null && ativos >= limite) {
      return { ok: false, erro: `Seu plano permite ${limite} usuários ativos.` };
    }
  }

  await prisma.usuario.update({ where: { id: userId }, data: parsed.data });
  revalidatePath("/configuracoes");
  return { ok: true };
}
