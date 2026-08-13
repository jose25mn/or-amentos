"use client";

import { AlertTriangle, ExternalLink, RefreshCw, Search, ShieldCheck } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  cnpjValido,
  formatarCnpj,
  type EmpresaReclameAqui,
  type ResultadoReclameAqui,
} from "@/lib/reclameaqui";
import { cn } from "@/lib/utils";

const CORES_REPUTACAO: Record<string, string> = {
  RA1000: "bg-lime-100 text-lime-800 dark:bg-lime-950/40 dark:text-lime-300",
  GREAT: "bg-green-100 text-green-800 dark:bg-green-950/40 dark:text-green-300",
  GOOD: "bg-blue-100 text-blue-800 dark:bg-blue-950/40 dark:text-blue-300",
  REGULAR: "bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300",
  BAD: "bg-red-100 text-red-800 dark:bg-red-950/40 dark:text-red-300",
  NOT_RECOMMENDED: "bg-red-200 text-red-900 dark:bg-red-950/60 dark:text-red-200",
  SUSPENDED: "bg-red-200 text-red-900 dark:bg-red-950/60 dark:text-red-200",
  UNDER_REVIEW: "bg-orange-100 text-orange-800 dark:bg-orange-950/40 dark:text-orange-300",
  NO_INDEX: "bg-slate-100 text-slate-700 dark:bg-slate-800/60 dark:text-slate-300",
};

function Indicador({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <div className="rounded-[12px] border border-white/30 bg-white/25 px-3 py-2 dark:border-white/10 dark:bg-white/5">
      <p className="text-xs text-[var(--muted-foreground)]">{rotulo}</p>
      <p className="text-sm font-semibold">{valor}</p>
    </div>
  );
}

