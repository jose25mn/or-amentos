"use client";

import { StatusPedido } from "@prisma/client";
import { Clipboard, ExternalLink, Link2 } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { PedidoStatusBadge } from "@/components/pedidos/PedidoStatusBadge";
import { DataTable } from "@/components/shared/DataTable";
import { ExportButton } from "@/components/shared/ExportButton";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { copiarTexto } from "@/lib/clipboard";
import { pedidoStatusLabels } from "@/lib/pedidos/regras";
import { cn, formatCurrency, formatDate } from "@/lib/utils";
import type { PedidoRow } from "@/types";

const EM_ANDAMENTO: StatusPedido[] = [StatusPedido.EM_ANALISE, StatusPedido.EM_COTACAO, StatusPedido.AJUSTE_SOLICITADO];

export function PedidoTable({ pedidos, podeGerenciarLinks }: { pedidos: PedidoRow[]; podeGerenciarLinks: boolean }) {
  const [filters, setFilters] = useState({ search: "", status: "" });

  const filtered = useMemo(() => {
    const busca = filters.search.toLowerCase();
    return pedidos.filter((pedido) => {
      if (filters.status === "ABERTOS" && !(pedido.status === StatusPedido.SOLICITADO || EM_ANDAMENTO.includes(pedido.status))) return false;
      if (filters.status && filters.status !== "ABERTOS" && pedido.status !== filters.status) return false;
      if (!busca) return true;
      return [pedido.codigo, pedido.solicitanteNome, pedido.setor, pedido.itensResumo, pedido.motivo, pedido.fornecedorNome]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(busca);
    });
  }, [filters, pedidos]);

  const contagem = (status: StatusPedido[]) => pedidos.filter((pedido) => status.includes(pedido.status)).length;

  const exportRows = filtered.map((pedido) => ({
    Numero: pedido.codigo,
    Solicitante: pedido.solicitanteNome,
    Setor: pedido.setor ?? "",
    Itens: pedido.itensResumo,
    "Data do pedido": formatDate(pedido.dataPedido),
    Prazo: formatDate(pedido.prazoEntrega),
    Status: pedidoStatusLabels[pedido.status],
    Fornecedor: pedido.fornecedorNome ?? "",
    Responsavel: pedido.responsavelNome ?? "",
    "Valor liquido": pedido.valorLiquido === null ? "" : formatCurrency(pedido.valorLiquido),
    Motivo: pedido.motivo,
  }));

  async function copyLink() {
    const url = `${window.location.origin}/solicitar-pedido`;
    if (await copiarTexto(url)) toast.success("Link do formulário copiado.");
    else toast.info(`Copie o link: ${url}`, { duration: 15000 });
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        <Resumo label="Novos" value={contagem([StatusPedido.SOLICITADO])} helper="aguardando análise" tone="warning" onClick={() => setFilters((state) => ({ ...state, status: StatusPedido.SOLICITADO }))} />
        <Resumo label="Em andamento" value={contagem(EM_ANDAMENTO)} helper="análise, cotação ou ajuste" onClick={() => setFilters((state) => ({ ...state, status: "ABERTOS" }))} />
        <Resumo label="Aprovados" value={contagem([StatusPedido.APROVADO])} helper="compra gerada, aguardando entrega" onClick={() => setFilters((state) => ({ ...state, status: StatusPedido.APROVADO }))} />
        <Resumo label="Atendidos" value={contagem([StatusPedido.ATENDIDO])} helper="material recebido" onClick={() => setFilters((state) => ({ ...state, status: StatusPedido.ATENDIDO }))} />
      </div>

      <Card className="hover:translate-y-0">
        <CardContent className="p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-1 flex-col gap-2 md:flex-row">
              <Input
                placeholder="Buscar por número, solicitante, item ou fornecedor"
                value={filters.search}
                onChange={(event) => setFilters((state) => ({ ...state, search: event.target.value }))}
              />
              <Select className="md:max-w-56" value={filters.status} onChange={(event) => setFilters((state) => ({ ...state, status: event.target.value }))}>
                <option value="">Todos os status</option>
                <option value="ABERTOS">Abertos (não finalizados)</option>
                {Object.values(StatusPedido).map((status) => (
                  <option key={status} value={status}>
                    {pedidoStatusLabels[status]}
                  </option>
                ))}
              </Select>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" onClick={copyLink}>
                <Clipboard className="mr-2 h-4 w-4" />
                Copiar link do formulário
              </Button>
              {podeGerenciarLinks ? (
                <Link href="/pedidos/links">
                  <Button type="button" variant="outline">
                    <Link2 className="mr-2 h-4 w-4" />
                    Links por setor
                  </Button>
                </Link>
              ) : null}
              <ExportButton filename="pedidos.csv" rows={exportRows} />
            </div>
          </div>
        </CardContent>
      </Card>

      <DataTable
        rows={filtered}
        columns={[
          {
            key: "numero",
            title: "Nº",
            sortable: true,
            render: (row) => (
              <Link href={`/pedidos/${row.id}`} className="font-semibold text-teal-700 hover:underline dark:text-teal-300">
                {row.codigo}
              </Link>
            ),
            sortValue: (row) => row.numero,
          },
          {
            key: "solicitante",
            title: "Solicitante",
            sortable: true,
            render: (row) => (
              <div>
                <p>{row.solicitanteNome}</p>
                {row.setor ? <p className="text-xs text-[var(--muted-foreground)]">{row.setor}</p> : null}
              </div>
            ),
            sortValue: (row) => row.solicitanteNome,
          },
          { key: "itens", title: "Itens", render: (row) => <span className="line-clamp-2 max-w-72">{row.itensResumo}</span> },
          { key: "data", title: "Data", sortable: true, render: (row) => formatDate(row.dataPedido), sortValue: (row) => new Date(row.dataPedido) },
          { key: "prazo", title: "Prazo", sortable: true, render: (row) => formatDate(row.prazoEntrega), sortValue: (row) => (row.prazoEntrega ? new Date(row.prazoEntrega) : null) },
          { key: "status", title: "Status", sortable: true, render: (row) => <PedidoStatusBadge status={row.status} />, sortValue: (row) => row.status },
          {
            key: "valor",
            title: "Valor",
            sortable: true,
            render: (row) => (row.valorLiquido === null ? <span className="text-[var(--muted-foreground)]">a orçar</span> : formatCurrency(row.valorLiquido)),
            sortValue: (row) => row.valorLiquido,
          },
          { key: "responsavel", title: "Responsável", sortable: true, render: (row) => row.responsavelNome ?? "-", sortValue: (row) => row.responsavelNome },
          {
            key: "acoes",
            title: "",
            render: (row) => (
              <Link href={`/pedidos/${row.id}`} title="Abrir pedido">
                <Button variant="outline" size="icon">
                  <ExternalLink className="h-4 w-4" />
                </Button>
              </Link>
            ),
          },
        ]}
        defaultSort={{ key: "numero", direction: "desc" }}
        emptyMessage="Nenhum pedido encontrado."
        mobileCard={(row) => (
          <Link href={`/pedidos/${row.id}`} className="block">
            <Card className="p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold">{row.codigo}</p>
                  <p className="truncate text-sm text-[var(--muted-foreground)]">
                    {row.solicitanteNome}
                    {row.setor ? ` · ${row.setor}` : ""} · {formatDate(row.dataPedido)}
                  </p>
                </div>
                <PedidoStatusBadge status={row.status} />
              </div>
              <p className="mt-3 text-sm">{row.itensResumo}</p>
              {row.valorLiquido !== null ? <p className="mt-1 text-sm font-medium">{formatCurrency(row.valorLiquido)}</p> : null}
            </Card>
          </Link>
        )}
      />
    </div>
  );
}

function Resumo({ label, value, helper, tone, onClick }: { label: string; value: number; helper: string; tone?: "warning"; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="text-left">
      <Card className={cn("p-4", tone === "warning" && value > 0 && "border-amber-300/70 dark:border-amber-400/30")}>
        <p className="text-xs uppercase tracking-[0.14em] text-[var(--muted-foreground)]">{label}</p>
        <p className="mt-1 text-2xl font-semibold">{value}</p>
        <p className="text-xs text-[var(--muted-foreground)]">{helper}</p>
      </Card>
    </button>
  );
}
