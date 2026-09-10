import type { FormaPagamento } from "@prisma/client";

// Rotulos sem dependencia de banco: podem ser importados em componentes client.
export const formaPagamentoLabels: Record<FormaPagamento, string> = {
  BOLETO: "Boleto",
  PIX: "PIX",
  CARTAO_CREDITO: "Cartão de crédito",
  CARTAO_DEBITO: "Cartão de débito",
  TRANSFERENCIA: "Transferência",
  DINHEIRO: "Dinheiro",
  CHEQUE: "Cheque",
  PARCELADO: "Parcelado",
  FATURADO: "Faturado",
};
