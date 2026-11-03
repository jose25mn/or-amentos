import type { FormaPagamento, Plano, Role, StatusCompra, StatusOrcamento } from "@prisma/client";

export const formaPagamentoLabels: Record<FormaPagamento, string> = {
  BOLETO: "Boleto",
  PIX: "PIX",
  CARTAO_CREDITO: "Cartão de crédito",
  CARTAO_DEBITO: "Cartão de débito",
  TRANSFERENCIA: "Transferência",
  DINHEIRO: "Dinheiro",
  CHEQUE: "Cheque",
  PARCELADO: "Parcelado",
};

export const roleLabels: Record<Role, string> = {
  ADMIN: "Administrador",
  COMPRADOR: "Compras",
  VENDEDOR: "Vendas",
  VIEWER: "Só leitura",
};

export const roleDescricoes: Record<Role, string> = {
  ADMIN: "Tudo, inclusive usuários e dados da empresa",
  COMPRADOR: "Compras e fornecedores",
  VENDEDOR: "Orçamentos e clientes",
  VIEWER: "Vê compras e orçamentos, sem editar",
};

export const compraStatusLabels: Record<StatusCompra, string> = {
  PENDENTE: "Aguardando entrega",
  CHEGOU: "Entregue",
  CANCELADO: "Cancelada",
};

export const orcamentoStatusLabels: Record<StatusOrcamento, string> = {
  EM_ANALISE: "Rascunho",
  AGUARDANDO_RETORNO: "Enviado",
  APROVADO: "Aprovado",
  REPROVADO: "Recusado",
  EM_EXECUCAO: "Em execução",
  CONCLUIDO: "Concluído",
  CANCELADO: "Cancelado",
};

// Ordem em que os status aparecem (fluxo natural do orçamento).
export const orcamentoStatusOrdem: StatusOrcamento[] = [
  "EM_ANALISE",
  "AGUARDANDO_RETORNO",
  "APROVADO",
  "EM_EXECUCAO",
  "CONCLUIDO",
  "REPROVADO",
  "CANCELADO",
];

export const planoLabels: Record<Plano, string> = {
  TESTE: "Teste grátis",
  ESSENCIAL: "Essencial",
  EQUIPE: "Equipe",
};

export const STATUS_APROVADOS: StatusOrcamento[] = ["APROVADO", "EM_EXECUCAO", "CONCLUIDO"];

export function numeroDoc(numero: number) {
  return String(numero).padStart(4, "0");
}
