"use client";

import { FormaPagamento, PrioridadeManutencao, StatusCompra, StatusManutencao, StatusOrcamento, TipoOrcamento } from "@prisma/client";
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
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { formaPagamentoLabels, manutencaoStatusLabels, prioridadeManutencaoLabels } from "@/lib/data";
import { formatCurrency, formatCurrencyInput, formatDate, parseCurrencyInput } from "@/lib/utils";
import type { OrcamentoRow } from "@/types";

type StatusPayload = {
  aprovadoPorId: string;
  compraNome: string;
  compraFornecedorId: string;
  compraDataCompra: string;
  compraPrazoEntrega: string;
  compraStatus: StatusCompra;
  compraFormaPagamento: FormaPagamento;
  compraVencimentoBoleto: string;
  compraValor: string;
  manutencaoTitulo: string;
  manutencaoEquipamento: string;
  manutencaoLocal: string;
  manutencaoResponsavel: string;
  manutencaoStatus: StatusManutencao;
  manutencaoPrioridade: PrioridadeManutencao;
  manutencaoPrevisaoConclusao: string;
  manutencaoDescricao: string;
};

export function OrcamentoTable({
  orcamentos,
  fornecedores,
  usuarios,
}: {
  orcamentos: OrcamentoRow[];
  fornecedores: { id: string; nome: string }[];
  usuarios: { id: string; nome: string }[];
}) {
  const router = useRouter();
  const [view, setView] = useState<"table" | "kanban">("table");
  const [deleting, setDeleting] = useState<string | null>(null);
  const [statusDialog, setStatusDialog] = useState<{ orcamento: OrcamentoRow; status: StatusOrcamento } | null>(null);
  const [statusPayload, setStatusPayload] = useState<StatusPayload>({
    aprovadoPorId: "",
    compraNome: "",
    compraFornecedorId: "",
    compraDataCompra: new Date().toISOString().slice(0, 10),
    compraPrazoEntrega: "",
    compraStatus: StatusCompra.PENDENTE,
    compraFormaPagamento: FormaPagamento.PIX,
    compraVencimentoBoleto: "",
    compraValor: "",
    manutencaoTitulo: "",
    manutencaoEquipamento: "",
    manutencaoLocal: "",
    manutencaoResponsavel: "",
    manutencaoStatus: StatusManutencao.ABERTA,
    manutencaoPrioridade: PrioridadeManutencao.MEDIA,
    manutencaoPrevisaoConclusao: "",
    manutencaoDescricao: "",
  });
  const [filters, setFilters] = useState({
    search: "",
    status: "",
    formaPagamento: "",
    dataInicio: "",
    dataFim: "",
  });

  const filtered = useMemo(() => {
    return orcamentos.filter((orcamento) => {
      if (filters.search && !orcamento.nome.toLowerCase().includes(filters.search.toLowerCase())) return false;
      if (filters.status && orcamento.status !== filters.status) return false;
      if (filters.formaPagamento && orcamento.formaPagamento !== filters.formaPagamento) return false;
      if (filters.dataInicio && new Date(orcamento.dataOrcamento) < new Date(filters.dataInicio)) return false;
      if (filters.dataFim && new Date(orcamento.dataOrcamento) > new Date(filters.dataFim)) return false;
      return true;
    });
  }, [filters, orcamentos]);

  const total = filtered.reduce((acc, item) => acc + item.valor, 0);
  const aprovados = filtered.filter((item) => item.status === "APROVADO" || item.status === "EM_EXECUCAO" || item.status === "CONCLUIDO").length;
  const aguardando = filtered.filter((item) => item.status === "AGUARDANDO_RETORNO").length;
  const ticket = filtered.length ? total / filtered.length : 0;

  async function remove(id: string) {
    const response = await fetch(`/api/orcamentos/${id}`, { method: "DELETE" });
    if (!response.ok) {
      toast.error("Nao foi possivel excluir o orcamento.");
      return;
    }
    toast.success("Orcamento excluido.");
    setDeleting(null);
    router.refresh();
  }

  function isApprovedStatus(status: StatusOrcamento) {
    return status === StatusOrcamento.APROVADO || status === StatusOrcamento.EM_EXECUCAO || status === StatusOrcamento.CONCLUIDO;
  }

  async function updateStatus(orcamento: OrcamentoRow, status: StatusOrcamento, payload: Record<string, unknown> = {}) {
    const response = await fetch(`/api/orcamentos/${orcamento.id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, ...payload }),
    });

    if (!response.ok) {
      toast.error("Nao foi possivel atualizar o status.");
      return;
    }

    toast.success("Status atualizado.");
    setStatusDialog(null);
    router.refresh();
  }

  function handleStatusChange(orcamento: OrcamentoRow, status: StatusOrcamento) {
    if (isApprovedStatus(status)) {
      setStatusPayload({
        aprovadoPorId: "",
        compraNome: orcamento.nome,
        compraFornecedorId: "",
        compraDataCompra: new Date().toISOString().slice(0, 10),
        compraPrazoEntrega: "",
        compraStatus: StatusCompra.PENDENTE,
        compraFormaPagamento: orcamento.formaPagamento,
        compraVencimentoBoleto: "",
        compraValor: String(orcamento.valor),
        manutencaoTitulo: orcamento.nome,
        manutencaoEquipamento: "",
        manutencaoLocal: "",
        manutencaoResponsavel: "",
        manutencaoStatus: StatusManutencao.ABERTA,
        manutencaoPrioridade: PrioridadeManutencao.MEDIA,
        manutencaoPrevisaoConclusao: "",
        manutencaoDescricao: orcamento.oQueEstaIncluso ?? "",
      });
      setStatusDialog({ orcamento, status });
      return;
    }

    void updateStatus(orcamento, status);
  }

  const exportRows = filtered.map((item) => ({
    Orcamento: item.nome,
    Data: formatDate(item.dataOrcamento),
    Status: item.status,
    Valor: formatCurrency(item.valor),
    "Forma de pagamento": formaPagamentoLabels[item.formaPagamento],
    Garantia: item.temGarantia ? "Sim" : "Nao",
    "Prazo garantia": item.prazoGarantiaDias ?? "",
  }));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        <ResumoCard label="Propostas filtradas" value={filtered.length} helper="volume no pipeline atual" />
        <ResumoCard label="Total potencial" value={formatCurrency(total)} helper="soma dos valores visiveis" />
        <ResumoCard label="Aprovados" value={String(aprovados)} helper="prontos para execucao ou ativos" />
        <ResumoCard label="Ticket medio" value={formatCurrency(ticket)} helper={aguardando ? `${aguardando} aguardando retorno` : "sem pendencia de retorno"} />
      </div>

      <Card>
        <CardContent className="space-y-4 p-4">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <OrcamentoFilters filters={filters} onChange={setFilters} />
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
            { key: "nome", title: "Orcamento", sortable: true, render: (row) => row.nome, sortValue: (row) => row.nome },
            { key: "data", title: "Data", sortable: true, render: (row) => formatDate(row.dataOrcamento), sortValue: (row) => new Date(row.dataOrcamento) },
            {
              key: "status",
              title: "Status",
              sortable: true,
              render: (row) => (
                <Select className="h-10 min-w-44" value={row.status} onChange={(event) => handleStatusChange(row, event.target.value as StatusOrcamento)}>
                  {Object.values(StatusOrcamento).map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </Select>
              ),
              sortValue: (row) => row.status,
            },
            { key: "forma", title: "Pagamento", sortable: true, render: (row) => formaPagamentoLabels[row.formaPagamento], sortValue: (row) => row.formaPagamento },
            { key: "valor", title: "Valor", sortable: true, render: (row) => formatCurrency(row.valor), sortValue: (row) => row.valor },
            { key: "aprovadoPor", title: "Aprovado por", sortable: true, render: (row) => row.aprovadoPorNome ?? "-", sortValue: (row) => row.aprovadoPorNome ?? "" },
            {
              key: "acoes",
              title: "Acoes",
              render: (row) => (
                <div className="inline-flex gap-2 rounded-2xl border border-slate-200/70 bg-gray-50/50 p-1 dark:border-white/8 dark:bg-white/4">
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
          emptyMessage="Nenhum orcamento encontrado."
          mobileCard={(row) => (
            <Card className="p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-medium">{row.nome}</p>
                  <p className="text-sm text-[var(--muted-foreground)]">{formatDate(row.dataOrcamento)}</p>
                </div>
                <OrcamentoStatusBadge status={row.status} />
              </div>
              <div className="mt-3 space-y-1 text-sm">
                <p>{formaPagamentoLabels[row.formaPagamento]}</p>
                <p className="font-medium">{formatCurrency(row.valor)}</p>
              </div>
              <div className="mt-3 flex gap-2 border-t border-[var(--border)]/40 pt-3">
                <Link href={`/orcamentos/${row.id}`} className="flex-1">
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
      )}

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title="Excluir orcamento"
        description="Esta acao nao pode ser desfeita."
        onConfirm={() => deleting && void remove(deleting)}
      />
      <Dialog open={!!statusDialog} onClose={() => setStatusDialog(null)} title="Atualizar status do orçamento">
        {statusDialog ? (
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              void updateStatus(statusDialog.orcamento, statusDialog.status, statusPayload);
            }}
          >
            <div>
              <Label required>Aprovado por</Label>
              <Select value={statusPayload.aprovadoPorId} onChange={(event) => setStatusPayload((state) => ({ ...state, aprovadoPorId: event.target.value }))}>
                <option value="">Selecione</option>
                {usuarios.map((usuario) => (
                  <option key={usuario.id} value={usuario.id}>
                    {usuario.nome}
                  </option>
                ))}
              </Select>
            </div>
            {statusDialog.orcamento.tipo === TipoOrcamento.COMPRA ? (
              <div className="grid gap-3 md:grid-cols-2">
                <div className="md:col-span-2">
                  <Label required>Nome da compra</Label>
                  <Input value={statusPayload.compraNome} onChange={(event) => setStatusPayload((state) => ({ ...state, compraNome: event.target.value }))} />
                </div>
                <div className="md:col-span-2">
                  <Label required>Fornecedor</Label>
                  <Select value={statusPayload.compraFornecedorId} onChange={(event) => setStatusPayload((state) => ({ ...state, compraFornecedorId: event.target.value }))}>
                    <option value="">Selecione</option>
                    {fornecedores.map((fornecedor) => (
                      <option key={fornecedor.id} value={fornecedor.id}>
                        {fornecedor.nome}
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <Label required>Data da compra</Label>
                  <Input type="date" value={statusPayload.compraDataCompra} onChange={(event) => setStatusPayload((state) => ({ ...state, compraDataCompra: event.target.value }))} />
                </div>
                <div>
                  <Label>Prazo de entrega</Label>
                  <Input type="date" value={statusPayload.compraPrazoEntrega} onChange={(event) => setStatusPayload((state) => ({ ...state, compraPrazoEntrega: event.target.value }))} />
                </div>
                <div>
                  <Label required>Status da compra</Label>
                  <Select value={statusPayload.compraStatus} onChange={(event) => setStatusPayload((state) => ({ ...state, compraStatus: event.target.value as StatusCompra }))}>
                    {Object.values(StatusCompra).map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <Label required>Forma de pagamento</Label>
                  <Select value={statusPayload.compraFormaPagamento} onChange={(event) => setStatusPayload((state) => ({ ...state, compraFormaPagamento: event.target.value as FormaPagamento }))}>
                    {Object.values(FormaPagamento).map((forma) => (
                      <option key={forma} value={forma}>
                        {formaPagamentoLabels[forma]}
                      </option>
                    ))}
                  </Select>
                </div>
                {statusPayload.compraFormaPagamento === FormaPagamento.BOLETO ? (
                  <div>
                    <Label required>Vencimento do boleto</Label>
                    <Input type="date" value={statusPayload.compraVencimentoBoleto} onChange={(event) => setStatusPayload((state) => ({ ...state, compraVencimentoBoleto: event.target.value }))} />
                  </div>
                ) : null}
                <div>
                  <Label required>Valor da compra</Label>
                  <Input
                    inputMode="decimal"
                    value={statusPayload.compraValor}
                    onChange={(event) => setStatusPayload((state) => ({ ...state, compraValor: parseCurrencyInput(event.target.value) }))}
                    onBlur={() => setStatusPayload((state) => ({ ...state, compraValor: formatCurrencyInput(state.compraValor) }))}
                    placeholder="0,00"
                  />
                </div>
              </div>
            ) : null}
            {statusDialog.orcamento.tipo === TipoOrcamento.MANUTENCAO ? (
              <div className="grid gap-3 md:grid-cols-2">
                <div className="md:col-span-2">
                  <Label required>Titulo da manutencao</Label>
                  <Input value={statusPayload.manutencaoTitulo} onChange={(event) => setStatusPayload((state) => ({ ...state, manutencaoTitulo: event.target.value }))} />
                </div>
                <div>
                  <Label required>Equipamento</Label>
                  <Input value={statusPayload.manutencaoEquipamento} onChange={(event) => setStatusPayload((state) => ({ ...state, manutencaoEquipamento: event.target.value }))} />
                </div>
                <div>
                  <Label>Local</Label>
                  <Input value={statusPayload.manutencaoLocal} onChange={(event) => setStatusPayload((state) => ({ ...state, manutencaoLocal: event.target.value }))} />
                </div>
                <div>
                  <Label>Responsavel</Label>
                  <Input value={statusPayload.manutencaoResponsavel} onChange={(event) => setStatusPayload((state) => ({ ...state, manutencaoResponsavel: event.target.value }))} />
                </div>
                <div>
                  <Label required>Status da manutencao</Label>
                  <Select value={statusPayload.manutencaoStatus} onChange={(event) => setStatusPayload((state) => ({ ...state, manutencaoStatus: event.target.value as StatusManutencao }))}>
                    {Object.values(StatusManutencao).map((option) => (
                      <option key={option} value={option}>
                        {manutencaoStatusLabels[option]}
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <Label required>Prioridade</Label>
                  <Select value={statusPayload.manutencaoPrioridade} onChange={(event) => setStatusPayload((state) => ({ ...state, manutencaoPrioridade: event.target.value as PrioridadeManutencao }))}>
                    {Object.values(PrioridadeManutencao).map((option) => (
                      <option key={option} value={option}>
                        {prioridadeManutencaoLabels[option]}
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <Label>Previsao de conclusao</Label>
                  <Input type="date" value={statusPayload.manutencaoPrevisaoConclusao} onChange={(event) => setStatusPayload((state) => ({ ...state, manutencaoPrevisaoConclusao: event.target.value }))} />
                </div>
                <div className="md:col-span-2">
                  <Label>Descricao</Label>
                  <Input value={statusPayload.manutencaoDescricao} onChange={(event) => setStatusPayload((state) => ({ ...state, manutencaoDescricao: event.target.value }))} />
                </div>
              </div>
            ) : null}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setStatusDialog(null)}>
                Cancelar
              </Button>
              <Button type="submit">Salvar status</Button>
            </div>
          </form>
        ) : null}
      </Dialog>
    </div>
  );
}

function ResumoCard({
  label,
  value,
  helper,
}: {
  label: string;
  value: string | number;
  helper: string;
}) {
  return (
    <Card className="border-white/35 bg-white/30 dark:border-white/8 dark:bg-white/4">
      <CardContent className="p-4 md:p-5">
        <p className="text-xs text-[var(--muted-foreground)] md:text-sm">{label}</p>
        <p className="mt-1.5 truncate text-2xl font-semibold md:mt-2 md:text-3xl">{value}</p>
        <p className="mt-1 hidden text-xs text-[var(--muted-foreground)] sm:block">{helper}</p>
      </CardContent>
    </Card>
  );
}
