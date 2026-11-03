import { FormaPagamento, StatusCompra } from "@prisma/client";
import { z } from "zod";

export const compraSchema = z
  .object({
    descricao: z.string().trim().max(200).optional().or(z.literal("")),
    fornecedorId: z.string().min(1, "Selecione um fornecedor"),
    dataCompra: z.string().min(1, "Informe a data da compra"),
    prazoEntrega: z.string().optional().or(z.literal("")),
    status: z.nativeEnum(StatusCompra),
    formaPagamento: z.nativeEnum(FormaPagamento),
    vencimentoBoleto: z.string().optional().or(z.literal("")),
    pago: z.boolean().default(false),
    valor: z
      .string()
      .min(1, "Informe o valor")
      .refine((value) => Number(value) > 0, "Informe um valor maior que zero"),
    observacoes: z.string().optional().or(z.literal("")),
  })
  .superRefine((data, ctx) => {
    if (data.formaPagamento === FormaPagamento.BOLETO && !data.vencimentoBoleto) {
      ctx.addIssue({
        code: "custom",
        path: ["vencimentoBoleto"],
        message: "Informe o vencimento do boleto",
      });
    }
  });

export type CompraInput = z.input<typeof compraSchema>;
