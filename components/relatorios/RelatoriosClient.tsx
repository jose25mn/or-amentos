"use client";

import { endOfDay, startOfMonth, startOfYear, subDays } from "date-fns";
import { useMemo, useState } from "react";

import { ExportButton } from "@/components/shared/ExportButton";
import { Segmented } from "@/components/shared/Segmented";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { compraStatusLabels, formaPagamentoLabels, numeroDoc, orcamentoStatusLabels, STATUS_APROVADOS } from "@/lib/labels";
import { formatCurrency, formatDate, formatDateInput } from "@/lib/utils";
import type { CompraRow, OrcamentoRow } from "@/types";

type Periodo = "mes" | "30" | "90" | "ano" | "custom";

export function RelatoriosClient({ compras, orcamentos }: { compras: CompraRow[]; orcamentos: OrcamentoRow[] }) {
  const [periodo, setPeriodo] = useState<Periodo>("mes");
  const [custom, setCustom] = useState({ inicio: formatDateInput(startOfMonth(new Date())), fim: formatDateInput(new Date()) });

  const { inicio, fim } = useMemo(() => {
    const agora = new Date();
    if (periodo === "mes") return { inicio: startOfMonth(agora), fim: endOfDay(agora) };
    if (periodo === "30") return { inicio: subDays(agora, 30), fim: endOfDay(agora) };
    if (periodo === "90") return { inicio: subDays(agora, 90), fim: endOfDay(agora) };
    if (periodo === "ano") return { inicio: startOfYear(agora), fim: endOfDay(agora) };
    return { inicio: new Date(`${custom.inicio}T00:00:00`), fim: endOfDay(new Date(`${custom.fim}T00:00:00`)) };
  }, [custom, periodo]);

  const dentro = (iso: string) => {
    const date = new Date(iso);
    return date >= inicio && date <= fim;
  };

  const comprasP = compras.filter((item) => item.status !== "CANCELADO" && dentro(item.dataCompra));
  const orcP = orcamentos.filter((item) => dentro(item.dataOrcamento));
  const aprovadosP = orcP.filter((item) => STATUS_APROVADOS.includes(item.status));
  const decididosP = orcP.filter((item) => STATUS_APROVADOS.includes(item.status) || item.status === "REPROVADO");

  const ranking = <T,>(itens: T[], chave: (item: T) => string, valor: (item: T) => number) => {
    const mapa = new Map<string, { nome: string; qtd: number; total: number }>();
    itens.forEach((item) => {
      const nome = chave(item);
      const atual = mapa.get(nome) ?? { nome, qtd: 0, total: 0 };
      atual.qtd += 1;
      atual.total += valor(item);
      mapa.set(nome, atual);
    });
    return [...mapa.values()].sort((a, b) => b.total - a.total);
  };

  const porFornecedor = ranking(comprasP, (c) => c.fornecedorNome, (c) => c.valor);
  const porCliente = ranking(aprovadosP, (o) => o.clienteNome, (o) => o.valor);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <Segmented
          label="Período"
          value={periodo}
          onChange={setPeriodo}
          options={[
            { value: "mes", label: "Este mês" },
            { value: "30", label: "30 dias" },
            { value: "90", label: "90 dias" },
            { value: "ano", label: "Este ano" },
            { value: "custom", label: "Escolher datas" },
          ]}
        />
        {periodo === "custom" ? (
          <div className="flex gap-2">
            <div>
              <Label htmlFor="rel-ini">De</Label>
              <Input id="rel-ini" type="date" value={custom.inicio} onChange={(e) => setCustom((s) => ({ ...s, inicio: e.target.value }))} />
            </div>
            <div>
              <Label htmlFor="rel-fim">Até</Label>
              <Input id="rel-fim" type="date" value={custom.fim} onChange={(e) => setCustom((s) => ({ ...s, fim: e.target.value }))} />
            </div>
          </div>
        ) : null}
      </div>

      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-[10px] border bg-[var(--border)] lg:grid-cols-4">
        <Resumo rotulo="Orçamentos emitidos" valor={String(orcP.length)} detalhe={formatCurrency(orcP.reduce((a, o) => a + o.valor, 0))} />
        <Resumo rotulo="Aprovados" valor={formatCurrency(aprovadosP.reduce((a, o) => a + o.valor, 0))} detalhe={`${aprovadosP.length} orçamentos`} />
        <Resumo rotulo="Taxa de aprovação" valor={decididosP.length ? `${Math.round((aprovadosP.length / decididosP.length) * 100)}%` : "—"} detalhe={`${decididosP.length} respondidos`} />
        <Resumo rotulo="Compras" valor={formatCurrency(comprasP.reduce((a, c) => a + c.valor, 0))} detalhe={`${comprasP.length} registros`} />
      </dl>

      <div className="grid gap-6 lg:grid-cols-2">
        <Ranking
          titulo="Clientes que mais aprovaram"
          vazio="Nenhum orçamento aprovado no período."
          linhas={porCliente}
          exportar={{
            arquivo: "orcamentos-periodo.csv",
            linhas: orcP.map((o) => ({
              Numero: numeroDoc(o.numero),
              Cliente: o.clienteNome,
              Titulo: o.titulo,
              Data: formatDate(o.dataOrcamento),
              Situacao: orcamentoStatusLabels[o.status],
              Valor: o.valor.toFixed(2).replace(".", ","),
            })),
            rotulo: "Orçamentos do período",
          }}
        />
        <Ranking
          titulo="Fornecedores com mais compras"
          vazio="Nenhuma compra no período."
          linhas={porFornecedor}
          exportar={{
            arquivo: "compras-periodo.csv",
            linhas: comprasP.map((c) => ({
              Fornecedor: c.fornecedorNome,
              Descricao: c.descricao ?? "",
              Data: formatDate(c.dataCompra),
              Entrega: compraStatusLabels[c.status],
              Pagamento: formaPagamentoLabels[c.formaPagamento],
              Pago: c.pagoEm ? "Sim" : "Nao",
              Valor: c.valor.toFixed(2).replace(".", ","),
            })),
            rotulo: "Compras do período",
          }}
        />
      </div>
    </div>
  );
}

