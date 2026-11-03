import { z } from "zod";

export const cadastroSchema = z.object({
  empresa: z.string().trim().min(2, "Informe o nome da empresa"),
  nome: z.string().trim().min(2, "Informe seu nome"),
  email: z.string().trim().toLowerCase().email("Informe um e-mail válido"),
  senha: z.string().min(8, "A senha precisa de pelo menos 8 caracteres"),
});

export type CadastroInput = z.input<typeof cadastroSchema>;

export const empresaSchema = z.object({
  nome: z.string().trim().min(2, "Informe o nome da empresa"),
  cnpj: z.string().optional().or(z.literal("")),
  telefone: z.string().optional().or(z.literal("")),
  email: z.string().email("E-mail inválido").optional().or(z.literal("")),
  endereco: z.string().optional().or(z.literal("")),
  cidade: z.string().optional().or(z.literal("")),
  logoUrl: z
    .string()
    .max(400_000, "Logo muito grande. Use uma imagem de até 250 KB.")
    .refine((value) => !value || value.startsWith("data:image/") || value.startsWith("https://"), "Logo inválida")
    .optional()
    .or(z.literal("")),
  validadeOrcamentoDias: z.coerce.number().int().min(1).max(365),
  termosOrcamento: z.string().max(3000).optional().or(z.literal("")),
});

export type EmpresaInput = z.input<typeof empresaSchema>;
