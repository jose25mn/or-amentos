"use client";

import { Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { DataTable } from "@/components/shared/DataTable";
import { ExportButton } from "@/components/shared/ExportButton";
import { OrcamentoFilters } from "@/components/orcamentos/OrcamentoFilters";
import { OrcamentoPipeline } from "@/components/orcamentos/OrcamentoPipeline";
import { OrcamentoStatusBadge } from "@/components/orcamentos/OrcamentoStatusBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formaPagamentoLabels } from "@/lib/data";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { OrcamentoRow } from "@/types";

export function OrcamentoTable({
  orcamentos,
  clientes,
}: {
  orcamentos: OrcamentoRow[];
  clientes: { id: string; nome: string }[];
}) {
  const router = useRouter();
  const [view, setView] = useState<"table" | "kanban">("table");
  const [deleting, setDeleting] = useState<string | null>(null);
  const [filters, setFilters] = useState({
    search: "",
    status: "",
    formaPagamento: "",
    clienteId: "",
    dataInicio: "",
    dataFim: "",
  });

  const filtered = useMemo(() => {
    return orcamentos.filter((orcamento) => {
      if (filters.search && !orcamento.clienteNome.toLowerCase().includes(filters.search.toLowerCase())) return false;
      if (filters.status && orcamento.status !== filters.status) return false;
      if (filters.formaPagamento && orcamento.formaPagamento !== filters.formaPagamento) return false;
      if (filters.clienteId && orcamento.clienteId !== filters.clienteId) return false;
      if (filters.dataInicio && new Date(orcamento.dataOrcamento) < new Date(filters.dataInicio)) return false;
      if (filters.dataFim && new Date(orcamento.dataOrcamento) > new Date(filters.dataFim)) return false;
      return true;
    });
  }, [filters, orcamentos]);

  async function remove(id: string) {
    const response = await fetch(`/api/orcamentos/${id}`, { method: "DELETE" });
    if (!response.ok) {
      toast.error("Não foi possível excluir o orçamento.");
      return;
    }
    toast.success("Orçamento excluído.");
    setDeleting(null);
    router.refresh();
  }

  const exportRows = filtered.map((item) => ({
    Cliente: item.clienteNome,
    Data: formatDate(item.dataOrcamento),
    Status: item.status,
    Valor: formatCurrency(item.valor),
    "Forma de pagamento": formaPagamentoLabels[item.formaPagamento],
    Garantia: item.temGarantia ? "Sim" : "Não",
    "Prazo garantia": item.prazoGarantiaDias ?? "",
  }));

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="space-y-4 p-4">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <OrcamentoFilters filters={filters} onChange={setFilters} clientes={clientes} />
            <div className="flex gap-2">
              <Button variant={view === "table" ? "default" : "outline"} onClick={() => setView("table")}>
                Tabela
              </Button>
              <Button variant={view === "kanban" ? "default" : "outline"} onClick={() => setView("kanban")}>
                Kanban
              </Button>
              <ExportButton filename="orcamentos.csv" rows={exportRows} />
            </div>
          </div>
        </CardContent>
      </Card>

      {view === "kanban" ? (
        <OrcamentoPipeline orcamentos={filtered} />
      ) : (
        <DataTable
          rows={filtered}
          columns={[
            { key: "cliente", title: "Cliente", sortable: true, render: (row) => row.clienteNome, sortValue: (row) => row.clienteNome },
            { key: "data", title: "Data", sortable: true, render: (row) => formatDate(row.dataOrcamento), sortValue: (row) => new Date(row.dataOrcamento) },
            { key: "status", title: "Status", sortable: true, render: (row) => <OrcamentoStatusBadge status={row.status} />, sortValue: (row) => row.status },
            { key: "forma", title: "Pagamento", sortable: true, render: (row) => formaPagamentoLabels[row.formaPagamento], sortValue: (row) => row.formaPagamento },
            { key: "valor", title: "Valor", sortable: true, render: (row) => formatCurrency(row.valor), sortValue: (row) => row.valor },
            { key: "aprovadoPor", title: "Aprovado por", sortable: true, render: (row) => row.aprovadoPorNome ?? "-", sortValue: (row) => row.aprovadoPorNome ?? "" },
            {
              key: "acoes",
              title: "Ações",
              render: (row) => (
                <div className="flex gap-2">
                  <Link href={`/orcamentos/${row.id}`}>
                    <Button variant="outline" size="icon" title="Editar">
                      <Pencil className="h-4 w-4" />
                    </Button>
                  </Link>
                  <Button variant="destructive" size="icon" title="Excluir" onClick={() => setDeleting(row.id)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ),
            },
          ]}
          defaultSort={{ key: "data", direction: "desc" }}
          emptyMessage="Nenhum orçamento encontrado."
          mobileCard={(row) => (
            <Card className="p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-medium">{row.clienteNome}</p>
                  <p className="text-sm text-[var(--muted-foreground)]">{formatDate(row.dataOrcamento)}</p>
                </div>
                <OrcamentoStatusBadge status={row.status} />
              </div>
              <div className="mt-3 space-y-1 text-sm">
                <p>{formaPagamentoLabels[row.formaPagamento]}</p>
                <p>{formatCurrency(row.valor)}</p>
              </div>
            </Card>
          )}
        />
      )}

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title="Excluir orçamento"
        description="Esta ação não pode ser desfeita."
        onConfirm={() => deleting && void remove(deleting)}
      />
    </div>
  );
}
