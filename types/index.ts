import type {
  Cliente,
  Fornecedor,
  FormaPagamento,
  Role,
  StatusCompra,
  StatusOrcamento,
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
  fornecedorId: string;
  fornecedorNome: string;
  dataCompra: string;
  prazoEntrega: string | null;
  status: StatusCompra;
  formaPagamento: FormaPagamento;
  vencimentoBoleto: string | null;
  valor: number;
  observacoes: string | null;
};

export type OrcamentoRow = {
  id: string;
  clienteId: string;
  clienteNome: string;
  dataOrcamento: string;
  valor: number;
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

export type FornecedorWithCount = Fornecedor & {
  _count: {
    compras: number;
  };
};

export type ClienteWithOrcamentos = Cliente & {
  orcamentos: OrcamentoRow[];
};
