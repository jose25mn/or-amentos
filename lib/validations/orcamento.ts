import { FormaPagamento, PrioridadeManutencao, StatusCompra, StatusManutencao, StatusOrcamento, TipoOrcamento } from "@prisma/client";
import { z } from "zod";

const orcamentoItemSchema = z.object({
  id: z.string().optional(),
  produto: z.string().trim().max(160, "Use no maximo 160 caracteres").optional().or(z.literal("")),
  fabricante: z.string().trim().max(120, "Use no maximo 120 caracteres").optional().or(z.literal("")),
  quantidade: optionalInteger(1),
  valorUnitario: z.string().optional().or(z.literal("")),
});

function optionalInteger(min: number) {
  return z.preprocess(
    (value) => (value === "" || (typeof value === "number" && Number.isNaN(value)) ? null : value),
    z.coerce.number().int().min(min).optional().nullable(),
  );
}

export const orcamentoSchema = z
  .object({
    nome: z.string().trim().min(1, "Informe o nome do orcamento").max(120, "Use no maximo 120 caracteres"),
    tipo: z.nativeEnum(TipoOrcamento).default(TipoOrcamento.COMPRA),
    valor: z.string().optional().or(z.literal("")),
    frete: z.string().optional().or(z.literal("")),
    itens: z.array(orcamentoItemSchema).optional().default([]),
    formaPagamento: z.nativeEnum(FormaPagamento),
    temGarantia: z.boolean().default(false),
    prazoGarantiaDias: optionalInteger(1),
    prazoIniciarDias: optionalInteger(0),
    prazoEntregarDias: optionalInteger(0),
    oQueEstaIncluso: z.string().max(1500, "Limite de 1500 caracteres").optional().or(z.literal("")),
    status: z.nativeEnum(StatusOrcamento),
    aprovadoPorId: z.string().optional().or(z.literal("")),
    observacoes: z.string().optional().or(z.literal("")),
    compraNome: z.string().trim().optional().or(z.literal("")),
    compraFornecedorId: z.string().optional().or(z.literal("")),
    compraDataCompra: z.string().optional().or(z.literal("")),
    compraPrazoEntrega: z.string().optional().or(z.literal("")),
    compraStatus: z.nativeEnum(StatusCompra).optional(),
    compraFormaPagamento: z.nativeEnum(FormaPagamento).optional(),
    compraVencimentoBoleto: z.string().optional().or(z.literal("")),
    compraValor: z.string().optional().or(z.literal("")),
    manutencaoTitulo: z.string().trim().optional().or(z.literal("")),
    manutencaoEquipamento: z.string().trim().optional().or(z.literal("")),
    manutencaoLocal: z.string().trim().optional().or(z.literal("")),
    manutencaoResponsavel: z.string().trim().optional().or(z.literal("")),
    manutencaoStatus: z.nativeEnum(StatusManutencao).optional(),
    manutencaoPrioridade: z.nativeEnum(PrioridadeManutencao).optional(),
    manutencaoPrevisaoConclusao: z.string().optional().or(z.literal("")),
    manutencaoDescricao: z.string().optional().or(z.literal("")),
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

    const aprovado =
      data.status === StatusOrcamento.APROVADO ||
      data.status === StatusOrcamento.EM_EXECUCAO ||
      data.status === StatusOrcamento.CONCLUIDO;

    if (data.tipo === TipoOrcamento.COMPRA) {
      if (!data.itens.length) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["itens"], message: "Adicione pelo menos um produto" });
      }
      data.itens.forEach((item, index) => {
        if (!item.produto) {
          ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["itens", index, "produto"], message: "Informe o produto" });
        }
        if (!item.quantidade) {
          ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["itens", index, "quantidade"], message: "Informe a quantidade" });
        }
        if (!item.valorUnitario) {
          ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["itens", index, "valorUnitario"], message: "Informe o valor unitario" });
        }
      });
    } else if (!data.valor) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["valor"], message: "Informe o valor" });
    }

    if (aprovado && data.tipo === TipoOrcamento.COMPRA) {
      if (!data.compraNome) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["compraNome"], message: "Informe o nome da compra" });
      }
      if (!data.compraFornecedorId) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["compraFornecedorId"], message: "Selecione o fornecedor da compra" });
      }
      if (!data.compraDataCompra) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["compraDataCompra"], message: "Informe a data da compra" });
      }
      if (!data.compraStatus) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["compraStatus"], message: "Informe o status da compra" });
      }
      if (!data.compraFormaPagamento) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["compraFormaPagamento"], message: "Informe a forma de pagamento da compra" });
      }
      if (data.compraFormaPagamento === FormaPagamento.BOLETO && !data.compraVencimentoBoleto) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["compraVencimentoBoleto"], message: "Informe o vencimento do boleto" });
      }
      if (!data.compraValor) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["compraValor"], message: "Informe o valor da compra" });
      }
      if (data.compraPrazoEntrega && data.compraDataCompra && new Date(data.compraPrazoEntrega) < new Date(data.compraDataCompra)) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["compraPrazoEntrega"], message: "O prazo de entrega nao pode ser anterior a data da compra" });
      }
      if (
        data.compraFormaPagamento === FormaPagamento.BOLETO &&
        data.compraVencimentoBoleto &&
        data.compraDataCompra &&
        new Date(data.compraVencimentoBoleto) < new Date(data.compraDataCompra)
      ) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["compraVencimentoBoleto"], message: "O vencimento do boleto nao pode ser anterior a data da compra" });
      }
    }

    if (
      typeof data.prazoIniciarDias === "number" &&
      typeof data.prazoEntregarDias === "number" &&
      data.prazoEntregarDias < data.prazoIniciarDias
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["prazoEntregarDias"],
        message: "O prazo de entrega nao pode ser menor que o prazo para iniciar",
      });
    }
  });

