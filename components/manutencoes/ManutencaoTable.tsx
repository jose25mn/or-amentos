"use client";

import { Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { ManutencaoFilters } from "@/components/manutencoes/ManutencaoFilters";
import { ManutencaoPrioridadeBadge } from "@/components/manutencoes/ManutencaoPrioridadeBadge";
import { ManutencaoStatusBadge } from "@/components/manutencoes/ManutencaoStatusBadge";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { DataTable } from "@/components/shared/DataTable";
import { ExportButton } from "@/components/shared/ExportButton";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatDate } from "@/lib/utils";
import type { ManutencaoRow } from "@/types";

export function ManutencaoTable({ manutencoes }: { manutencoes: ManutencaoRow[] }) {
  const router = useRouter();
  const [deleting, setDeleting] = useState<string | null>(null);
  const [filters, setFilters] = useState({
    search: "",
    status: "",
    prioridade: "",
  });

  const filtered = useMemo(() => {
    return manutencoes.filter((manutencao) => {
      const text = `${manutencao.titulo} ${manutencao.equipamento} ${manutencao.local ?? ""}`.toLowerCase();
      if (filters.search && !text.includes(filters.search.toLowerCase())) return false;
      if (filters.status && manutencao.status !== filters.status) return false;
      if (filters.prioridade && manutencao.prioridade !== filters.prioridade) return false;
      return true;
    });
  }, [filters, manutencoes]);

  const exportRows = filtered.map((item) => ({
    Titulo: item.titulo,
    Equipamento: item.equipamento,
    Local: item.local ?? "",
    Responsavel: item.responsavel ?? "",
    Status: item.status,
    Prioridade: item.prioridade,
    "Data abertura": formatDate(item.dataAbertura),
    "Previsao conclusao": formatDate(item.previsaoConclusao),
    "Data conclusao": formatDate(item.dataConclusao),
    "Criado por": item.criadoPorNome ?? "",
    Observacoes: item.observacoes ?? "",
  }));

  const resumo = {
    abertas: filtered.filter((item) => item.status !== "CONCLUIDA" && item.status !== "CANCELADA").length,
    criticas: filtered.filter((item) => item.prioridade === "CRITICA").length,
    concluidas: filtered.filter((item) => item.status === "CONCLUIDA").length,
  };

  async function remove(id: string) {
    const response = await fetch(`/api/manutencoes/${id}`, { method: "DELETE" });
    if (!response.ok) {
      toast.error("Nao foi possivel excluir a manutencao.");
      return;
    }
    toast.success("Manutencao excluida.");
    setDeleting(null);
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-3">
        <ResumoCard label="Em aberto" value={resumo.abertas} />
        <ResumoCard label="Criticas" value={resumo.criticas} />
        <ResumoCard label="Concluidas" value={resumo.concluidas} />
      </div>

      <Card>
        <CardContent className="space-y-4 p-4">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <ManutencaoFilters filters={filters} onChange={setFilters} />
            <ExportButton filename="manutencoes.csv" rows={exportRows} />
          </div>
        </CardContent>
      </Card>

      <DataTable
        rows={filtered}
        columns={[
          { key: "titulo", title: "Titulo", sortable: true, render: (row) => row.titulo, sortValue: (row) => row.titulo },
          { key: "equipamento", title: "Equipamento", sortable: true, render: (row) => row.equipamento, sortValue: (row) => row.equipamento },
          { key: "status", title: "Status", sortable: true, render: (row) => <ManutencaoStatusBadge status={row.status} />, sortValue: (row) => row.status },
          { key: "prioridade", title: "Prioridade", sortable: true, render: (row) => <ManutencaoPrioridadeBadge prioridade={row.prioridade} />, sortValue: (row) => row.prioridade },
          { key: "abertura", title: "Abertura", sortable: true, render: (row) => formatDate(row.dataAbertura), sortValue: (row) => new Date(row.dataAbertura) },
          { key: "previsao", title: "Previsao", sortable: true, render: (row) => formatDate(row.previsaoConclusao), sortValue: (row) => row.previsaoConclusao ? new Date(row.previsaoConclusao) : null },
          { key: "responsavel", title: "Responsavel", sortable: true, render: (row) => row.responsavel ?? "-", sortValue: (row) => row.responsavel ?? "" },
          {
            key: "acoes",
            title: "Acoes",
            render: (row) => (
              <div className="flex gap-2">
                <Link href={`/manutencoes/${row.id}`} title="Editar">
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
        defaultSort={{ key: "abertura", direction: "desc" }}
        emptyMessage="Nenhuma manutencao encontrada."
        mobileCard={(row) => (
          <Card className="p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-medium">{row.titulo}</p>
                <p className="text-sm text-[var(--muted-foreground)]">{row.equipamento}</p>
              </div>
              <ManutencaoStatusBadge status={row.status} />
            </div>
            <div className="mt-3 space-y-1 text-sm">
              <div>
                <ManutencaoPrioridadeBadge prioridade={row.prioridade} />
              </div>
              <p>Abertura: {formatDate(row.dataAbertura)}</p>
              <p>Responsavel: {row.responsavel ?? "-"}</p>
            </div>
          </Card>
        )}
      />

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title="Excluir manutencao"
        description="Esta acao nao pode ser desfeita."
        onConfirm={() => deleting && void remove(deleting)}
      />
    </div>
  );
}

function ResumoCard({ label, value }: { label: string; value: number }) {
  return (
    <Card>
      <CardContent className="p-4">
        <p className="text-sm text-[var(--muted-foreground)]">{label}</p>
        <p className="mt-2 text-3xl font-semibold">{value}</p>
      </CardContent>
    </Card>
  );
}
