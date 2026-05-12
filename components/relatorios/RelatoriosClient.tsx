"use client";

import { useMemo, useState } from "react";

import { ExportButton } from "@/components/shared/ExportButton";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { formaPagamentoLabels } from "@/lib/data";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { CompraRow, OrcamentoRow } from "@/types";

export function RelatoriosClient({
  compras,
  orcamentos,
  fornecedores,
  clientes,
}: {
  compras: CompraRow[];
  orcamentos: OrcamentoRow[];
  fornecedores: { id: string; nome: string }[];
  clientes: { id: string; nome: string }[];
}) {
  const [periodo, setPeriodo] = useState({ inicio: "", fim: "" });
  const [compraFiltro, setCompraFiltro] = useState({ fornecedorId: "", status: "", formaPagamento: "" });
  const [orcamentoFiltro, setOrcamentoFiltro] = useState({ clienteId: "", status: "" });

  const comprasFiltradas = useMemo(
    () =>
      compras.filter((item) => {
        if (periodo.inicio && new Date(item.dataCompra) < new Date(periodo.inicio)) return false;
        if (periodo.fim && new Date(item.dataCompra) > new Date(periodo.fim)) return false;
        if (compraFiltro.fornecedorId && item.fornecedorId !== compraFiltro.fornecedorId) return false;
        if (compraFiltro.status && item.status !== compraFiltro.status) return false;
        if (compraFiltro.formaPagamento && item.formaPagamento !== compraFiltro.formaPagamento) return false;
        return true;
      }),
    [compraFiltro, compras, periodo],
  );

  const orcamentosFiltrados = useMemo(
    () =>
      orcamentos.filter((item) => {
        if (periodo.inicio && new Date(item.dataOrcamento) < new Date(periodo.inicio)) return false;
        if (periodo.fim && new Date(item.dataOrcamento) > new Date(periodo.fim)) return false;
        if (orcamentoFiltro.clienteId && item.clienteId !== orcamentoFiltro.clienteId) return false;
        if (orcamentoFiltro.status && item.status !== orcamentoFiltro.status) return false;
        return true;
      }),
    [orcamentoFiltro, orcamentos, periodo],
  );

  const rankingFornecedores = useMemo(() => {
    const grouped = new Map<string, { fornecedor: string; volume: number; total: number }>();
    comprasFiltradas.forEach((item) => {
      const current = grouped.get(item.fornecedorId) ?? { fornecedor: item.fornecedorNome, volume: 0, total: 0 };
      current.volume += 1;
      current.total += item.valor;
      grouped.set(item.fornecedorId, current);
    });
    return [...grouped.values()].sort((a, b) => b.total - a.total);
  }, [comprasFiltradas]);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Filtros de período</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <div>
            <Label>Data inicial</Label>
            <Input type="date" value={periodo.inicio} onChange={(event) => setPeriodo((state) => ({ ...state, inicio: event.target.value }))} />
          </div>
          <div>
            <Label>Data final</Label>
            <Input type="date" value={periodo.fim} onChange={(event) => setPeriodo((state) => ({ ...state, fim: event.target.value }))} />
          </div>
        </CardContent>
      </Card>

      <section className="grid gap-6 xl:grid-cols-3">
        <ReportCard title="Relatório de compras">
          <Select value={compraFiltro.fornecedorId} onChange={(event) => setCompraFiltro((state) => ({ ...state, fornecedorId: event.target.value }))}>
            <option value="">Todos os fornecedores</option>
            {fornecedores.map((item) => (
              <option key={item.id} value={item.id}>
                {item.nome}
              </option>
            ))}
          </Select>
          <Select value={compraFiltro.status} onChange={(event) => setCompraFiltro((state) => ({ ...state, status: event.target.value }))}>
            <option value="">Todos os status</option>
            {Array.from(new Set(compras.map((item) => item.status))).map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </Select>
          <Select value={compraFiltro.formaPagamento} onChange={(event) => setCompraFiltro((state) => ({ ...state, formaPagamento: event.target.value }))}>
            <option value="">Todas as formas</option>
            {Array.from(new Set(compras.map((item) => item.formaPagamento))).map((forma) => (
              <option key={forma} value={forma}>
                {formaPagamentoLabels[forma]}
              </option>
            ))}
          </Select>
          <ExportButton filename="relatorio-compras.csv" rows={comprasFiltradas.map((item) => ({
            Fornecedor: item.fornecedorNome,
            Data: formatDate(item.dataCompra),
            Status: item.status,
            Valor: formatCurrency(item.valor),
            Pagamento: formaPagamentoLabels[item.formaPagamento],
          }))} />
        </ReportCard>

        <ReportCard title="Relatório de orçamentos">
          <Select value={orcamentoFiltro.clienteId} onChange={(event) => setOrcamentoFiltro((state) => ({ ...state, clienteId: event.target.value }))}>
            <option value="">Todos os clientes</option>
            {clientes.map((item) => (
              <option key={item.id} value={item.id}>
                {item.nome}
              </option>
            ))}
          </Select>
          <Select value={orcamentoFiltro.status} onChange={(event) => setOrcamentoFiltro((state) => ({ ...state, status: event.target.value }))}>
            <option value="">Todos os status</option>
            {Array.from(new Set(orcamentos.map((item) => item.status))).map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </Select>
          <ExportButton filename="relatorio-orcamentos.csv" rows={orcamentosFiltrados.map((item) => ({
            Cliente: item.clienteNome,
            Data: formatDate(item.dataOrcamento),
            Status: item.status,
            Valor: formatCurrency(item.valor),
          }))} />
        </ReportCard>

        <ReportCard title="Ranking de fornecedores">
          <div className="space-y-2 text-sm">
            {rankingFornecedores.slice(0, 5).map((item) => (
              <div key={item.fornecedor} className="flex items-center justify-between rounded-lg border px-3 py-2">
                <span>{item.fornecedor}</span>
                <span>{formatCurrency(item.total)}</span>
              </div>
            ))}
          </div>
          <ExportButton filename="ranking-fornecedores.csv" rows={rankingFornecedores.map((item) => ({
            Fornecedor: item.fornecedor,
            Volume: item.volume,
            Total: formatCurrency(item.total),
          }))} />
        </ReportCard>
      </section>
    </div>
  );
}

function ReportCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">{children}</CardContent>
    </Card>
  );
}
