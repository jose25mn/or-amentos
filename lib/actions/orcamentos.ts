"use server";

import { revalidatePath } from "next/cache";
import { Prisma, StatusOrcamento } from "@prisma/client";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { orcamentoSchema } from "@/lib/validations/orcamento";

function orcamentoData(input: ReturnType<typeof orcamentoSchema.parse>, criadoPorId: string) {
  const needsApproval =
    input.status === StatusOrcamento.APROVADO ||
    input.status === StatusOrcamento.EM_EXECUCAO ||
    input.status === StatusOrcamento.CONCLUIDO;
  return {
    clienteId: input.clienteId,
    valor: new Prisma.Decimal(input.valor),
    formaPagamento: input.formaPagamento,
    temGarantia: input.temGarantia,
    prazoGarantiaDias: input.temGarantia ? input.prazoGarantiaDias ?? null : null,
    prazoIniciarDias: input.prazoIniciarDias ?? null,
    prazoEntregarDias: input.prazoEntregarDias ?? null,
    oQueEstaIncluso: input.oQueEstaIncluso || null,
    status: input.status,
    aprovadoPorId: needsApproval ? input.aprovadoPorId || null : null,
    dataAprovacao: needsApproval ? new Date() : null,
    criadoPorId,
    observacoes: input.observacoes || null,
  };
}

export async function createOrcamentoAction(payload: unknown) {
  const session = await auth();
  const parsed = orcamentoSchema.parse(payload);
  await prisma.orcamento.create({ data: orcamentoData(parsed, session!.user.id) });
  revalidatePath("/");
  revalidatePath("/orcamentos");
}

export async function updateOrcamentoAction(id: string, payload: unknown) {
  const session = await auth();
  const parsed = orcamentoSchema.parse(payload);
  await prisma.orcamento.update({
    where: { id },
    data: orcamentoData(parsed, session!.user.id),
  });
  revalidatePath("/");
  revalidatePath("/orcamentos");
  revalidatePath(`/orcamentos/${id}`);
}

export async function deleteOrcamentoAction(id: string) {
  await prisma.orcamento.delete({ where: { id } });
  revalidatePath("/");
  revalidatePath("/orcamentos");
}
