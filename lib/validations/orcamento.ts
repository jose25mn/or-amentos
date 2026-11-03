import { FormaPagamento, StatusOrcamento } from "@prisma/client";
import { z } from "zod";

const numero = z.union([z.number(), z.string()]).transform((value, ctx) => {
  const parsed = typeof value === "number" ? value : Number(String(value).replace(",", "."));
  if (!Number.isFinite(parsed)) {
    ctx.addIssue({ code: "custom", message: "Número inválido" });
    return z.NEVER;
  }
  return parsed;
});

const diasOpcional = z
  .union([z.number(), z.string(), z.null()])
  .optional()
  .transform((value) => {
    if (value === null || value === undefined || value === "") return null;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? Math.trunc(parsed) : null;
  })
  .refine((value) => value === null || value >= 0, "Informe um número de dias válido");

export const itemOrcamentoSchema = z.object({
  descricao: z.string().trim().min(1, "Descreva o item"),
  unidade: z.string().trim().max(10).optional().or(z.literal("")),
  quantidade: numero.refine((value) => value > 0, "Quantidade deve ser maior que zero"),
  valorUnitario: numero.refine((value) => value >= 0, "Valor não pode ser negativo"),
});

export const orcamentoSchema = z
  .object({
    titulo: z.string().trim().min(2, "Dê um título ao orçamento"),
    clienteId: z.string().min(1, "Selecione um cliente"),
    itens: z.array(itemOrcamentoSchema).min(1, "Adicione pelo menos um item"),
    desconto: numero.refine((value) => value >= 0, "Desconto não pode ser negativo").default(0),
    formaPagamento: z.nativeEnum(FormaPagamento),
    validadeDias: diasOpcional,
    temGarantia: z.boolean().default(false),
    prazoGarantiaDias: diasOpcional,
    prazoIniciarDias: diasOpcional,
    prazoEntregarDias: diasOpcional,
    oQueEstaIncluso: z.string().max(1500, "Limite de 1500 caracteres").optional().or(z.literal("")),
    condicoes: z.string().max(3000, "Limite de 3000 caracteres").optional().or(z.literal("")),
    status: z.nativeEnum(StatusOrcamento),
    aprovadoPorId: z.string().optional().or(z.literal("")),
    observacoes: z.string().optional().or(z.literal("")),
  })
  .superRefine((data, ctx) => {
    if (data.temGarantia && !data.prazoGarantiaDias) {
      ctx.addIssue({ code: "custom", path: ["prazoGarantiaDias"], message: "Informe o prazo de garantia" });
    }
    const subtotal = data.itens.reduce((acc, item) => acc + item.quantidade * item.valorUnitario, 0);
    if (data.desconto > subtotal) {
      ctx.addIssue({ code: "custom", path: ["desconto"], message: "Desconto maior que o subtotal" });
    }
  });

export type OrcamentoInput = z.input<typeof orcamentoSchema>;
export type OrcamentoParsed = z.output<typeof orcamentoSchema>;

export const respostaClienteSchema = z.object({
  decisao: z.enum(["APROVAR", "RECUSAR"]),
  nome: z.string().trim().min(2, "Informe seu nome"),
  comentario: z.string().trim().max(1000).optional().or(z.literal("")),
});

export function calcularTotais(itens: { quantidade: number; valorUnitario: number }[], desconto = 0) {
  const subtotal = itens.reduce((acc, item) => acc + item.quantidade * item.valorUnitario, 0);
  const sub = Math.round(subtotal * 100) / 100;
  return { subtotal: sub, total: Math.max(0, Math.round((sub - desconto) * 100) / 100) };
}
