import { FormaPagamento, Role, StatusPedido } from "@prisma/client";

// Regras compartilhadas entre servidor e interface: sem acesso a banco aqui.

export const pedidoStatusLabels: Record<StatusPedido, string> = {
  SOLICITADO: "Solicitado",
  EM_ANALISE: "Em análise",
  AJUSTE_SOLICITADO: "Ajuste solicitado",
  EM_COTACAO: "Em cotação",
  APROVADO: "Aprovado",
  RECUSADO: "Recusado",
  ATENDIDO: "Atendido",
  CANCELADO: "Cancelado",
};

export const UNIDADES_SUGERIDAS = ["un", "cx", "pc", "pct", "par", "kg", "g", "m", "m²", "l", "rolo", "jogo", "kit"];

// Datas de <input type="date"> sao gravadas ao meio-dia UTC para nao "voltar um dia" no fuso do Brasil.
export function dataDoFormulario(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T12:00:00.000Z`) : new Date(value);
}

export function codigoPedido(numero: number) {
  return `PC-${String(numero).padStart(4, "0")}`;
}

// Status em que o pedido ainda pode ter precos, fornecedor e cotacoes alterados.
export const STATUS_EDITAVEIS: StatusPedido[] = [
  StatusPedido.SOLICITADO,
  StatusPedido.EM_ANALISE,
  StatusPedido.AJUSTE_SOLICITADO,
  StatusPedido.EM_COTACAO,
];

export const STATUS_ABERTOS: StatusPedido[] = [StatusPedido.SOLICITADO, StatusPedido.EM_ANALISE, StatusPedido.EM_COTACAO];

export const ROLES_GESTAO_PEDIDO: Role[] = [Role.ADMIN, Role.COMPRADOR];
export const ROLES_DECISAO_PEDIDO: Role[] = [Role.ADMIN];

export type AcaoPedido =
  | "iniciar_analise"
  | "solicitar_ajuste"
  | "iniciar_cotacao"
  | "aprovar"
  | "recusar"
  | "cancelar"
  | "reabrir"
  | "marcar_atendido"
  | "comentar";

type AcaoConfig = {
  label: string;
  de: StatusPedido[] | "todos";
  para: StatusPedido | null;
  roles: Role[];
  exigeComentario: boolean;
  // Mudancas publicas aparecem para o solicitante e disparam e-mail para ele.
  publico: boolean;
  descricao: string;
};

export const ACOES_PEDIDO: Record<AcaoPedido, AcaoConfig> = {
  iniciar_analise: {
    label: "Iniciar análise",
    de: [StatusPedido.SOLICITADO, StatusPedido.AJUSTE_SOLICITADO],
    para: StatusPedido.EM_ANALISE,
    roles: ROLES_GESTAO_PEDIDO,
    exigeComentario: false,
    publico: true,
    descricao: "Pedido em análise pelo responsável",
  },
  solicitar_ajuste: {
    label: "Solicitar ajuste",
    de: STATUS_ABERTOS,
    para: StatusPedido.AJUSTE_SOLICITADO,
    roles: ROLES_GESTAO_PEDIDO,
    exigeComentario: true,
    publico: true,
    descricao: "Ajuste solicitado ao solicitante",
  },
  iniciar_cotacao: {
    label: "Iniciar cotação",
    de: [StatusPedido.SOLICITADO, StatusPedido.EM_ANALISE],
    para: StatusPedido.EM_COTACAO,
    roles: ROLES_GESTAO_PEDIDO,
    exigeComentario: false,
    publico: true,
    descricao: "Pedido em cotação com fornecedores",
  },
  aprovar: {
    label: "Aprovar",
    de: STATUS_ABERTOS,
    para: StatusPedido.APROVADO,
    roles: ROLES_DECISAO_PEDIDO,
    exigeComentario: false,
    publico: true,
    descricao: "Pedido aprovado e compra gerada",
  },
  recusar: {
    label: "Recusar",
    de: [...STATUS_ABERTOS, StatusPedido.AJUSTE_SOLICITADO],
    para: StatusPedido.RECUSADO,
    roles: ROLES_DECISAO_PEDIDO,
    exigeComentario: true,
    publico: true,
    descricao: "Pedido recusado",
  },
  cancelar: {
    label: "Cancelar",
    de: [...STATUS_ABERTOS, StatusPedido.AJUSTE_SOLICITADO],
    para: StatusPedido.CANCELADO,
    roles: ROLES_GESTAO_PEDIDO,
    exigeComentario: true,
    publico: true,
    descricao: "Pedido cancelado",
  },
  reabrir: {
    label: "Reabrir",
    de: [StatusPedido.RECUSADO, StatusPedido.CANCELADO],
    para: StatusPedido.EM_ANALISE,
    roles: ROLES_DECISAO_PEDIDO,
    exigeComentario: false,
    publico: true,
    descricao: "Pedido reaberto para análise",
  },
  marcar_atendido: {
    label: "Marcar como atendido",
    de: [StatusPedido.APROVADO],
    para: StatusPedido.ATENDIDO,
    roles: ROLES_GESTAO_PEDIDO,
    exigeComentario: false,
    publico: true,
    descricao: "Pedido atendido",
  },
  comentar: {
    label: "Comentar",
    de: "todos",
    para: null,
    roles: ROLES_GESTAO_PEDIDO,
    exigeComentario: true,
    publico: false,
    descricao: "Comentário",
  },
};

export function acaoPermitida(acao: AcaoPedido, status: StatusPedido, role: Role | string | undefined) {
  const config = ACOES_PEDIDO[acao];
  if (!role || !config.roles.includes(role as Role)) return false;
  return config.de === "todos" || config.de.includes(status);
}

export function acoesDisponiveis(status: StatusPedido, role: Role | string | undefined) {
  return (Object.keys(ACOES_PEDIDO) as AcaoPedido[]).filter((acao) => acao !== "comentar" && acaoPermitida(acao, status, role));
}

export const FORMAS_A_VISTA: FormaPagamento[] = [
  FormaPagamento.DINHEIRO,
  FormaPagamento.PIX,
  FormaPagamento.TRANSFERENCIA,
  FormaPagamento.CARTAO_DEBITO,
];

// Calculo em centavos para evitar erro de ponto flutuante nos totais.
function centavos(value: number | string | null | undefined) {
  const parsed = typeof value === "string" ? Number(value.replace(",", ".")) : value ?? 0;
  return Number.isFinite(parsed) ? Math.round(parsed * 100) : 0;
}

export function calcularTotaisPedido({
  itens,
  frete,
  descontoValor,
}: {
  itens: { quantidade: number | string | null | undefined; valorUnitario: number | string | null | undefined }[];
  frete?: number | string | null;
  descontoValor?: number | string | null;
}) {
  const brutoCentavos = itens.reduce((total, item) => {
    const quantidade = Number(item.quantidade) || 0;
    return total + centavos(item.valorUnitario) * quantidade;
  }, 0);
  const freteCentavos = centavos(frete);
  const descontoCentavos = centavos(descontoValor);
  const bruto = brutoCentavos / 100;

  return {
    bruto,
    frete: freteCentavos / 100,
    desconto: descontoCentavos / 100,
    descontoPercentual: brutoCentavos > 0 ? Math.round((descontoCentavos / brutoCentavos) * 10000) / 100 : 0,
    liquido: (brutoCentavos - descontoCentavos + freteCentavos) / 100,
    precificado: itens.length > 0 && itens.every((item) => item.valorUnitario !== null && item.valorUnitario !== undefined && item.valorUnitario !== ""),
  };
}

export function descontoPorPercentual(bruto: number, percentual: number) {
  return Math.round(bruto * percentual) / 100;
}
