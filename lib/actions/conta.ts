"use server";

import bcrypt from "bcrypt";
import { Prisma, Role, StatusOrcamento } from "@prisma/client";
import { addDays } from "date-fns";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";

import { avisarRespostaCliente } from "@/lib/alertas";
import { TRIAL_DIAS } from "@/lib/brand";
import { numeroDoc } from "@/lib/labels";
import { prisma } from "@/lib/prisma";
import { exigirContexto } from "@/lib/tenant";
import { cadastroSchema, empresaSchema } from "@/lib/validations/empresa";
import { respostaClienteSchema } from "@/lib/validations/orcamento";

type Resultado = { ok: true } | { ok: false; erro: string };

const TERMOS_PADRAO =
  "Valores válidos até a data indicada. Serviço iniciado após aprovação. Materiais extras não listados serão orçados à parte.";

/** Cria a empresa e o primeiro usuário (administrador). Rota pública. */
export async function cadastrarEmpresaAction(payload: unknown): Promise<Resultado> {
  const parsed = cadastroSchema.safeParse(payload);
  if (!parsed.success) return { ok: false, erro: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  const input = parsed.data;

  const existe = await prisma.usuario.findUnique({ where: { email: input.email }, select: { id: true } });
  if (existe) return { ok: false, erro: "Já existe uma conta com esse e-mail. Entre pela tela de login." };

  try {
    await prisma.empresa.create({
      data: {
        nome: input.empresa,
        email: input.email,
        testeAte: addDays(new Date(), TRIAL_DIAS),
        termosOrcamento: TERMOS_PADRAO,
        usuarios: {
          create: {
            nome: input.nome,
            email: input.email,
            senhaHash: await bcrypt.hash(input.senha, 12),
            role: Role.ADMIN,
          },
        },
      },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { ok: false, erro: "Já existe uma conta com esse e-mail. Entre pela tela de login." };
    }
    throw error;
  }

  return { ok: true };
}

export async function salvarEmpresaAction(payload: unknown): Promise<Resultado> {
  const ctx = await exigirContexto("config", "escrever");
  const parsed = empresaSchema.safeParse(payload);
  if (!parsed.success) return { ok: false, erro: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  const input = parsed.data;

  await prisma.empresa.update({
    where: { id: ctx.empresaId },
    data: {
      nome: input.nome,
      cnpj: input.cnpj || null,
      telefone: input.telefone || null,
      email: input.email || null,
      endereco: input.endereco || null,
      cidade: input.cidade || null,
      logoUrl: input.logoUrl || null,
      validadeOrcamentoDias: input.validadeOrcamentoDias,
      termosOrcamento: input.termosOrcamento || null,
    },
  });
  revalidatePath("/", "layout");
  return { ok: true };
}

/** Resposta do cliente pelo link público do orçamento. Não exige login. */
export async function responderOrcamentoAction(token: string, payload: unknown): Promise<Resultado> {
  const parsed = respostaClienteSchema.safeParse(payload);
  if (!parsed.success) return { ok: false, erro: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  const input = parsed.data;

  const orcamento = await prisma.orcamento.findUnique({
    where: { tokenPublico: token },
    include: { cliente: { select: { nome: true } } },
  });
  if (!orcamento) return { ok: false, erro: "Orçamento não encontrado." };

  const podeResponder =
    orcamento.status === StatusOrcamento.EM_ANALISE || orcamento.status === StatusOrcamento.AGUARDANDO_RETORNO;
  if (!podeResponder) return { ok: false, erro: "Este orçamento já foi respondido." };
  if (orcamento.validoAte && orcamento.validoAte < new Date()) {
    return { ok: false, erro: "A validade deste orçamento acabou. Peça uma versão atualizada." };
  }

  const aprovado = input.decisao === "APROVAR";
  // Atualiza só se ninguém respondeu antes (evita resposta dupla em cliques simultâneos).
  const result = await prisma.orcamento.updateMany({
    where: { id: orcamento.id, respostaEm: null },
    data: {
      status: aprovado ? StatusOrcamento.APROVADO : StatusOrcamento.REPROVADO,
      dataAprovacao: aprovado ? new Date() : null,
      respostaNome: input.nome,
      respostaCliente: input.comentario || null,
      respostaEm: new Date(),
    },
  });
  if (!result.count) return { ok: false, erro: "Este orçamento já foi respondido." };

  const h = await headers();
  const origem = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;
  try {
    await avisarRespostaCliente({
      empresaId: orcamento.empresaId,
      numero: numeroDoc(orcamento.numero),
      titulo: orcamento.titulo,
      cliente: orcamento.cliente.nome,
      aprovado,
      nome: input.nome,
      comentario: input.comentario,
      link: `${origem}/orcamentos/${orcamento.id}`,
    });
  } catch (error) {
    console.error("Falha ao avisar equipe", error);
  }

  revalidatePath(`/p/${token}`);
  return { ok: true };
}
