import { FormaPagamento } from "@prisma/client";
import { z } from "zod";

import { ACOES_PEDIDO, type AcaoPedido } from "@/lib/pedidos/regras";

const textoOpcional = (max: number) =>
  z.string().trim().max(max, `Use no maximo ${max} caracteres`).optional().or(z.literal(""));

// Aceita "12,90", "12.90", 12.9 e vazio (null).
const dinheiroOpcional = z.preprocess(
  (value) => {
    if (value === "" || value === null || value === undefined) return null;
    if (typeof value === "string") return Number(value.replace(",", "."));
    return value;
  },
  z.number({ message: "Valor invalido" }).min(0, "O valor nao pode ser negativo").max(99999999, "Valor muito alto").nullable(),
);

const dinheiro = z.preprocess(
  (value) => {
    if (value === "" || value === null || value === undefined) return 0;
    if (typeof value === "string") return Number(value.replace(",", "."));
    return value;
  },
  z.number({ message: "Valor invalido" }).min(0, "O valor nao pode ser negativo").max(99999999, "Valor muito alto"),
);

const dataOpcional = z
  .string()
  .optional()
  .or(z.literal(""))
  .refine((value) => !value || !Number.isNaN(new Date(value).getTime()), "Data invalida");

export const pedidoItemPublicoSchema = z.object({
  id: z.string().optional(),
  quantidade: z.coerce.number({ message: "Informe a quantidade" }).int("Use numero inteiro").min(1, "Minimo 1").max(1000000, "Quantidade muito alta"),
  unidade: z.string().trim().min(1, "Informe a unidade").max(20, "Use no maximo 20 caracteres"),
  descricao: z.string().trim().min(2, "Descreva o produto").max(300, "Use no maximo 300 caracteres"),
});

export const pedidoPublicSchema = z
  .object({
    solicitanteNome: z.string().trim().min(2, "Informe seu nome").max(120, "Use no maximo 120 caracteres"),
    solicitanteEmail: z.string().trim().email("E-mail invalido").max(160).optional().or(z.literal("")),
    solicitanteTelefone: textoOpcional(30),
    setor: textoOpcional(80),
    dataPedido: z.string().min(1, "Informe a data do pedido"),
    prazoEntrega: dataOpcional,
    fornecedorSugerido: textoOpcional(160),
    motivo: z.string().trim().min(5, "Explique o motivo do pedido").max(1500, "Use no maximo 1500 caracteres"),
    observacoesSolicitante: textoOpcional(1500),
    itens: z.array(pedidoItemPublicoSchema).min(1, "Adicione pelo menos um item").max(30, "Maximo de 30 itens por pedido"),
    // Honeypot anti-robo: campo invisivel que pessoas nao preenchem.
    website: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.prazoEntrega && data.dataPedido && new Date(data.prazoEntrega) < new Date(data.dataPedido)) {
      ctx.addIssue({ code: "custom", path: ["prazoEntrega"], message: "O prazo nao pode ser anterior a data do pedido" });
    }
  });

export type PedidoPublicInput = z.input<typeof pedidoPublicSchema>;
export type PedidoPublicData = z.output<typeof pedidoPublicSchema>;

export const pedidoDadosCompraSchema = z
  .object({
    responsavelId: z.string().optional().or(z.literal("")),
    fornecedorId: z.string().optional().or(z.literal("")),
    formaPagamento: z.nativeEnum(FormaPagamento).optional().or(z.literal("")),
    faturadoPara: textoOpcional(160),
    vencimentoBoleto: dataOpcional,
    frete: dinheiro,
    descontoValor: dinheiro,
    observacoesInternas: textoOpcional(3000),
    itens: z
      .array(
        z.object({
          id: z.string().min(1),
          valorUnitario: dinheiroOpcional,
        }),
      )
      .default([]),
  })
  .superRefine((data, ctx) => {
    if (data.formaPagamento === FormaPagamento.FATURADO && !data.faturadoPara) {
      ctx.addIssue({ code: "custom", path: ["faturadoPara"], message: "Informe para quem sera faturado" });
    }
  });

export type PedidoDadosCompraInput = z.input<typeof pedidoDadosCompraSchema>;

export const pedidoAcaoSchema = z
  .object({
    acao: z.enum(Object.keys(ACOES_PEDIDO) as [AcaoPedido, ...AcaoPedido[]]),
    comentario: textoOpcional(1500),
    publico: z.boolean().optional(),
    // Usados apenas ao aprovar (geram a compra).
    compraNome: textoOpcional(120),
    dataCompra: dataOpcional,
    prazoEntrega: dataOpcional,
  })
  .superRefine((data, ctx) => {
    if (ACOES_PEDIDO[data.acao].exigeComentario && !data.comentario) {
      ctx.addIssue({ code: "custom", path: ["comentario"], message: "Escreva um comentario explicando" });
    }
  });

export type PedidoAcaoInput = z.input<typeof pedidoAcaoSchema>;

export const pedidoCotacaoSchema = z.object({
  fornecedorId: z.string().min(1, "Selecione o fornecedor"),
  formaPagamento: z.nativeEnum(FormaPagamento).optional().or(z.literal("")),
  prazoEntregaDias: z.preprocess(
    (value) => (value === "" || value === null || value === undefined ? null : value),
    z.coerce.number().int().min(0, "Prazo invalido").max(3650).nullable(),
  ),
  frete: dinheiro,
  descontoValor: dinheiro,
  observacoes: textoOpcional(1500),
  itens: z
    .array(
      z.object({
        pedidoItemId: z.string().min(1),
        valorUnitario: dinheiro,
      }),
    )
    .min(1, "Informe os valores dos itens"),
});

export type PedidoCotacaoInput = z.input<typeof pedidoCotacaoSchema>;

const validadeLink = dataOpcional.refine(
  (value) => !value || new Date(`${value}T23:59:59`) >= new Date(),
  "A validade nao pode ser uma data que ja passou",
);

export const linkSolicitacaoSchema = z.object({
  nome: z.string().trim().min(2, "Informe um nome para o link").max(120),
  setor: textoOpcional(80),
  expiraEm: validadeLink,
});

// Vazio ou null remove a validade (o link deixa de expirar).
export const linkSolicitacaoUpdateSchema = z.object({
  ativo: z.boolean().optional(),
  expiraEm: validadeLink.nullable(),
});
