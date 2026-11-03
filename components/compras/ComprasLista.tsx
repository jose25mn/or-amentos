"use client";

import { FormaPagamento, StatusCompra } from "@prisma/client";
import { startOfDay } from "date-fns";
import { Check, Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { CompraStatusBadge, PagamentoBadge } from "@/components/compras/CompraStatusBadge";
import { DataTable } from "@/components/shared/DataTable";
import { EmptyState } from "@/components/shared/EmptyState";
import { ExportButton } from "@/components/shared/ExportButton";
import { SearchInput } from "@/components/shared/SearchInput";
import { Segmented } from "@/components/shared/Segmented";
import { Button, buttonClasses } from "@/components/ui/button";
import { compraStatusLabels, formaPagamentoLabels } from "@/lib/labels";
import { erroDaResposta, formatCurrency, formatDate } from "@/lib/utils";
import type { CompraRow } from "@/types";

type Filtro = "todas" | "apagar" | "vencidas" | "entrega" | "entregues";

const hoje = () => startOfDay(new Date());

const filtros: Record<Filtro, (c: CompraRow) => boolean> = {
  todas: () => true,
  apagar: (c) => c.status !== StatusCompra.CANCELADO && !c.pagoEm,
  vencidas: (c) =>
    c.status !== StatusCompra.CANCELADO &&
    !c.pagoEm &&
    c.formaPagamento === FormaPagamento.BOLETO &&
    !!c.vencimentoBoleto &&
    new Date(c.vencimentoBoleto) < hoje(),
  entrega: (c) => c.status === StatusCompra.PENDENTE,
  entregues: (c) => c.status === StatusCompra.CHEGOU,
};

export function ComprasLista({ compras, podeEditar }: { compras: CompraRow[]; podeEditar: boolean }) {
  const router = useRouter();
  const [filtro, setFiltro] = useState<Filtro>("todas");
  const [busca, setBusca] = useState("");
  const [pagando, setPagando] = useState<string | null>(null);

  const filtradas = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return compras.filter(
      (item) => filtros[filtro](item) && (!termo || `${item.numero} ${item.fornecedorNome} ${item.descricao ?? ""}`.toLowerCase().includes(termo)),
    );
  }, [busca, compras, filtro]);

  const total = filtradas.reduce((acc, item) => acc + item.valor, 0);
  const contar = (f: Filtro) => compras.filter(filtros[f]).length;

  async function marcarPaga(id: string) {
    setPagando(id);
    const response = await fetch(`/api/compras/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pago: true }),
    });
    setPagando(null);
    if (!response.ok) {
      toast.error(await erroDaResposta(response, "Não foi possível marcar como paga."));
      return;
    }
    toast.success("Marcada como paga.");
    router.refresh();
  }

  if (!compras.length) {
    return (
      <EmptyState
        title="Nenhuma compra registrada"
        description="Registre compras com o vencimento do boleto e a previsão de entrega. O painel avisa antes de vencer."
        action={
          podeEditar ? (
            <Link href="/compras/nova" className={buttonClasses()}>
              <Plus /> Registrar compra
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
          label="Filtrar compras"
          value={filtro}
          onChange={setFiltro}
          options={[
            { value: "todas", label: "Todas", count: compras.length },
            { value: "apagar", label: "A pagar", count: contar("apagar") },
            { value: "vencidas", label: "Vencidas", count: contar("vencidas") },
            { value: "entrega", label: "Aguardando entrega", count: contar("entrega") },
            { value: "entregues", label: "Entregues", count: contar("entregues") },
          ]}
        />
        <div className="flex gap-2 lg:w-[400px]">
          <SearchInput value={busca} onChange={setBusca} placeholder="Buscar fornecedor ou item" />
          <ExportButton
            label="CSV"
            filename="compras.csv"
            rows={filtradas.map((item) => ({
              Numero: item.numero,
              Fornecedor: item.fornecedorNome,
              Descricao: item.descricao ?? "",
              Data: formatDate(item.dataCompra),
              Entrega: compraStatusLabels[item.status],
              "Previsao de entrega": formatDate(item.prazoEntrega),
              Pagamento: formaPagamentoLabels[item.formaPagamento],
              "Vencimento boleto": formatDate(item.vencimentoBoleto),
              Pago: item.pagoEm ? formatDate(item.pagoEm) : "Nao",
              Valor: item.valor.toFixed(2).replace(".", ","),
            }))}
          />
        </div>
      </div>

      <DataTable
        rows={filtradas}
        onRowClick={podeEditar ? (row) => router.push(`/compras/${row.id}`) : undefined}
        defaultSort={{ key: "data", direction: "desc" }}
        empty={<EmptyState title="Nada por aqui" description="Nenhuma compra combina com esse filtro." />}
        footer={
          <span className="text-[var(--muted-foreground)]">
            {filtradas.length} {filtradas.length === 1 ? "compra" : "compras"} somando{" "}
            <strong className="text-[var(--foreground)] tabular">{formatCurrency(total)}</strong>
          </span>
        }
        columns={[
          {
            key: "fornecedor",
            title: "Compra",
            sortable: true,
            sortValue: (row) => row.fornecedorNome,
            render: (row) => (
              <span className="block min-w-0">
                <span className="block truncate font-medium">{row.fornecedorNome}</span>
                <span className="block truncate text-[var(--muted-foreground)]">{row.descricao || `Compra ${row.numero}`}</span>
              </span>
            ),
          },
          {
            key: "data",
            title: "Data",
            sortable: true,
            sortValue: (row) => new Date(row.dataCompra),
            render: (row) => <span className="tabular">{formatDate(row.dataCompra)}</span>,
          },
          {
            key: "entrega",
            title: "Entrega",
            sortable: true,
            sortValue: (row) => (row.prazoEntrega ? new Date(row.prazoEntrega) : null),
            render: (row) => (
              <span className="flex flex-col items-start gap-1">
                <CompraStatusBadge status={row.status} />
                {row.status === "PENDENTE" && row.prazoEntrega ? (
                  <span className={`text-xs tabular ${new Date(row.prazoEntrega) < hoje() ? "font-semibold text-[var(--destructive)]" : "text-[var(--muted-foreground)]"}`}>
                    prev. {formatDate(row.prazoEntrega)}
                  </span>
                ) : null}
              </span>
            ),
          },
          {
            key: "pagamento",
            title: "Pagamento",
            sortable: true,
            sortValue: (row) => (row.vencimentoBoleto ? new Date(row.vencimentoBoleto) : null),
            render: (row) => (
              <span className="flex flex-col items-start gap-1">
                <PagamentoBadge compra={row} />
                <span className="text-xs text-[var(--muted-foreground)] tabular">
                  {formaPagamentoLabels[row.formaPagamento]}
                  {row.vencimentoBoleto ? ` · vence ${formatDate(row.vencimentoBoleto)}` : ""}
                </span>
              </span>
            ),
          },
          {
            key: "valor",
            title: "Valor",
            sortable: true,
            align: "right",
            sortValue: (row) => row.valor,
            render: (row) => <span className="font-semibold">{formatCurrency(row.valor)}</span>,
          },
          ...(podeEditar
            ? [
                {
                  key: "acao",
                  title: "",
                  className: "w-28 text-right",
                  render: (row: CompraRow) =>
                    !row.pagoEm && row.status !== "CANCELADO" ? (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={pagando === row.id}
                        onClick={(event) => {
                          event.stopPropagation();
                          void marcarPaga(row.id);
                        }}
                      >
                        <Check /> Marcar paga
                      </Button>
                    ) : null,
                },
              ]
            : []),
        ]}
        mobileCard={(row) => (
          <div className="flex items-start justify-between gap-3 px-4 py-3">
            <Link href={podeEditar ? `/compras/${row.id}` : "#"} className="min-w-0">
              <p className="truncate font-medium">{row.fornecedorNome}</p>
              <p className="truncate text-sm text-[var(--muted-foreground)]">{row.descricao || formatDate(row.dataCompra)}</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                <PagamentoBadge compra={row} />
                <CompraStatusBadge status={row.status} />
              </div>
            </Link>
            <div className="flex shrink-0 flex-col items-end gap-2">
              <span className="font-semibold tabular">{formatCurrency(row.valor)}</span>
              {podeEditar && !row.pagoEm && row.status !== "CANCELADO" ? (
                <Button size="sm" variant="outline" disabled={pagando === row.id} onClick={() => void marcarPaga(row.id)}>
                  <Check /> Marcar paga
                </Button>
              ) : null}
            </div>
          </div>
        )}
      />
    </div>
  );
}
