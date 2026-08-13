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
  recebidoPor: string | null;
  recebidoEm: string | null;
  recebimentoOk: boolean | null;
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
  nome: string;
  produto: string;
  dataPedido: string;
  motivo: string;
  status: StatusPedido;
  observacoes: string | null;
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
