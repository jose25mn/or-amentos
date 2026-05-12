import { FormaPagamento, StatusOrcamento } from "@prisma/client";
import { z } from "zod";

export const orcamentoSchema = z
  .object({
    clienteId: z.string().min(1, "Selecione um cliente"),
    valor: z.string().min(1, "Informe o valor"),
    formaPagamento: z.nativeEnum(FormaPagamento),
    temGarantia: z.boolean().default(false),
    prazoGarantiaDias: z.coerce.number().int().min(1).optional().nullable(),
    prazoIniciarDias: z.coerce.number().int().min(0).optional().nullable(),
    prazoEntregarDias: z.coerce.number().int().min(0).optional().nullable(),
    oQueEstaIncluso: z.string().max(1500, "Limite de 1500 caracteres").optional().or(z.literal("")),
    status: z.nativeEnum(StatusOrcamento),
    aprovadoPorId: z.string().optional().or(z.literal("")),
    observacoes: z.string().optional().or(z.literal("")),
  })
  .superRefine((data, ctx) => {
    if (data.temGarantia && !data.prazoGarantiaDias) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["prazoGarantiaDias"],
        message: "Informe o prazo de garantia",
      });
    }
    if (
      (data.status === StatusOrcamento.APROVADO ||
        data.status === StatusOrcamento.EM_EXECUCAO ||
        data.status === StatusOrcamento.CONCLUIDO) &&
      !data.aprovadoPorId
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["aprovadoPorId"],
        message: "Selecione quem aprovou",
      });
    }
  });

export type OrcamentoInput = z.infer<typeof orcamentoSchema>;