function Resumo({ rotulo, valor, detalhe }: { rotulo: string; valor: string; detalhe: string }) {
  return (
    <div className="bg-[var(--card)] px-5 py-4">
      <dt className="text-sm text-[var(--muted-foreground)]">{rotulo}</dt>
      <dd className="mt-1 font-display text-2xl font-bold tabular">{valor}</dd>
      <dd className="mt-0.5 text-xs text-[var(--muted-foreground)]">{detalhe}</dd>
    </div>
  );
}

function Ranking({
  titulo,
  vazio,
  linhas,
  exportar,
}: {
  titulo: string;
  vazio: string;
  linhas: { nome: string; qtd: number; total: number }[];
  exportar: { arquivo: string; linhas: Record<string, unknown>[]; rotulo: string };
}) {
  const maior = linhas[0]?.total ?? 0;
  return (
    <section className="rounded-[10px] border bg-[var(--card)]">
      <div className="flex items-center justify-between gap-3 px-5 pb-2 pt-4">
        <h2 className="text-base font-semibold">{titulo}</h2>
        <ExportButton label="CSV" filename={exportar.arquivo} rows={exportar.linhas} />
      </div>
      {linhas.length ? (
        <ol className="space-y-3 px-5 pb-5 pt-2">
          {linhas.slice(0, 8).map((linha) => (
            <li key={linha.nome} className="text-sm">
              <div className="flex items-baseline justify-between gap-3">
                <span className="truncate font-medium">{linha.nome}</span>
                <span className="shrink-0 font-semibold tabular">{formatCurrency(linha.total)}</span>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[var(--muted)]">
                <div className="h-full rounded-full bg-[var(--primary)]" style={{ width: `${maior ? (linha.total / maior) * 100 : 0}%` }} />
              </div>
              <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">{linha.qtd} {linha.qtd === 1 ? "registro" : "registros"}</p>
            </li>
          ))}
        </ol>
      ) : (
        <p className="px-5 pb-5 pt-1 text-sm text-[var(--muted-foreground)]">{vazio}</p>
      )}
    </section>
  );
}
