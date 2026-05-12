import { z } from "zod";

export const fornecedorSchema = z.object({
  nome: z.string().min(2, "Informe o nome do fornecedor"),
  cnpj: z.string().optional().or(z.literal("")),
  telefone: z.string().optional().or(z.literal("")),
  email: z.string().email("E-mail inválido").optional().or(z.literal("")),
  categoria: z.string().optional().or(z.literal("")),
  prazoMedioDias: z.coerce.number().int().min(0).optional().nullable(),
  avaliacao: z.coerce.number().int().min(1).max(5).optional().nullable(),
  observacoes: z.string().optional().or(z.literal("")),
  ativo: z.boolean().default(true),
});

export type FornecedorInput = z.infer<typeof fornecedorSchema>;
