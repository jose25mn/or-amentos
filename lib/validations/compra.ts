import { FormaPagamento, FrequenciaRecorrencia, StatusCompra } from "@prisma/client";
import { z } from "zod";

const compraItemSchema = z.object({
  id: z.string().optional(),
  produto: z.string().trim().min(1, "Informe o produto").max(160, "Use no maximo 160 caracteres"),
  fabricante: z.string().trim().max(120, "Use no maximo 120 caracteres").optional().or(z.literal("")),
  quantidade: z.coerce.number().int().min(1, "Informe a quantidade"),
  valorUnitario: z.string().min(1, "Informe o valor unitario"),
});

export const compraSchema = z
  .object({
    nome: z.string().trim().min(1, "Informe o nome da compra").max(120, "Use no maximo 120 caracteres"),
    fornecedorId: z.string().min(1, "Selecione um fornecedor"),
    dataCompra: z.string().min(1, "Informe a data da compra"),
    prazoEntrega: z.string().optional().or(z.literal("")),
    status: z.nativeEnum(StatusCompra),
    formaPagamento: z.nativeEnum(FormaPagamento),
    vencimentoBoleto: z.string().optional().or(z.literal("")),
    recorrente: z.boolean().default(false),
    frequenciaRecorrencia: z.nativeEnum(FrequenciaRecorrencia).default(FrequenciaRecorrencia.MENSAL),
    avisoDiasAntes: z.coerce.number().int().min(0, "Use no minimo 0 dias").max(60, "Use no maximo 60 dias").default(3),
    notificarEmail: z.boolean().default(true),
    notificarWhatsapp: z.boolean().default(false),
    whatsappDestino: z.string().trim().optional().or(z.literal("")),
    valor: z.string().optional().or(z.literal("")),
    frete: z.string().optional().or(z.literal("")),
    desconto: z.string().optional().or(z.literal("")),
    itens: z.array(compraItemSchema).optional().default([]),
    recebidoPor: z.string().trim().max(120, "Use no maximo 120 caracteres").optional().or(z.literal("")),
    recebidoEm: z.string().optional().or(z.literal("")),
    recebimentoOk: z.boolean().optional(),
    notaFiscal: z.string().trim().max(60, "Use no maximo 60 caracteres").optional().or(z.literal("")),
    numeroRnc: z.string().trim().max(60, "Use no maximo 60 caracteres").optional().or(z.literal("")),
    observacoes: z.string().optional().or(z.literal("")),
  })
  .superRefine((data, ctx) => {
    if (!data.itens.length && !data.valor) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["itens"],
        message: "Adicione pelo menos um produto",
      });
    }

    if (data.formaPagamento === FormaPagamento.BOLETO && !data.vencimentoBoleto) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["vencimentoBoleto"],
        message: "Informe o vencimento do boleto",
      });
    }

    if (data.notificarWhatsapp && !data.whatsappDestino) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["whatsappDestino"],
        message: "Informe o WhatsApp para receber o aviso",
      });
    }

    if (data.prazoEntrega && data.dataCompra && new Date(data.prazoEntrega) < new Date(data.dataCompra)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["prazoEntrega"],
        message: "O prazo de entrega nao pode ser anterior a data da compra",
      });
    }

    if (data.formaPagamento === FormaPagamento.BOLETO && data.vencimentoBoleto && new Date(data.vencimentoBoleto) < new Date(data.dataCompra)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["vencimentoBoleto"],
        message: "O vencimento do boleto nao pode ser anterior a data da compra",
      });
    }

    if ((data.recebidoPor || data.recebidoEm || typeof data.recebimentoOk === "boolean") && (!data.recebidoPor || !data.recebidoEm || typeof data.recebimentoOk !== "boolean")) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["recebidoPor"],
        message: "Informe quem recebeu, data/hora e se estava tudo ok",
      });
    }
  });

export type CompraInput = z.infer<typeof compraSchema>;
