/**
 * Tipos e helpers puros da integracao com o Reclame Aqui.
 * Sem dependencia de Node, entao pode ser importado por componentes client.
 * A consulta em si fica em lib/reclameaqui-consulta.ts (somente servidor).
 */

export type EmpresaReclameAqui = {
  id: string;
  nome: string;
  shortname: string;
  urlReclameAqui: string;
  logo: string | null;
  cnpj: string | null;
  segmento: string | null;
  cidade: string | null;
  uf: string | null;
  verificada: boolean;
  reputacaoStatus: string;
  reputacaoLabel: string;
  notaFinal: number | null;
  totalReclamacoes: number | null;
  percentualSolucao: number | null;
  percentualRespostas: number | null;
  percentualVoltariaNegocio: number | null;
  notaConsumidor: number | null;
  reclamacoes30Dias: number | null;
};

export type CandidatoReclameAqui = {
  nome: string;
  shortname: string;
  urlReclameAqui: string;
  reputacaoLabel: string;
  notaFinal: number | null;
};

export type ResultadoReclameAqui =
  | {
      encontrado: true;
      /** true quando o CNPJ bate com o cadastro do Reclame Aqui. */
      confirmado: boolean;
      empresa: EmpresaReclameAqui;
      candidatos: CandidatoReclameAqui[];
      consultadoEm: string;
    }
  | {
      encontrado: false;
      motivo: string;
      candidatos: CandidatoReclameAqui[];
      consultadoEm: string;
    };

export function normalizarCnpj(valor: string | null | undefined) {
  return (valor ?? "").replace(/\D/g, "");
}

export function cnpjValido(valor: string | null | undefined) {
  return normalizarCnpj(valor).length === 14;
}

export function formatarCnpj(valor: string) {
  const d = normalizarCnpj(valor);
  if (d.length !== 14) return valor;
  return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8, 12)}-${d.slice(12)}`;
}
