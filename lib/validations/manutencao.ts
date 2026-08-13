import { PrioridadeManutencao, StatusManutencao } from "@prisma/client";
import { z } from "zod";

export const manutencaoSchema = z
  .object({
    titulo: z.string().min(3, "Informe o titulo"),
    equipamento: z.string().min(2, "Informe o equipamento"),
    local: z.string().optional().or(z.literal("")),
    responsavel: z.string().optional().or(z.literal("")),
    status: z.nativeEnum(StatusManutencao),
    prioridade: z.nativeEnum(PrioridadeManutencao),
    dataAbertura: z.string().min(1, "Informe a data de abertura"),
    previsaoConclusao: z.string().optional().or(z.literal("")),
    dataConclusao: z.string().optional().or(z.literal("")),
    descricao: z.string().optional().or(z.literal("")),
    observacoes: z.string().optional().or(z.literal("")),
  })
  .superRefine((data, ctx) => {
    if (data.status === StatusManutencao.CONCLUIDA && !data.dataConclusao) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["dataConclusao"],
        message: "Informe a data de conclusao",
      });
    }
  });

export type ManutencaoInput = z.infer<typeof manutencaoSchema>;
