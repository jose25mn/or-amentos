"use client";

import { FormaPagamento, StatusCompra } from "@prisma/client";
import { addDays, isBefore } from "date-fns";
import { AlertTriangle, ChevronDown, Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRef, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { CompraFilters } from "@/components/compras/CompraFilters";
import { CompraStatusBadge } from "@/components/compras/CompraStatusBadge";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { DataTable } from "@/components/shared/DataTable";
import { ExportButton } from "@/components/shared/ExportButton";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { compraStatusLabels, formaPagamentoLabels } from "@/lib/data";
import { frequenciaRecorrenciaLabels } from "@/lib/recorrencia";
import { formatCurrency, formatDate, formatDateTime, formatDatetimeLocalMinute } from "@/lib/utils";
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
  const [updatingStatus, setUpdatingStatus] = useState<string | null>(null);
  const [recebimentoDialog, setRecebimentoDialog] = useState<CompraRow | null>(null);
  const [recebimentoPayload, setRecebimentoPayload] = useState({
    recebidoPor: "",
    recebidoEm: formatDatetimeLocalMinute(new Date()),
    recebimentoOk: "true",
    notaFiscal: "",
    numeroRnc: "",
  });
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
      if (
        filters.search &&
        !`${compra.nome} ${compra.fornecedorNome}`.toLowerCase().includes(filters.search.toLowerCase())
      ) return false;
      if (filters.status && compra.status !== filters.status) return false;
      if (filters.formaPagamento && compra.formaPagamento !== filters.formaPagamento) return false;
      if (filters.fornecedorId && compra.fornecedorId !== filters.fornecedorId) return false;
      if (filters.dataInicio && new Date(compra.dataCompra) < new Date(filters.dataInicio)) return false;
      if (filters.dataFim && new Date(compra.dataCompra) > new Date(filters.dataFim)) return false;
      return true;
    });
  }, [compras, filters]);

  const total = filtered.reduce((acc, item) => acc + item.valor, 0);
  const vencidos = filtered.filter((item) => item.formaPagamento === FormaPagamento.BOLETO && item.proximoVencimentoBoleto && isBefore(new Date(item.proximoVencimentoBoleto), new Date())).length;
  const recorrentes = filtered.filter((item) => item.recorrente).length;
  const atrasadas = filtered.filter((item) => item.prazoEntrega && item.status === StatusCompra.PENDENTE && isBefore(new Date(item.prazoEntrega), new Date())).length;
  const pendentes = filtered.filter((item) => item.status === StatusCompra.PENDENTE).length;
  const exportRows = filtered.map((item) => ({
    Compra: item.nome,
    Fornecedor: item.fornecedorNome,
    Data: formatDate(item.dataCompra),
    "Prazo de entrega": formatDate(item.prazoEntrega),
    "Recebido por": item.recebidoPor ?? "",
    "Recebido em": formatDateTime(item.recebidoEm),
    "Recebimento ok": item.recebimentoOk === null ? "" : item.recebimentoOk ? "Sim" : "Nao",
    Status: item.status,
    "Forma de pagamento": formaPagamentoLabels[item.formaPagamento],
    "Vencimento boleto": formatDate(item.vencimentoBoleto),
    Recorrente: item.recorrente ? frequenciaRecorrenciaLabels[item.frequenciaRecorrencia] : "Nao",
    "Aviso dias antes": item.avisoDiasAntes,
    WhatsApp: item.notificarWhatsapp ? item.whatsappDestino ?? "" : "",
    Valor: formatCurrency(item.valor),
    Observacoes: item.observacoes ?? "",
  }));

  async function changeStatus(row: CompraRow, status: StatusCompra, payload: Record<string, unknown> = {}) {
    if (status === StatusCompra.CHEGOU && !payload.recebidoPor) {
      setRecebimentoPayload({
        recebidoPor: row.recebidoPor ?? "",
        recebidoEm: row.recebidoEm ? formatDatetimeLocalMinute(row.recebidoEm) : formatDatetimeLocalMinute(new Date()),
        recebimentoOk: row.recebimentoOk === null ? "true" : row.recebimentoOk ? "true" : "false",
        notaFiscal: row.notaFiscal ?? "",
        numeroRnc: row.numeroRnc ?? "",
      });
      setRecebimentoDialog(row);
      return;
    }

    setUpdatingStatus(row.id);
    const response = await fetch(`/api/compras/${row.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, ...payload }),
    });
    setUpdatingStatus(null);
    if (!response.ok) {
      toast.error("Nao foi possivel atualizar o status.");
      return;
    }
    toast.success("Status atualizado.");
    setRecebimentoDialog(null);
    router.refresh();
  }

  function submitRecebimento(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!recebimentoDialog) return;
    void changeStatus(recebimentoDialog, StatusCompra.CHEGOU, {
      recebidoPor: recebimentoPayload.recebidoPor,
      recebidoEm: recebimentoPayload.recebidoEm,
      recebimentoOk: recebimentoPayload.recebimentoOk === "true",
      notaFiscal: recebimentoPayload.notaFiscal,
      numeroRnc: recebimentoPayload.numeroRnc,
    });
  }

  async function remove(id: string) {
    const response = await fetch(`/api/compras/${id}`, { method: "DELETE" });
    if (!response.ok) {
      toast.error("Nao foi possivel excluir a compra.");
      return;
    }
    toast.success("Compra excluida.");
    setDeleting(null);
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 xl:grid-cols-5">
        <ResumoCard label="Compras filtradas" value={filtered.length} helper="volume visivel no fluxo" />
        <ResumoCard label="Pendentes" value={pendentes} helper="itens aguardando andamento" />
        <ResumoCard label="Entregas atrasadas" value={atrasadas} helper="risco operacional ativo" tone="warning" />
        <ResumoCard label="Boletos vencidos" value={vencidos} helper="pressao financeira imediata" tone="danger" />
        <ResumoCard label="Recorrentes" value={recorrentes} helper="compras com ciclo automatico" />
      </div>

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
          { key: "nome", title: "Compra", sortable: true, render: (row) => row.nome, sortValue: (row) => row.nome },
          { key: "fornecedor", title: "Fornecedor", sortable: true, render: (row) => row.fornecedorNome, sortValue: (row) => row.fornecedorNome },
          { key: "data", title: "Data", sortable: true, render: (row) => formatDate(row.dataCompra), sortValue: (row) => new Date(row.dataCompra) },
          { key: "prazoEntrega", title: "Prazo de entrega", sortable: true, render: (row) => statusPrazo(row), sortValue: (row) => row.prazoEntrega ? new Date(row.prazoEntrega) : null },
          { key: "recebimento", title: "Recebimento", sortable: true, render: (row) => recebimentoInfo(row), sortValue: (row) => row.recebidoEm ? new Date(row.recebidoEm) : null },
          { key: "status", title: "Status", sortable: true, render: (row) => <StatusDropdown row={row} updating={updatingStatus === row.id} onChangeStatus={changeStatus} />, sortValue: (row) => row.status },
          { key: "formaPagamento", title: "Forma de pagamento", sortable: true, render: (row) => formaPagamentoLabels[row.formaPagamento], sortValue: (row) => row.formaPagamento },
          { key: "boleto", title: "Venc. boleto", sortable: true, render: (row) => boletoInfo(row), sortValue: (row) => row.proximoVencimentoBoleto ? new Date(row.proximoVencimentoBoleto) : null },
          { key: "recorrencia", title: "Recorrencia", sortable: true, render: (row) => recorrenciaInfo(row), sortValue: (row) => row.recorrente ? row.frequenciaRecorrencia : "" },
          { key: "valor", title: "Valor", sortable: true, render: (row) => formatCurrency(row.valor), sortValue: (row) => row.valor },
          {
            key: "acoes",
            title: "Acoes",
            render: (row) => (
              <div className="inline-flex gap-2 rounded-2xl border border-slate-200/70 bg-gray-50/50 p-1 dark:border-white/8 dark:bg-white/4">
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
              <div className="min-w-0">
                <p className="truncate font-medium">{row.nome}</p>
                <p className="truncate text-sm text-[var(--muted-foreground)]">{row.fornecedorNome} · {formatDate(row.dataCompra)}</p>
              </div>
              <StatusDropdown row={row} updating={updatingStatus === row.id} onChangeStatus={changeStatus} />
            </div>
            <div className="mt-3 space-y-1 text-sm">
              <p>{formaPagamentoLabels[row.formaPagamento]}</p>
              <p className="font-medium">{formatCurrency(row.valor)}</p>
              <div>{boletoInfo(row)}</div>
              <div>{recebimentoInfo(row)}</div>
            </div>
            <div className="mt-3 flex gap-2 border-t border-[var(--border)]/40 pt-3">
              <Link href={`/compras/${row.id}`} className="flex-1">
                <Button variant="outline" size="sm" className="w-full gap-2">
                  <Pencil className="h-3.5 w-3.5" />
                  Editar
                </Button>
              </Link>
              <Button variant="destructive" size="sm" className="gap-2" onClick={() => setDeleting(row.id)}>
                <Trash2 className="h-3.5 w-3.5" />
                Excluir
              </Button>
            </div>
          </Card>
        )}
      />
      <Dialog open={!!recebimentoDialog} onClose={() => setRecebimentoDialog(null)} title="Recebimento da compra" description="Informe os dados de recebimento para marcar a compra como chegou.">
        <form className="space-y-4" onSubmit={submitRecebimento}>
          <div>
            <Label required>Quem recebeu</Label>
            <Input
              required
              value={recebimentoPayload.recebidoPor}
              onChange={(event) => setRecebimentoPayload((state) => ({ ...state, recebidoPor: event.target.value }))}
              placeholder="Nome de quem recebeu"
            />
          </div>
          <div>
            <Label required>Data e hora</Label>
            <Input
              required
              type="datetime-local"
              value={recebimentoPayload.recebidoEm}
              onChange={(event) => setRecebimentoPayload((state) => ({ ...state, recebidoEm: event.target.value }))}
            />
          </div>
          <div>
            <Label required>Estava tudo ok? (inspeção)</Label>
            <Select value={recebimentoPayload.recebimentoOk} onChange={(event) => setRecebimentoPayload((state) => ({ ...state, recebimentoOk: event.target.value }))}>
              <option value="true">Sim - aprovado</option>
              <option value="false">Nao - reprovado</option>
            </Select>
          </div>
          <div>
            <Label>NF</Label>
            <Input
              value={recebimentoPayload.notaFiscal}
              maxLength={60}
              onChange={(event) => setRecebimentoPayload((state) => ({ ...state, notaFiscal: event.target.value }))}
              placeholder="Número da nota fiscal"
            />
          </div>
          {recebimentoPayload.recebimentoOk === "false" ? (
            <div>
              <Label>Nº RNC</Label>
              <Input
                value={recebimentoPayload.numeroRnc}
                maxLength={60}
                onChange={(event) => setRecebimentoPayload((state) => ({ ...state, numeroRnc: event.target.value }))}
                placeholder="Registro de não conformidade"
              />
            </div>
          ) : null}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setRecebimentoDialog(null)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={!!recebimentoDialog && updatingStatus === recebimentoDialog.id}>
              {recebimentoDialog && updatingStatus === recebimentoDialog.id ? "Salvando..." : "Salvar recebimento"}
            </Button>
          </div>
        </form>
      </Dialog>      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title="Excluir compra"
        description="Esta acao nao pode ser desfeita."
        onConfirm={() => deleting && void remove(deleting)}
      />
    </div>
  );
}

function ResumoCard({
  label,
  value,
  helper,
  tone = "default",
}: {
  label: string;
  value: number;
  helper: string;
  tone?: "default" | "warning" | "danger";
}) {
  const toneClass =
    tone === "warning"
      ? "border-amber-200/70 bg-amber-50/55 dark:border-amber-500/15 dark:bg-amber-500/8"
      : tone === "danger"
        ? "border-red-200/70 bg-red-50/55 dark:border-red-500/15 dark:bg-red-500/8"
        : "border-white/35 bg-white/30 dark:border-white/8 dark:bg-white/4";

  return (
    <Card className={toneClass}>
      <CardContent className="p-4 md:p-5">
        <p className="text-xs text-[var(--muted-foreground)] md:text-sm">{label}</p>
        <p className="mt-1.5 text-2xl font-semibold md:mt-2 md:text-3xl">{value}</p>
        <p className="mt-1 hidden text-xs text-[var(--muted-foreground)] sm:block">{helper}</p>
      </CardContent>
    </Card>
  );
}

function recebimentoInfo(row: CompraRow) {
  if (!row.recebidoPor && !row.recebidoEm && row.recebimentoOk === null) return <span>-</span>;
  return (
    <span className="inline-flex flex-col gap-0.5">
      <span>{row.recebidoPor || "Recebedor nao informado"}</span>
      <span className="text-xs text-[var(--muted-foreground)]">{formatDateTime(row.recebidoEm)}</span>
      <span className={row.recebimentoOk ? "text-xs text-emerald-700 dark:text-emerald-300" : "text-xs text-amber-700 dark:text-amber-300"}>
        {row.recebimentoOk === null ? "Conferencia pendente" : row.recebimentoOk ? "Tudo ok" : "Com pendencia"}
      </span>
    </span>
  );
}
function boletoInfo(row: CompraRow) {
  if (row.formaPagamento !== FormaPagamento.BOLETO || !row.proximoVencimentoBoleto) return <span>-</span>;
  const due = new Date(row.proximoVencimentoBoleto);
  const now = new Date();
  const urgent = isBefore(due, now);
  const warning = due <= addDays(now, row.avisoDiasAntes);

  return (
    <span className={`inline-flex flex-col gap-0.5 ${urgent ? "font-semibold text-red-600" : warning ? "font-semibold text-amber-700" : ""}`}>
      <span className="inline-flex items-center gap-1.5">
      {urgent ? <AlertTriangle className="h-3.5 w-3.5 text-red-600" /> : null}
      {formatDate(due)}
      </span>
      {row.recorrente ? <span className="text-xs text-[var(--muted-foreground)]">proximo vencimento</span> : null}
    </span>
  );
}

function recorrenciaInfo(row: CompraRow) {
  if (!row.recorrente) return <span>-</span>;
  return (
    <span className="inline-flex flex-col gap-0.5">
      <span>{frequenciaRecorrenciaLabels[row.frequenciaRecorrencia]}</span>
      <span className="text-xs text-[var(--muted-foreground)]">aviso {row.avisoDiasAntes} dia(s) antes</span>
    </span>
  );
}

const statusColors: Record<StatusCompra, string> = {
  PENDENTE: "text-amber-700 hover:bg-amber-100 dark:text-amber-300 dark:hover:bg-amber-900",
  PAGO: "text-emerald-700 hover:bg-emerald-100 dark:text-emerald-300 dark:hover:bg-emerald-900",
  CHEGOU: "text-green-700 hover:bg-green-100 dark:text-green-300 dark:hover:bg-green-900",
  CANCELADO: "text-red-700 hover:bg-red-100 dark:text-red-300 dark:hover:bg-red-900",
};

function StatusDropdown({
  row,
  updating,
  onChangeStatus,
}: {
  row: CompraRow;
  updating: boolean;
  onChangeStatus: (row: CompraRow, status: StatusCompra) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [open]);

  return (
    <div ref={ref} className="relative inline-block">
      <button
        type="button"
        disabled={updating}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-1 rounded-md transition-opacity disabled:opacity-50"
        title="Clique para alterar o status"
      >
        <CompraStatusBadge status={row.status} />
        <ChevronDown className="h-3 w-3 text-[var(--muted-foreground)]" />
      </button>
      {open && (
        <div className="absolute left-0 top-8 z-50 min-w-36 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-slate-700 dark:bg-slate-900">
          {Object.values(StatusCompra).map((s) => (
            <button
              key={s}
              type="button"
              disabled={s === row.status}
              onClick={() => { setOpen(false); onChangeStatus(row, s); }}
              className={`w-full rounded-lg px-3 py-1.5 text-left text-sm font-medium transition-colors disabled:cursor-default disabled:opacity-40 ${statusColors[s]}`}
            >
              {compraStatusLabels[s]}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function statusPrazo(row: CompraRow) {
  if (!row.prazoEntrega) return <span>-</span>;
  const atrasado = row.status === StatusCompra.PENDENTE && isBefore(new Date(row.prazoEntrega), new Date());

  return (
    <span className={`inline-flex items-center gap-1.5 ${atrasado ? "font-semibold text-red-600" : ""}`}>
      {atrasado ? <AlertTriangle className="h-3.5 w-3.5 text-red-600" /> : null}
      {formatDate(row.prazoEntrega)}
    </span>
  );
}