export type OrcamentoInput = z.infer<typeof orcamentoSchema>;

export const orcamentoStatusUpdateSchema = z
  .object({
    status: z.nativeEnum(StatusOrcamento),
    aprovadoPorId: z.string().optional().or(z.literal("")),
    compraNome: z.string().trim().optional().or(z.literal("")),
    compraFornecedorId: z.string().optional().or(z.literal("")),
    compraDataCompra: z.string().optional().or(z.literal("")),
    compraPrazoEntrega: z.string().optional().or(z.literal("")),
    compraStatus: z.nativeEnum(StatusCompra).optional(),
    compraFormaPagamento: z.nativeEnum(FormaPagamento).optional(),
    compraVencimentoBoleto: z.string().optional().or(z.literal("")),
    compraValor: z.string().optional().or(z.literal("")),
    manutencaoTitulo: z.string().trim().optional().or(z.literal("")),
    manutencaoEquipamento: z.string().trim().optional().or(z.literal("")),
    manutencaoLocal: z.string().trim().optional().or(z.literal("")),
    manutencaoResponsavel: z.string().trim().optional().or(z.literal("")),
    manutencaoStatus: z.nativeEnum(StatusManutencao).optional(),
    manutencaoPrioridade: z.nativeEnum(PrioridadeManutencao).optional(),
    manutencaoPrevisaoConclusao: z.string().optional().or(z.literal("")),
    manutencaoDescricao: z.string().optional().or(z.literal("")),
  })
  .superRefine((data, ctx) => {
    const aprovado =
      data.status === StatusOrcamento.APROVADO ||
      data.status === StatusOrcamento.EM_EXECUCAO ||
      data.status === StatusOrcamento.CONCLUIDO;

    if (!aprovado) return;
    if (!data.aprovadoPorId) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["aprovadoPorId"], message: "Selecione quem aprovou" });
    }
  });

export type OrcamentoStatusUpdateInput = z.infer<typeof orcamentoStatusUpdateSchema>;
