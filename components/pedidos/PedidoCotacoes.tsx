"use client";

import { FormaPagamento } from "@prisma/client";
import { CheckCircle2, Pencil, Plus, Trash2, Trophy } from "lucide-react";
import { useMemo, useState } from "react";

import { chamarApiPedido } from "@/components/pedidos/api";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { formaPagamentoLabels } from "@/lib/labels";
import { calcularTotaisPedido } from "@/lib/pedidos/regras";
import { cn, formatCurrency } from "@/lib/utils";
import type { PedidoCotacaoView, PedidoDetalhe } from "@/types";

type Opcao = { id: string; nome: string };

type CotacaoForm = {
  fornecedorId: string;
  formaPagamento: string;
  prazoEntregaDias: string;
  frete: string;
  descontoValor: string;
  observacoes: string;
  precos: Record<string, string>;
};

function formVazio(pedido: PedidoDetalhe): CotacaoForm {
  return {
    fornecedorId: "",
    formaPagamento: "",
    prazoEntregaDias: "",
    frete: "",
    descontoValor: "",
    observacoes: "",
    precos: Object.fromEntries(pedido.itens.map((item) => [item.id, ""])),
  };
}

function formDaCotacao(pedido: PedidoDetalhe, cotacao: PedidoCotacaoView): CotacaoForm {
  const precos = new Map(cotacao.itens.map((item) => [item.pedidoItemId, item.valorUnitario]));
  return {
    fornecedorId: cotacao.fornecedorId,
    formaPagamento: cotacao.formaPagamento ?? "",
    prazoEntregaDias: cotacao.prazoEntregaDias === null ? "" : String(cotacao.prazoEntregaDias),
    frete: cotacao.frete ? String(cotacao.frete) : "",
    descontoValor: cotacao.descontoValor ? String(cotacao.descontoValor) : "",
    observacoes: cotacao.observacoes ?? "",
    precos: Object.fromEntries(pedido.itens.map((item) => [item.id, precos.has(item.id) ? String(precos.get(item.id)) : ""])),
  };
}

