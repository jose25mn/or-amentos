"use client";

import { StatusPedido } from "@prisma/client";
import { Clipboard, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { PedidoStatusBadge } from "@/components/pedidos/PedidoStatusBadge";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { DataTable } from "@/components/shared/DataTable";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { pedidoStatusLabels } from "@/lib/data";
import { formatDate } from "@/lib/utils";
import type { PedidoRow } from "@/types";

export function PedidoTable({ pedidos }: { pedidos: PedidoRow[] }) {
  const router = useRouter();
  const [deleting, setDeleting] = useState<string | null>(null);
  const [filters, setFilters] = useState({ search: "", status: "" });

  const filtered = useMemo(() => {
    return pedidos.filter((pedido) => {
      if (filters.search && !`${pedido.nome} ${pedido.produto} ${pedido.motivo}`.toLowerCase().includes(filters.search.toLowerCase())) return false;
      if (filters.status && pedido.status !== filters.status) return false;
      return true;
    });
  }, [filters, pedidos]);

  async function updateStatus(pedido: PedidoRow, status: StatusPedido) {
    const response = await fetch(`/api/pedidos/${pedido.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...pedido, dataPedido: pedido.dataPedido.slice(0, 10), status }),
    });

    if (!response.ok) {
      toast.error("Nao foi possivel atualizar o pedido.");
      return;
    }

    toast.success("Pedido atualizado.");
    router.refresh();
  }

  async function remove(id: string) {
    const response = await fetch(`/api/pedidos/${id}`, { method: "DELETE" });
    if (!response.ok) {
      toast.error("Nao foi possivel excluir o pedido.");
      return;
    }
    toast.success("Pedido excluido.");
    setDeleting(null);
    router.refresh();
  }

  async function copyLink() {
    const url = `${window.location.origin}/solicitar-pedido`;
    await window.navigator.clipboard.writeText(url);
    toast.success("Link copiado.");
  }

  return (
    <div className="space-y-4">
      <Card className="p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-col gap-2 md:flex-row">
            <Input placeholder="Buscar por nome, produto ou motivo" value={filters.search} onChange={(event) => setFilters((state) => ({ ...state, search: event.target.value }))} />
            <Select value={filters.status} onChange={(event) => setFilters((state) => ({ ...state, status: event.target.value }))}>
              <option value="">Todos os status</option>
              {Object.values(StatusPedido).map((status) => (
                <option key={status} value={status}>
                  {pedidoStatusLabels[status]}
                </option>
              ))}
            </Select>
          </div>
          <Button type="button" variant="outline" onClick={copyLink}>
            <Clipboard className="mr-2 h-4 w-4" />
            Copiar link do formulário
          </Button>
        </div>
      </Card>

      <DataTable
        rows={filtered}
        columns={[
          { key: "nome", title: "Nome", sortable: true, render: (row) => row.nome, sortValue: (row) => row.nome },
          { key: "produto", title: "Produto", sortable: true, render: (row) => row.produto, sortValue: (row) => row.produto },
          { key: "data", title: "Data", sortable: true, render: (row) => formatDate(row.dataPedido), sortValue: (row) => new Date(row.dataPedido) },
          { key: "motivo", title: "Motivo", render: (row) => <span className="line-clamp-3">{row.motivo}</span> },
          {
            key: "status",
            title: "Status",
            sortable: true,
            render: (row) => (
              <Select className="h-10 min-w-40" value={row.status} onChange={(event) => void updateStatus(row, event.target.value as StatusPedido)}>
                {Object.values(StatusPedido).map((status) => (
                  <option key={status} value={status}>
                    {pedidoStatusLabels[status]}
                  </option>
                ))}
              </Select>
            ),
            sortValue: (row) => row.status,
          },
          {
            key: "acoes",
            title: "Acoes",
            render: (row) => (
              <Button variant="destructive" size="icon" title="Excluir" onClick={() => setDeleting(row.id)}>
                <Trash2 className="h-4 w-4" />
              </Button>
            ),
          },
        ]}
        defaultSort={{ key: "data", direction: "desc" }}
        emptyMessage="Nenhum pedido encontrado."
        mobileCard={(row) => (
          <Card className="p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-medium">{row.produto}</p>
                <p className="text-sm text-[var(--muted-foreground)]">{row.nome} - {formatDate(row.dataPedido)}</p>
              </div>
              <PedidoStatusBadge status={row.status} />
            </div>
            <p className="mt-3 text-sm">{row.motivo}</p>
          </Card>
        )}
      />

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title="Excluir pedido"
        description="Esta acao nao pode ser desfeita."
        onConfirm={() => deleting && void remove(deleting)}
      />
    </div>
  );
}
