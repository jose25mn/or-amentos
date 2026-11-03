import { z } from "zod";

export const clienteSchema = z.object({
  nome: z.string().trim().min(2, "Informe o nome do cliente"),
  cnpj: z.string().optional().or(z.literal("")),
  telefone: z.string().optional().or(z.literal("")),
  email: z.string().email("E-mail inválido").optional().or(z.literal("")),
  endereco: z.string().optional().or(z.literal("")),
  observacoes: z.string().optional().or(z.literal("")),
  ativo: z.boolean().default(true),
});

export type ClienteInput = z.input<typeof clienteSchema>;
