import { z } from "zod";

const inteiroOpcional = (min: number, max?: number) =>
  z
    .union([z.number(), z.string(), z.null()])
    .optional()
    .transform((value) => {
      if (value === null || value === undefined || value === "") return null;
      const parsed = Number(value);
      return Number.isFinite(parsed) ? Math.trunc(parsed) : null;
    })
    .refine((value) => value === null || (value >= min && (max === undefined || value <= max)), "Valor fora do intervalo");

export const fornecedorSchema = z.object({
  nome: z.string().trim().min(2, "Informe o nome do fornecedor"),
  cnpj: z.string().optional().or(z.literal("")),
  telefone: z.string().optional().or(z.literal("")),
  email: z.string().email("E-mail inválido").optional().or(z.literal("")),
  categoria: z.string().optional().or(z.literal("")),
  prazoMedioDias: inteiroOpcional(0),
  avaliacao: inteiroOpcional(1, 5),
  observacoes: z.string().optional().or(z.literal("")),
  ativo: z.boolean().default(true),
});

export type FornecedorInput = z.input<typeof fornecedorSchema>;
