"use client";

import { FormaPagamento, StatusCompra } from "@prisma/client";
import { addDays, isBefore } from "date-fns";
import { Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { CompraFilters } from "@/components/compras/CompraFilters";
import { CompraStatusBadge } from "@/components/compras/CompraStatusBadge";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { DataTable } from "@/components/shared/DataTable";
import { ExportButton } from "@/components/shared/ExportButton";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formaPagamentoLabels } from "@/lib/data";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { CompraRow } from "@/types";

export function CompraTable({
  compras,
  fornecedores,
}: {
  compras: CompraRow[];
  fornecedores: { id: string; nome: string }[];
}) {
  const router = useRouter();
  const [deleting, setDeleting] = useState<string | null>(null);
  const [filters, setFilters] = useState({
    search: "",
    status: "",
    formaPagamento: "",
    fornecedorId: "",
    dataInicio: "",
    dataFim: "",
  });

  const filtered = useMemo(() => {
    return compras.filter((compra) => {
      if (filters.search && !compra.fornecedorNome.toLowerCase().includes(filters.search.toLowerCase())) return false;
      if (filters.status && compra.status !== filters.status) return false;
      if (filters.formaPagamento && compra.formaPagamento !== filters.formaPagamento) return false;
      if (filters.fornecedorId && compra.fornecedorId !== filters.fornecedorId) return false;
      if (filters.dataInicio && new Date(compra.dataCompra) < new Date(filters.dataInicio)) return false;
      if (filters.dataFim && new Date(compra.dataCompra) > new Date(filters.dataFim)) return false;
      return true;
    });
  }, [compras, filters]);

  const total = filtered.reduce((acc, item) => acc + item.valor, 0);
  const exportRows = filtered.map((item) => ({
    Fornecedor: item.fornecedorNome,
    Data: formatDate(item.dataCompra),
    "Prazo de entrega": formatDate(item.prazoEntrega),
    Status: item.status,
    "Forma de pagamento": formaPagamentoLabels[item.formaPagamento],
    "Vencimento boleto": formatDate(item.vencimentoBoleto),
    Valor: formatCurrency(item.valor),
    Observacoes: item.observacoes ?? "",
  }));

  async function remove(id: string) {
    const response = await fetch(`/api/compras/${id}`, { method: "DELETE" });
    if (!response.ok) {
      toast.error("Não foi possível excluir a compra.");
      return;
    }
    toast.success("Compra excluída.");
    setDeleting(null);
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="space-y-4 p-4">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <CompraFilters filters={filters} onChange={setFilters} fornecedores={fornecedores} />
            <ExportButton filename="compras.csv" rows={exportRows} />
          </div>
        </CardContent>
      </Card>
      <DataTable
        rows={filtered}
        columns={[
          { key: "fornecedor", title: "Fornecedor", sortable: true, render: (row) => row.fornecedorNome, sortValue: (row) => row.fornecedorNome },
          { key: "data", title: "Data", sortable: true, render: (row) => formatDate(row.dataCompra), sortValue: (row) => new Date(row.dataCompra) },
          { key: "prazoEntrega", title: "Prazo de entrega", sortable: true, render: (row) => statusPrazo(row), sortValue: (row) => row.prazoEntrega ? new Date(row.prazoEntrega) : null },
          { key: "status", title: "Status", sortable: true, render: (row) => <CompraStatusBadge status={row.status} />, sortValue: (row) => row.status },
          { key: "formaPagamento", title: "Forma de pagamento", sortable: true, render: (row) => formaPagamentoLabels[row.formaPagamento], sortValue: (row) => row.formaPagamento },
          { key: "boleto", title: "Venc. boleto", sortable: true, render: (row) => boletoInfo(row), sortValue: (row) => row.vencimentoBoleto ? new Date(row.vencimentoBoleto) : null },
          { key: "valor", title: "Valor", sortable: true, render: (row) => formatCurrency(row.valor), sortValue: (row) => row.valor },
          {
            key: "acoes",
            title: "Ações",
            render: (row) => (
              <div className="flex gap-2">
                <Link href={`/compras/${row.id}`} title="Editar">
                  <Button variant="outline" size="icon">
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
        emptyMessage="Nenhuma compra encontrada."
        footer={<div className="text-right font-semibold">Total filtrado: {formatCurrency(total)}</div>}
        mobileCard={(row) => (
          <Card className="p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-medium">{row.fornecedorNome}</p>
                <p className="text-sm text-[var(--muted-foreground)]">{formatDate(row.dataCompra)}</p>
              </div>
              <CompraStatusBadge status={row.status} />
            </div>
            <div className="mt-3 space-y-1 text-sm">
              <p>{formaPagamentoLabels[row.formaPagamento]}</p>
              <p>{formatCurrency(row.valor)}</p>
              <div>{boletoInfo(row)}</div>
            </div>
          </Card>
        )}
      />
      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title="Excluir compra"
        description="Esta ação não pode ser desfeita."
        onConfirm={() => deleting && void remove(deleting)}
      />
    </div>
  );
}

function boletoInfo(row: CompraRow) {
  if (row.formaPagamento !== FormaPagamento.BOLETO || !row.vencimentoBoleto) return <span>-</span>;
  const due = new Date(row.vencimentoBoleto);
  const now = new Date();
  const urgent = isBefore(due, now);
  const warning = due <= addDays(now, 3);
  return <span className={urgent ? "font-medium text-red-600" : warning ? "font-medium text-amber-600" : ""}>{formatDate(due)}</span>;
}

function statusPrazo(row: CompraRow) {
  if (!row.prazoEntrega) return <span>-</span>;
  const atrasado = row.status === StatusCompra.PENDENTE && isBefore(new Date(row.prazoEntrega), new Date());
  return <span className={atrasado ? "font-medium text-amber-600" : ""}>{formatDate(row.prazoEntrega)}</span>;
}
