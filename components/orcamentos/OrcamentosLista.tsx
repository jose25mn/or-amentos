"use client";

import type { StatusOrcamento } from "@prisma/client";
import { Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import { OrcamentoStatusBadge } from "@/components/orcamentos/OrcamentoStatusBadge";
import { DataTable } from "@/components/shared/DataTable";
import { EmptyState } from "@/components/shared/EmptyState";
import { ExportButton } from "@/components/shared/ExportButton";
import { SearchInput } from "@/components/shared/SearchInput";
import { Segmented } from "@/components/shared/Segmented";
import { buttonClasses } from "@/components/ui/button";
import { formaPagamentoLabels, numeroDoc, orcamentoStatusLabels, STATUS_APROVADOS } from "@/lib/labels";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { OrcamentoRow } from "@/types";

type Filtro = "todos" | "rascunho" | "enviados" | "aprovados" | "recusados";

const filtros: Record<Filtro, (status: StatusOrcamento) => boolean> = {
  todos: () => true,
  rascunho: (status) => status === "EM_ANALISE",
  enviados: (status) => status === "AGUARDANDO_RETORNO",
  aprovados: (status) => STATUS_APROVADOS.includes(status),
  recusados: (status) => status === "REPROVADO" || status === "CANCELADO",
};

export function OrcamentosLista({ orcamentos, podeEditar }: { orcamentos: OrcamentoRow[]; podeEditar: boolean }) {
  const router = useRouter();
  const [filtro, setFiltro] = useState<Filtro>("todos");
  const [busca, setBusca] = useState("");

  const filtrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return orcamentos.filter((item) => {
      if (!filtros[filtro](item.status)) return false;
      if (!termo) return true;
      return `${numeroDoc(item.numero)} ${item.numero} ${item.titulo} ${item.clienteNome}`.toLowerCase().includes(termo);
    });
  }, [busca, filtro, orcamentos]);

  const total = filtrados.reduce((acc, item) => acc + item.valor, 0);
  const contar = (f: Filtro) => orcamentos.filter((item) => filtros[f](item.status)).length;

  if (!orcamentos.length) {
    return (
      <EmptyState
        title="Nenhum orçamento ainda"
        description="Monte o primeiro com os itens e valores, depois mande o link pro cliente aprovar pelo celular."
        action={
          podeEditar ? (
            <Link href="/orcamentos/novo" className={buttonClasses()}>
              <Plus /> Novo orçamento
            </Link>
          ) : null
        }
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Segmented
          label="Filtrar por situação"
          value={filtro}
          onChange={setFiltro}
          options={[
            { value: "todos", label: "Todos", count: orcamentos.length },
            { value: "rascunho", label: "Rascunhos", count: contar("rascunho") },
            { value: "enviados", label: "Esperando cliente", count: contar("enviados") },
            { value: "aprovados", label: "Aprovados", count: contar("aprovados") },
            { value: "recusados", label: "Recusados", count: contar("recusados") },
          ]}
        />
        <div className="flex gap-2 lg:w-[420px]">
          <SearchInput value={busca} onChange={setBusca} placeholder="Buscar nº, cliente ou título" />
          <ExportButton
            label="CSV"
            filename="orcamentos.csv"
            rows={filtrados.map((item) => ({
              Numero: numeroDoc(item.numero),
              Titulo: item.titulo,
              Cliente: item.clienteNome,
              Data: formatDate(item.dataOrcamento),
              Situacao: orcamentoStatusLabels[item.status],
              Pagamento: formaPagamentoLabels[item.formaPagamento],
              Valor: item.valor.toFixed(2).replace(".", ","),
            }))}
          />
        </div>
      </div>

      <DataTable
        rows={filtrados}
        onRowClick={(row) => router.push(`/orcamentos/${row.id}`)}
        defaultSort={{ key: "numero", direction: "desc" }}
        empty={<EmptyState title="Nada por aqui" description="Nenhum orçamento combina com esse filtro." />}
        footer={
          <span className="text-[var(--muted-foreground)]">
            {filtrados.length} {filtrados.length === 1 ? "orçamento" : "orçamentos"} somando{" "}
            <strong className="text-[var(--foreground)] tabular">{formatCurrency(total)}</strong>
          </span>
        }
        columns={[
          {
            key: "numero",
            title: "Nº",
            sortable: true,
            sortValue: (row) => row.numero,
            className: "w-20",
            render: (row) => <span className="font-display font-bold tabular text-[var(--primary)]">{numeroDoc(row.numero)}</span>,
          },
          {
            key: "titulo",
            title: "Orçamento",
            sortable: true,
            sortValue: (row) => row.clienteNome,
            render: (row) => (
              <Link href={`/orcamentos/${row.id}`} className="block min-w-0" onClick={(event) => event.stopPropagation()}>
                <span className="block truncate font-medium">{row.titulo}</span>
                <span className="block truncate text-[var(--muted-foreground)]">{row.clienteNome}</span>
              </Link>
            ),
          },
          {
            key: "data",
            title: "Emitido",
            sortable: true,
            sortValue: (row) => new Date(row.dataOrcamento),
            render: (row) => <span className="tabular">{formatDate(row.dataOrcamento)}</span>,
          },
          {
            key: "status",
            title: "Situação",
            sortable: true,
            sortValue: (row) => row.status,
            render: (row) => <OrcamentoStatusBadge status={row.status} />,
          },
          {
            key: "valor",
            title: "Valor",
            sortable: true,
            align: "right",
            sortValue: (row) => row.valor,
            render: (row) => <span className="font-semibold">{formatCurrency(row.valor)}</span>,
          },
        ]}
        mobileCard={(row) => (
          <Link href={`/orcamentos/${row.id}`} className="flex items-start justify-between gap-3 px-4 py-3">
            <div className="min-w-0">
              <p className="text-sm">
                <span className="font-display font-bold text-[var(--primary)] tabular">{numeroDoc(row.numero)}</span>{" "}
                <span className="text-[var(--muted-foreground)]">{formatDate(row.dataOrcamento)}</span>
              </p>
              <p className="truncate font-medium">{row.titulo}</p>
              <p className="truncate text-sm text-[var(--muted-foreground)]">{row.clienteNome}</p>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1.5">
              <span className="font-semibold tabular">{formatCurrency(row.valor)}</span>
              <OrcamentoStatusBadge status={row.status} />
            </div>
          </Link>
        )}
      />
    </div>
  );
}
