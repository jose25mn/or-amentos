import type {
  Cliente,
  Fornecedor,
  FormaPagamento,
  FrequenciaRecorrencia,
  PrioridadeManutencao,
  Role,
  StatusCompra,
  StatusManutencao,
  StatusOrcamento,
  StatusPedido,
  TipoOrcamento,
  Usuario,
} from "@prisma/client";

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
};

export type UsuarioListItem = Pick<Usuario, "id" | "nome" | "email" | "role" | "ativo" | "criadoEm">;

export type CompraRow = {
  id: string;
  nome: string;
  fornecedorId: string;
  fornecedorNome: string;
  dataCompra: string;
  prazoEntrega: string | null;
  status: StatusCompra;
  formaPagamento: FormaPagamento;
  vencimentoBoleto: string | null;
  recorrente: boolean;
  frequenciaRecorrencia: FrequenciaRecorrencia;
  avisoDiasAntes: number;
  notificarEmail: boolean;
  notificarWhatsapp: boolean;
  whatsappDestino: string | null;
  proximoVencimentoBoleto: string | null;
  valor: number;
  frete: number;
  desconto: number;
  recebidoPor: string | null;
  recebidoEm: string | null;
  recebimentoOk: boolean | null;
  notaFiscal: string | null;
  numeroRnc: string | null;
  pedidoOrigem: { id: string; codigo: string } | null;
  itens: {
    id: string;
    produto: string;
    fabricante: string | null;
    quantidade: number;
    valorUnitario: number;
    valorTotal: number;
  }[];
  observacoes: string | null;
};

export type OrcamentoRow = {
  id: string;
  nome: string;
  tipo: TipoOrcamento;
  compraGeradaId: string | null;
  manutencaoGeradaId: string | null;
  clienteId: string | null;
  clienteNome: string | null;
  dataOrcamento: string;
  valor: number;
  frete: number;
  itens: {
    id: string;
    produto: string;
    fabricante: string | null;
    quantidade: number;
    valorUnitario: number;
    valorTotal: number;
  }[];
  formaPagamento: FormaPagamento;
  temGarantia: boolean;
  prazoGarantiaDias: number | null;
  prazoIniciarDias: number | null;
  prazoEntregarDias: number | null;
  oQueEstaIncluso: string | null;
  status: StatusOrcamento;
  aprovadoPorId: string | null;
  aprovadoPorNome: string | null;
  dataAprovacao: string | null;
  observacoes: string | null;
};

export type ManutencaoRow = {
  id: string;
  titulo: string;
  equipamento: string;
  local: string | null;
  responsavel: string | null;
  status: StatusManutencao;
  prioridade: PrioridadeManutencao;
  dataAbertura: string;
  previsaoConclusao: string | null;
  dataConclusao: string | null;
  descricao: string | null;
  observacoes: string | null;
  criadoPorId: string;
  criadoPorNome: string | null;
};

export type PedidoRow = {
  id: string;
  numero: number;
  codigo: string;
  solicitanteNome: string;
  setor: string | null;
  dataPedido: string;
  prazoEntrega: string | null;
  motivo: string;
  status: StatusPedido;
  itensResumo: string;
  quantidadeItens: number;
  valorLiquido: number | null;
  fornecedorNome: string | null;
  responsavelNome: string | null;
  linkNome: string | null;
  criadoEm: string;
};

export type PedidoItemView = {
  id: string;
  ordem: number;
  quantidade: number;
  unidade: string;
  descricao: string;
  valorUnitario: number | null;
};

export type PedidoEventoView = {
  id: string;
  statusDe: StatusPedido | null;
  statusPara: StatusPedido | null;
  descricao: string;
  comentario: string | null;
  publico: boolean;
  autorNome: string | null;
  criadoEm: string;
};

export type PedidoCotacaoView = {
  id: string;
  fornecedorId: string;
  fornecedorNome: string;
  formaPagamento: FormaPagamento | null;
  prazoEntregaDias: number | null;
  frete: number;
  descontoValor: number;
  observacoes: string | null;
  selecionada: boolean;
  itens: { pedidoItemId: string; valorUnitario: number }[];
  total: number;
  criadoEm: string;
};

export type PedidoDetalhe = {
  id: string;
  numero: number;
  codigo: string;
  tokenAcompanhamento: string;
  linkNome: string | null;
  solicitanteNome: string;
  solicitanteEmail: string | null;
  solicitanteTelefone: string | null;
  setor: string | null;
  dataPedido: string;
  prazoEntrega: string | null;
  motivo: string;
  fornecedorSugerido: string | null;
  observacoesSolicitante: string | null;
  status: StatusPedido;
  responsavelId: string | null;
  responsavelNome: string | null;
  fornecedorId: string | null;
  fornecedorNome: string | null;
  formaPagamento: FormaPagamento | null;
  faturadoPara: string | null;
  vencimentoBoleto: string | null;
  frete: number;
  descontoPercentual: number;
  descontoValor: number;
  observacoesInternas: string | null;
  decididoPorNome: string | null;
  decididoEm: string | null;
  motivoDecisao: string | null;
  compraGerada: {
    id: string;
    nome: string;
    status: StatusCompra;
    valor: number;
    recebidoPor: string | null;
    recebidoEm: string | null;
    recebimentoOk: boolean | null;
    notaFiscal: string | null;
    numeroRnc: string | null;
  } | null;
  itens: PedidoItemView[];
  eventos: PedidoEventoView[];
  cotacoes: PedidoCotacaoView[];
  criadoEm: string;
};

// Visao do solicitante (link publico): sem precos, fornecedor escolhido ou notas internas.
export type PedidoPublicoView = {
  codigo: string;
  solicitanteNome: string;
  solicitanteEmail: string | null;
  solicitanteTelefone: string | null;
  setor: string | null;
  dataPedido: string;
  prazoEntrega: string | null;
  motivo: string;
  fornecedorSugerido: string | null;
  observacoesSolicitante: string | null;
  status: StatusPedido;
  motivoDecisao: string | null;
  itens: Pick<PedidoItemView, "id" | "quantidade" | "unidade" | "descricao">[];
  eventos: Pick<PedidoEventoView, "id" | "statusPara" | "descricao" | "comentario" | "criadoEm">[];
  criadoEm: string;
};

export type LinkSolicitacaoRow = {
  id: string;
  token: string;
  nome: string;
  setor: string | null;
  ativo: boolean;
  expiraEm: string | null;
  criadoPorNome: string | null;
  totalPedidos: number;
  criadoEm: string;
};

export type FornecedorWithCount = Fornecedor & {
  _count: {
    compras: number;
  };
};

export type ClienteWithOrcamentos = Cliente & {
  orcamentos: OrcamentoRow[];
};
