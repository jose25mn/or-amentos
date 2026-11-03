import "server-only";

import { Role } from "@prisma/client";
import { redirect } from "next/navigation";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export type Area = "compras" | "orcamentos" | "config";
export type Acesso = "ler" | "escrever";

export type Contexto = {
  userId: string;
  empresaId: string;
  role: Role;
  nome: string;
};

export class AcessoNegado extends Error {
  status: number;
  constructor(message = "Sem permissão para esta ação.", status = 403) {
    super(message);
    this.status = status;
  }
}

const permissoes: Record<Role, Record<Area, Acesso[]>> = {
  ADMIN: { compras: ["ler", "escrever"], orcamentos: ["ler", "escrever"], config: ["ler", "escrever"] },
  COMPRADOR: { compras: ["ler", "escrever"], orcamentos: [], config: [] },
  VENDEDOR: { compras: [], orcamentos: ["ler", "escrever"], config: [] },
  VIEWER: { compras: ["ler"], orcamentos: ["ler"], config: [] },
};

export function pode(role: Role, area: Area, acesso: Acesso = "ler") {
  return permissoes[role][area].includes(acesso);
}

// Revalida o usuário no banco a cada requisição: usuário desativado ou com
// papel alterado perde o acesso na hora, sem esperar o token expirar.
async function carregarContexto(): Promise<Contexto | null> {
  const session = await auth();
  const id = session?.user?.id;
  if (!id) return null;

  const usuario = await prisma.usuario.findUnique({
    where: { id },
    select: { id: true, empresaId: true, role: true, ativo: true, nome: true },
  });
  if (!usuario || !usuario.ativo) return null;

  return { userId: usuario.id, empresaId: usuario.empresaId, role: usuario.role, nome: usuario.nome };
}

/** Para páginas: manda para o login se não houver sessão. */
export async function contextoDaPagina(area?: Area, acesso: Acesso = "ler") {
  const ctx = await carregarContexto();
  if (!ctx) redirect("/login");
  if (area && !pode(ctx.role, area, acesso)) redirect("/painel?error=forbidden");
  return ctx;
}

/** Para actions e rotas de API: lança erro em vez de redirecionar. */
export async function exigirContexto(area?: Area, acesso: Acesso = "ler") {
  const ctx = await carregarContexto();
  if (!ctx) throw new AcessoNegado("Sessão expirada. Entre de novo.", 401);
  if (area && !pode(ctx.role, area, acesso)) throw new AcessoNegado();
  return ctx;
}
