import type {
  Cliente,
  Fornecedor,
  FormaPagamento,
  Role,
  StatusCompra,
  StatusOrcamento,
  Usuario,
} from "@prisma/client";

export type UsuarioListItem = Pick<Usuario, "id" | "nome" | "email" | "role" | "ativo" | "criadoEm">;

export type CompraRow = {
  id: string;
  numero: number;
  descricao: string | null;
  fornecedorId: string;
  fornecedorNome: string;
  dataCompra: string;
  prazoEntrega: string | null;
  status: StatusCompra;
  formaPagamento: FormaPagamento;
  vencimentoBoleto: string | null;
  pagoEm: string | null;
  valor: number;
  observacoes: string | null;
};

export type OrcamentoRow = {
  id: string;
  numero: number;
  titulo: string;
  clienteId: string;
  clienteNome: string;
  dataOrcamento: string;
  validoAte: string | null;
  valor: number;
  formaPagamento: FormaPagamento;
  temGarantia: boolean;
  prazoGarantiaDias: number | null;
  status: StatusOrcamento;
  aprovadoPorNome: string | null;
  dataAprovacao: string | null;
  visualizadoEm: string | null;
  respostaNome: string | null;
  respostaEm: string | null;
};

export type FornecedorWithCount = Fornecedor & {
  _count: {
    compras: number;
  };
};

export type ClienteWithOrcamentos = Cliente & {
  orcamentos: OrcamentoRow[];
};

export type RoleName = Role;

/** Dados que o documento do orçamento precisa (painel e página pública). */
export type OrcamentoDocumento = {
  numero: number;
  titulo: string;
  status: StatusOrcamento;
  dataOrcamento: string;
  validoAte: string | null;
  subtotal: number;
  desconto: number;
  valor: number;
  formaPagamento: FormaPagamento;
  temGarantia: boolean;
  prazoGarantiaDias: number | null;
  prazoIniciarDias: number | null;
  prazoEntregarDias: number | null;
  oQueEstaIncluso: string | null;
  condicoes: string | null;
  respostaNome: string | null;
  respostaCliente: string | null;
  respostaEm: string | null;
  itens: { id: string; descricao: string; unidade: string | null; quantidade: number; valorUnitario: number }[];
  cliente: { nome: string; cnpj: string | null; telefone: string | null; email: string | null; endereco: string | null };
  empresa: {
    nome: string;
    cnpj: string | null;
    telefone: string | null;
    email: string | null;
    endereco: string | null;
    cidade: string | null;
    logoUrl: string | null;
  };
};
