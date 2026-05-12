import { FormaPagamento, StatusCompra } from "@prisma/client";
import { z } from "zod";

export const compraSchema = z
  .object({
    fornecedorId: z.string().min(1, "Selecione um fornecedor"),
    dataCompra: z.string().min(1, "Informe a data da compra"),
    prazoEntrega: z.string().optional().or(z.literal("")),
    status: z.nativeEnum(StatusCompra),
    formaPagamento: z.nativeEnum(FormaPagamento),
    vencimentoBoleto: z.string().optional().or(z.literal("")),
    valor: z.string().min(1, "Informe o valor"),
    observacoes: z.string().optional().or(z.literal("")),
  })
  .superRefine((data, ctx) => {
    if (data.formaPagamento === FormaPagamento.BOLETO && !data.vencimentoBoleto) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["vencimentoBoleto"],
        message: "Informe o vencimento do boleto",
      });
    }
  });

export type CompraInput = z.infer<typeof compraSchema>;