function percentual(valor: number | null) {
  return valor === null ? "-" : `${valor.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;
}

function inteiro(valor: number | null) {
  return valor === null ? "-" : valor.toLocaleString("pt-BR");
}

function indicadoresDisponiveis(empresa: EmpresaReclameAqui) {
  return [
    { rotulo: "Reclamações (6 meses)", bruto: empresa.totalReclamacoes, formatar: inteiro },
    { rotulo: "Resolvidas", bruto: empresa.percentualSolucao, formatar: percentual },
    { rotulo: "Respondidas", bruto: empresa.percentualRespostas, formatar: percentual },
    { rotulo: "Voltaria a negociar", bruto: empresa.percentualVoltariaNegocio, formatar: percentual },
  ]
    .filter((i) => i.bruto !== null)
    .map((i) => ({ rotulo: i.rotulo, valor: i.formatar(i.bruto) }));
}

export function ReclameAquiCard({
  cnpj,
  autoConsultar = false,
}: {
  cnpj: string;
  autoConsultar?: boolean;
}) {
  const [resultado, setResultado] = useState<ResultadoReclameAqui | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const cnpjConsultado = useRef<string | null>(null);

  const valido = cnpjValido(cnpj);

  const consultar = useCallback(async () => {
    if (!cnpjValido(cnpj)) return;

    cnpjConsultado.current = cnpj;
    setCarregando(true);
    setErro(null);

    try {
      const resposta = await fetch(`/api/reclame-aqui?cnpj=${encodeURIComponent(cnpj)}`);
      if (!resposta.ok) {
        const corpo = (await resposta.json().catch(() => null)) as { error?: string } | null;
        setErro(corpo?.error ?? "Não foi possível consultar o Reclame Aqui.");
        setResultado(null);
        return;
      }
      setResultado((await resposta.json()) as ResultadoReclameAqui);
    } catch {
      setErro("Não foi possível consultar o Reclame Aqui.");
      setResultado(null);
    } finally {
      setCarregando(false);
    }
  }, [cnpj]);

  useEffect(() => {
    if (autoConsultar && valido && cnpjConsultado.current !== cnpj) void consultar();
  }, [autoConsultar, valido, cnpj, consultar]);

  // Um CNPJ novo invalida o resultado anterior.
  useEffect(() => {
    if (cnpjConsultado.current !== null && cnpjConsultado.current !== cnpj) {
      setResultado(null);
      setErro(null);
    }
  }, [cnpj]);

  return (
    <div className="rounded-[16px] border border-white/30 bg-white/20 p-4 dark:border-white/10 dark:bg-white/5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-semibold">Reputação no Reclame Aqui</h3>
          <p className="text-xs text-[var(--muted-foreground)]">
            {valido
              ? `Consulta pelo CNPJ ${formatarCnpj(cnpj)}`
              : "Informe um CNPJ com 14 dígitos para consultar."}
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void consultar()}
          disabled={!valido || carregando}
        >
          {carregando ? (
            <>
              <RefreshCw className="mr-1.5 h-3.5 w-3.5 animate-spin" /> Consultando...
            </>
          ) : (
            <>
              <Search className="mr-1.5 h-3.5 w-3.5" /> {resultado ? "Atualizar" : "Consultar"}
            </>
          )}
        </Button>
      </div>

      {erro && (
        <p className="mt-3 flex items-center gap-2 text-sm text-red-500">
          <AlertTriangle className="h-4 w-4 shrink-0" /> {erro}
        </p>
      )}

      {resultado?.encontrado && (
        <div className="mt-4">
          <div className="flex flex-wrap items-center gap-3">
            {resultado.empresa.logo && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={resultado.empresa.logo}
                alt=""
                className="h-10 w-10 rounded-[10px] bg-white object-contain p-1"
              />
            )}
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-semibold">{resultado.empresa.nome}</p>
                {resultado.empresa.verificada && (
                  <span className="inline-flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400">
                    <ShieldCheck className="h-3.5 w-3.5" /> RA Verificada
                  </span>
                )}
              </div>
              <p className="truncate text-xs text-[var(--muted-foreground)]">
                {[
                  resultado.empresa.segmento,
                  resultado.empresa.cidade && resultado.empresa.uf
                    ? `${resultado.empresa.cidade}/${resultado.empresa.uf}`
                    : null,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </div>
            <span
              className={cn(
                "rounded-full px-3 py-1 text-xs font-semibold",
                CORES_REPUTACAO[resultado.empresa.reputacaoStatus] ?? CORES_REPUTACAO.NO_INDEX,
              )}
            >
              {resultado.empresa.reputacaoLabel}
              {resultado.empresa.notaFinal !== null && ` · ${resultado.empresa.notaFinal}/10`}
            </span>
          </div>

          {!resultado.confirmado && (
            <p className="mt-3 flex items-center gap-2 text-xs text-amber-600 dark:text-amber-400">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              O CNPJ não confere com o cadastro do Reclame Aqui — confirme se é a mesma empresa.
            </p>
          )}

          {/* Só entram os indicadores que o Reclame Aqui devolveu nesta consulta. */}
          <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {indicadoresDisponiveis(resultado.empresa).map((indicador) => (
              <Indicador key={indicador.rotulo} rotulo={indicador.rotulo} valor={indicador.valor} />
            ))}
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-[var(--muted-foreground)]">
              {resultado.empresa.notaConsumidor !== null &&
                `Nota do consumidor: ${resultado.empresa.notaConsumidor}/10 · `}
              {resultado.empresa.reclamacoes30Dias !== null &&
                `${inteiro(resultado.empresa.reclamacoes30Dias)} nos últimos 30 dias`}
            </p>
            <a
              href={resultado.empresa.urlReclameAqui}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--primary)] hover:underline"
            >
              Ver no Reclame Aqui <ExternalLink className="h-3 w-3" />
            </a>
          </div>

          {resultado.candidatos.length > 0 && (
            <details className="mt-3">
              <summary className="cursor-pointer text-xs text-[var(--muted-foreground)]">
                Outras páginas encontradas ({resultado.candidatos.length})
              </summary>
              <ul className="mt-2 grid gap-1.5">
                {resultado.candidatos.map((candidato) => (
                  <li key={candidato.shortname}>
                    <a
                      href={candidato.urlReclameAqui}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-sm hover:underline"
                    >
                      {candidato.nome}
                      <span className="text-xs text-[var(--muted-foreground)]">
                        ({candidato.reputacaoLabel}
                        {candidato.notaFinal !== null && ` · ${candidato.notaFinal}/10`})
                      </span>
                      <ExternalLink className="h-3 w-3 shrink-0" />
                    </a>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>
      )}

      {resultado && !resultado.encontrado && (
        <div className="mt-3">
          <p className="text-sm text-[var(--muted-foreground)]">{resultado.motivo}</p>
          {resultado.candidatos.length > 0 && (
            <>
              <p className="mt-3 text-xs font-medium text-[var(--muted-foreground)]">
                Empresas parecidas (o CNPJ não foi confirmado):
              </p>
              <ul className="mt-2 grid gap-1.5">
                {resultado.candidatos.map((candidato) => (
                  <li key={candidato.shortname}>
                    <a
                      href={candidato.urlReclameAqui}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-sm hover:underline"
                    >
                      {candidato.nome}
                      <span className="text-xs text-[var(--muted-foreground)]">
                        ({candidato.reputacaoLabel}
                        {candidato.notaFinal !== null && ` · ${candidato.notaFinal}/10`})
                      </span>
                      <ExternalLink className="h-3 w-3 shrink-0" />
                    </a>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </div>
  );
}