export function PedidoCotacoes({
  pedido,
  fornecedores,
  podeEditar,
  onChange,
}: {
  pedido: PedidoDetalhe;
  fornecedores: Opcao[];
  podeEditar: boolean;
  onChange: () => void;
}) {
  const [editando, setEditando] = useState<{ id: string | null; form: CotacaoForm } | null>(null);
  const [excluindo, setExcluindo] = useState<PedidoCotacaoView | null>(null);
  const [salvando, setSalvando] = useState(false);

  const menorTotal = useMemo(() => {
    const completas = pedido.cotacoes.filter((cotacao) => cotacao.itens.length === pedido.itens.length);
    return completas.length > 1 ? Math.min(...completas.map((cotacao) => cotacao.total)) : null;
  }, [pedido.cotacoes, pedido.itens.length]);

  const totaisForm = editando
    ? calcularTotaisPedido({
        itens: pedido.itens.map((item) => ({ quantidade: item.quantidade, valorUnitario: editando.form.precos[item.id] })),
        frete: editando.form.frete,
        descontoValor: editando.form.descontoValor,
      })
    : null;

  function atualizar(campo: keyof Omit<CotacaoForm, "precos">, valor: string) {
    setEditando((state) => (state ? { ...state, form: { ...state.form, [campo]: valor } } : state));
  }

  async function salvar() {
    if (!editando) return;
    setSalvando(true);
    const { form } = editando;
    const body = {
      fornecedorId: form.fornecedorId,
      formaPagamento: form.formaPagamento,
      prazoEntregaDias: form.prazoEntregaDias,
      frete: form.frete,
      descontoValor: form.descontoValor,
      observacoes: form.observacoes,
      itens: pedido.itens.map((item) => ({ pedidoItemId: item.id, valorUnitario: form.precos[item.id] })),
    };
    const result = editando.id
      ? await chamarApiPedido(`/api/pedidos/${pedido.id}/cotacoes/${editando.id}`, "PUT", body)
      : await chamarApiPedido(`/api/pedidos/${pedido.id}/cotacoes`, "POST", body);
    setSalvando(false);
    if (result) {
      setEditando(null);
      onChange();
    }
  }

  async function selecionar(cotacao: PedidoCotacaoView) {
    const result = await chamarApiPedido(`/api/pedidos/${pedido.id}/cotacoes/${cotacao.id}/selecionar`, "POST");
    if (result) onChange();
  }

  async function excluir() {
    if (!excluindo) return;
    const result = await chamarApiPedido(`/api/pedidos/${pedido.id}/cotacoes/${excluindo.id}`, "DELETE");
    setExcluindo(null);
    if (result) onChange();
  }

  const precosPreenchidos = editando ? pedido.itens.every((item) => editando.form.precos[item.id]?.trim()) : false;

  return (
    <Card className="hover:translate-y-0">
      <CardHeader className="flex flex-row items-center justify-between gap-3">
        <div>
          <CardTitle>Cotações</CardTitle>
          <p className="mt-1 text-sm text-[var(--muted-foreground)]">Registre os orçamentos dos fornecedores e escolha o melhor.</p>
        </div>
        {podeEditar ? (
          <Button type="button" size="sm" onClick={() => setEditando({ id: null, form: formVazio(pedido) })}>
            <Plus className="mr-1.5 h-4 w-4" />
            Nova cotação
          </Button>
        ) : null}
      </CardHeader>
      <CardContent>
        {pedido.cotacoes.length ? (
          <div className="grid gap-3 md:grid-cols-2">
            {pedido.cotacoes.map((cotacao) => {
              const incompleta = cotacao.itens.length !== pedido.itens.length;
              return (
                <div
                  key={cotacao.id}
                  className={cn(
                    "rounded-[22px] border p-4",
                    cotacao.selecionada ? "border-emerald-400 bg-emerald-50/60 dark:border-emerald-400/40 dark:bg-emerald-500/10" : "border-[var(--border)]/70",
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{cotacao.fornecedorNome}</p>
                      <p className="text-xl font-semibold">{formatCurrency(cotacao.total)}</p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      {cotacao.selecionada ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2 py-0.5 text-xs font-semibold text-white">
                          <CheckCircle2 className="h-3 w-3" />
                          Escolhida
                        </span>
                      ) : null}
                      {menorTotal !== null && cotacao.total === menorTotal ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900 dark:bg-amber-500/20 dark:text-amber-100">
                          <Trophy className="h-3 w-3" />
                          Menor preço
                        </span>
                      ) : null}
                    </div>
                  </div>
                  <dl className="mt-2 space-y-0.5 text-sm text-[var(--muted-foreground)]">
                    <p>{cotacao.formaPagamento ? formaPagamentoLabels[cotacao.formaPagamento] : "Pagamento não informado"}</p>
                    <p>{cotacao.prazoEntregaDias === null ? "Prazo não informado" : `Entrega em ${cotacao.prazoEntregaDias} dia(s)`}</p>
                    {cotacao.frete ? <p>Frete {formatCurrency(cotacao.frete)}</p> : null}
                    {cotacao.descontoValor ? <p>Desconto {formatCurrency(cotacao.descontoValor)}</p> : null}
                    {incompleta ? <p className="text-amber-700 dark:text-amber-300">Itens do pedido mudaram: revise os valores.</p> : null}
                    {cotacao.observacoes ? <p className="whitespace-pre-line">{cotacao.observacoes}</p> : null}
                  </dl>
                  {podeEditar ? (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {!cotacao.selecionada ? (
                        <Button type="button" size="sm" disabled={incompleta} onClick={() => void selecionar(cotacao)}>
                          Usar esta cotação
                        </Button>
                      ) : null}
                      <Button type="button" size="sm" variant="outline" onClick={() => setEditando({ id: cotacao.id, form: formDaCotacao(pedido, cotacao) })}>
                        <Pencil className="mr-1 h-3.5 w-3.5" />
                        Editar
                      </Button>
                      <Button type="button" size="sm" variant="ghost" onClick={() => setExcluindo(cotacao)}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-sm text-[var(--muted-foreground)]">
            Nenhuma cotação registrada. {podeEditar ? "Você também pode preencher os valores direto nos itens, sem cotação." : ""}
          </p>
        )}
      </CardContent>

      <Dialog open={!!editando} onClose={() => setEditando(null)} title={editando?.id ? "Editar cotação" : "Nova cotação"} description="Valores informados pelo fornecedor para os itens deste pedido.">
        {editando ? (
          <div className="space-y-4">
            <div>
              <Label required>Fornecedor</Label>
              <Select value={editando.form.fornecedorId} onChange={(event) => atualizar("fornecedorId", event.target.value)}>
                <option value="">Selecione</option>
                {fornecedores.map((fornecedor) => (
                  <option key={fornecedor.id} value={fornecedor.id}>
                    {fornecedor.nome}
                  </option>
                ))}
              </Select>
              {!fornecedores.length ? <p className="mt-1 text-xs text-[var(--muted-foreground)]">Cadastre o fornecedor em Fornecedores primeiro.</p> : null}
            </div>
            <div className="space-y-2">
              <Label required>Valor unitário por item</Label>
              {pedido.itens.map((item, index) => (
                <div key={item.id} className="grid grid-cols-[1fr_7.5rem] items-center gap-2 text-sm">
                  <span className="min-w-0">
                    <span className="text-[var(--muted-foreground)]">{index + 1}.</span> {item.quantidade} {item.unidade} · {item.descricao}
                  </span>
                  <Input
                    inputMode="decimal"
                    className="h-10"
                    placeholder="0,00"
                    aria-label={`Valor unitário de ${item.descricao}`}
                    value={editando.form.precos[item.id] ?? ""}
                    onChange={(event) =>
                      setEditando((state) => (state ? { ...state, form: { ...state.form, precos: { ...state.form.precos, [item.id]: event.target.value } } } : state))
                    }
                  />
                </div>
              ))}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label>Forma de pagamento</Label>
                <Select value={editando.form.formaPagamento} onChange={(event) => atualizar("formaPagamento", event.target.value)}>
                  <option value="">Não informada</option>
                  {Object.values(FormaPagamento).map((forma) => (
                    <option key={forma} value={forma}>
                      {formaPagamentoLabels[forma]}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label>Prazo de entrega (dias)</Label>
                <Input type="number" min={0} value={editando.form.prazoEntregaDias} onChange={(event) => atualizar("prazoEntregaDias", event.target.value)} />
              </div>
              <div>
                <Label>Frete</Label>
                <Input inputMode="decimal" placeholder="0,00" value={editando.form.frete} onChange={(event) => atualizar("frete", event.target.value)} />
              </div>
              <div>
                <Label>Desconto (R$)</Label>
                <Input inputMode="decimal" placeholder="0,00" value={editando.form.descontoValor} onChange={(event) => atualizar("descontoValor", event.target.value)} />
              </div>
            </div>
            <div>
              <Label>Observações</Label>
              <Textarea className="min-h-20" value={editando.form.observacoes} onChange={(event) => atualizar("observacoes", event.target.value)} />
            </div>
            {totaisForm ? (
              <p className="text-right text-sm">
                Bruto {formatCurrency(totaisForm.bruto)} · <span className="font-semibold">Total {formatCurrency(totaisForm.liquido)}</span>
              </p>
            ) : null}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setEditando(null)}>
                Cancelar
              </Button>
              <Button type="button" disabled={salvando || !editando.form.fornecedorId || !precosPreenchidos} onClick={() => void salvar()}>
                {salvando ? "Salvando..." : "Salvar cotação"}
              </Button>
            </div>
          </div>
        ) : null}
      </Dialog>

      <ConfirmDialog
        open={!!excluindo}
        onClose={() => setExcluindo(null)}
        title="Excluir cotação"
        description={`A cotação de ${excluindo?.fornecedorNome ?? ""} será removida.`}
        onConfirm={() => void excluir()}
      />
    </Card>
  );
}
