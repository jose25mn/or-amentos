"use server";

import { revalidatePath } from "next/cache";

import { requireRole } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import { manutencaoSchema } from "@/lib/validations/manutencao";

function manutencaoData(input: ReturnType<typeof manutencaoSchema.parse>, criadoPorId: string) {
  return {
    titulo: input.titulo,
    equipamento: input.equipamento,
    local: input.local || null,
    responsavel: input.responsavel || null,
    status: input.status,
    prioridade: input.prioridade,
    dataAbertura: new Date(input.dataAbertura),
    previsaoConclusao: input.previsaoConclusao ? new Date(input.previsaoConclusao) : null,
    dataConclusao: input.dataConclusao ? new Date(input.dataConclusao) : null,
    descricao: input.descricao || null,
    observacoes: input.observacoes || null,
    criadoPorId,
  };
}

export async function createManutencaoAction(payload: unknown) {
  const user = await requireRole();
  const parsed = manutencaoSchema.parse(payload);
  const manutencao = await prisma.manutencao.create({ data: manutencaoData(parsed, user.id) });
  revalidatePath("/manutencoes");
  return manutencao.id;
}

export async function updateManutencaoAction(id: string, payload: unknown) {
  const user = await requireRole();
  const parsed = manutencaoSchema.parse(payload);
  await prisma.manutencao.update({
    where: { id },
    data: manutencaoData(parsed, user.id),
  });
  revalidatePath("/manutencoes");
  revalidatePath(`/manutencoes/${id}`);
}

export async function deleteManutencaoAction(id: string) {
  await requireRole();
  await prisma.manutencao.delete({ where: { id } });
  revalidatePath("/manutencoes");
}
