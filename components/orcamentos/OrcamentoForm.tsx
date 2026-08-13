"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { FormaPagamento, StatusCompra, StatusOrcamento, TipoOrcamento } from "@prisma/client";
import { useRouter } from "next/navigation";
import { useEffect, useMemo } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { formaPagamentoLabels, orcamentoStatusLabels } from "@/lib/data";
import { formatCurrency, formatCurrencyInput, parseCurrencyInput } from "@/lib/utils";
import { orcamentoSchema, type OrcamentoInput } from "@/lib/validations/orcamento";

export function OrcamentoForm({
  fornecedores,
  usuarios,
  orcamento,
  tipoDefault = TipoOrcamento.COMPRA,
  redirectPath,
}: {
  fornecedores: { id: string; nome: string }[];
  usuarios: { id: string; nome: string }[];
  orcamento?: Partial<OrcamentoInput> & { id: string };
  tipoDefault?: TipoOrcamento;
  redirectPath?: string;
}) {
  const router = useRouter();
  const form = useForm<OrcamentoInput>({
    resolver: zodResolver(orcamentoSchema) as never,
    mode: "onChange",
    defaultValues: {
      nome: orcamento?.nome ?? "",
      tipo: orcamento?.tipo ?? tipoDefault,
      valor: orcamento?.valor ?? "",
      frete: orcamento?.frete ?? "0.00",
      itens: orcamento?.itens?.length
        ? orcamento.itens
        : tipoDefault === TipoOrcamento.COMPRA
          ? [{ produto: "", fabricante: "", quantidade: 1, valorUnitario: "0.00" }]
          : [],
      formaPagamento: orcamento?.formaPagamento ?? FormaPagamento.PIX,
      temGarantia: orcamento?.temGarantia ?? false,
      prazoGarantiaDias: orcamento?.prazoGarantiaDias ?? null,
      prazoIniciarDias: orcamento?.prazoIniciarDias ?? null,
      prazoEntregarDias: orcamento?.prazoEntregarDias ?? null,
      oQueEstaIncluso: orcamento?.oQueEstaIncluso ?? "",
      status: orcamento?.status ?? StatusOrcamento.EM_ANALISE,
      aprovadoPorId: orcamento?.aprovadoPorId ?? "",
      observacoes: orcamento?.observacoes ?? "",
      compraNome: orcamento?.compraNome ?? orcamento?.nome ?? "",
      compraFornecedorId: orcamento?.compraFornecedorId ?? "",
      compraDataCompra: orcamento?.compraDataCompra ?? new Date().toISOString().slice(0, 10),
      compraPrazoEntrega: orcamento?.compraPrazoEntrega ?? "",
      compraStatus: orcamento?.compraStatus ?? StatusCompra.PENDENTE,
      compraFormaPagamento: orcamento?.compraFormaPagamento ?? orcamento?.formaPagamento ?? FormaPagamento.PIX,
      compraVencimentoBoleto: orcamento?.compraVencimentoBoleto ?? "",
      compraValor: orcamento?.compraValor ?? orcamento?.valor ?? "",
    },
  });
  const itensFieldArray = useFieldArray({
    control: form.control,
    name: "itens",
  });

  const temGarantia = form.watch("temGarantia");
  const status = form.watch("status");
  const tipoOrcamento = form.watch("tipo");
  const nomeOrcamento = form.watch("nome");
  const valorOrcamento = form.watch("valor");
  const itensOrcamento = form.watch("itens") ?? [];
  const freteOrcamento = form.watch("frete") ?? "0.00";
  const formaPagamentoOrcamento = form.watch("formaPagamento");
  const compraFormaPagamento = form.watch("compraFormaPagamento");
  const totalItens = itensOrcamento.reduce((total, item) => total + Number(item.quantidade || 0) * Number(item.valorUnitario || 0), 0);
  const totalOrcamento = totalItens + Number(freteOrcamento || 0);
  const precisaAprovador = useMemo(
    () =>
      status === StatusOrcamento.APROVADO ||
      status === StatusOrcamento.EM_EXECUCAO ||
      status === StatusOrcamento.CONCLUIDO,
    [status],
  );
  const precisaDadosCompra = precisaAprovador && tipoOrcamento === TipoOrcamento.COMPRA;

  useEffect(() => {
    if (tipoOrcamento === TipoOrcamento.COMPRA) {
      const total = totalOrcamento.toFixed(2);
      form.setValue("valor", total, { shouldValidate: true });
      form.setValue("compraValor", total, { shouldValidate: true });
    }
  }, [form, tipoOrcamento, totalOrcamento]);

  useEffect(() => {
    if (!precisaDadosCompra) return;
    if (!form.getValues("compraNome") && nomeOrcamento) {
      form.setValue("compraNome", nomeOrcamento, { shouldValidate: true });
    }
    if (!form.getValues("compraValor") && valorOrcamento) {
      form.setValue("compraValor", valorOrcamento, { shouldValidate: true });
    }
    if (!form.getValues("compraFormaPagamento") && formaPagamentoOrcamento) {
      form.setValue("compraFormaPagamento", formaPagamentoOrcamento, { shouldValidate: true });
    }
  }, [form, formaPagamentoOrcamento, nomeOrcamento, precisaDadosCompra, valorOrcamento]);

  async function onSubmit(values: OrcamentoInput) {
    const response = await fetch(orcamento ? `/api/orcamentos/${orcamento.id}` : "/api/orcamentos", {
      method: orcamento ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });

    if (!response.ok) {
      toast.error("Nao foi possivel salvar o orcamento.");
      return;
    }

    toast.success(orcamento ? "Orcamento atualizado." : "Orcamento criado.");
    router.push(redirectPath ?? (values.tipo === TipoOrcamento.MANUTENCAO ? "/orcamentos/manutencoes" : "/orcamentos/compras"));
    router.refresh();
  }

  function onInvalid(errors: unknown) {
    toast.error(firstErrorMessage(errors) ?? "Verifique os campos obrigatorios antes de salvar.");
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
          <div>
            <CardTitle>{orcamento ? "Editar orcamento" : "Novo orcamento"}</CardTitle>
            <p className="mt-2 text-sm text-[var(--muted-foreground)]">Monte a proposta com prazos, garantia, aprovacao e escopo claros para evitar retrabalho comercial.</p>
          </div>
          <div className="rounded-2xl border border-white/35 bg-white/25 px-4 py-3 text-sm text-[var(--muted-foreground)] dark:border-white/8 dark:bg-white/4">
            Fluxo recomendado: <strong className="text-[var(--foreground)]">Em analise → Aprovado → Em execucao</strong>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <form className="grid gap-4 md:grid-cols-2" onSubmit={form.handleSubmit(onSubmit, onInvalid)}>
          <input type="hidden" {...form.register("tipo")} />
          <div className="md:col-span-2">
            <Label required>Nome do orçamento</Label>
            <Input {...form.register("nome")} placeholder="Ex.: Reforma da recepção" />
            <Error message={form.formState.errors.nome?.message} />
          </div>
          {tipoOrcamento === TipoOrcamento.COMPRA ? (
            <div className="md:col-span-2 rounded-[16px] border border-white/30 bg-white/20 p-4 dark:border-white/10 dark:bg-white/5">
              <div className="mb-3 flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                <div>
                  <h3 className="font-semibold">Produtos do orcamento</h3>
                  <p className="mt-1 text-sm text-[var(--muted-foreground)]">Informe quantidade e valor unitario para calcular o total automaticamente.</p>
                </div>
                <Button type="button" variant="outline" onClick={() => itensFieldArray.append({ produto: "", fabricante: "", quantidade: 1, valorUnitario: "0.00" })}>
                  Adicionar produto
                </Button>
              </div>
              <div className="grid gap-3">
                {itensFieldArray.fields.map((field, index) => {
                  const item = itensOrcamento[index];
                  const valorTotal = Number(item?.quantidade || 0) * Number(item?.valorUnitario || 0);
                  return (
                    <div key={field.id} className="grid gap-3 rounded-[12px] border border-white/30 bg-white/30 p-3 dark:border-white/10 dark:bg-white/5 md:grid-cols-[1.3fr_1fr_0.5fr_0.75fr_0.75fr_auto] md:items-end">
                      <div>
                        <Label required>Produto</Label>
                        <Input {...form.register(`itens.${index}.produto` as const)} placeholder="Ex.: Cabo HDMI" />
                        <Error message={form.formState.errors.itens?.[index]?.produto?.message} />
                      </div>
                      <div>
                        <Label>Fabricante</Label>
                        <Input {...form.register(`itens.${index}.fabricante` as const)} placeholder="Ex.: Intel" />
                        <Error message={form.formState.errors.itens?.[index]?.fabricante?.message} />
                      </div>
                      <div>
                        <Label required>Quantidade</Label>
                        <Input type="number" min={1} {...form.register(`itens.${index}.quantidade` as const, { valueAsNumber: true })} />
                        <Error message={form.formState.errors.itens?.[index]?.quantidade?.message} />
                      </div>
                      <div>
                        <Label required>Valor unitario</Label>
                        <Input
                          inputMode="decimal"
                          value={item?.valorUnitario ?? ""}
                          onChange={(event) => form.setValue(`itens.${index}.valorUnitario` as const, parseCurrencyInput(event.target.value), { shouldValidate: true })}
                          onBlur={() => {
                            const v = form.getValues(`itens.${index}.valorUnitario` as const);
                            form.setValue(`itens.${index}.valorUnitario` as const, formatCurrencyInput(v ?? ""), { shouldValidate: true });
                          }}
                          placeholder="0,00"
                        />
                        <Error message={form.formState.errors.itens?.[index]?.valorUnitario?.message} />
                      </div>
                      <div>
                        <Label>Valor total</Label>
                        <Input value={formatCurrency(valorTotal)} readOnly />
                      </div>
                      <Button type="button" variant="ghost" onClick={() => itensFieldArray.remove(index)} disabled={itensFieldArray.fields.length === 1}>
                        Remover
                      </Button>
                    </div>
                  );
                })}
              </div>
              <Error message={form.formState.errors.itens?.message} />
              <div className="mt-4 grid gap-3 md:grid-cols-3">
                <div>
                  <Label>Frete</Label>
                  <Input
                    inputMode="decimal"
                    value={freteOrcamento}
                    onChange={(event) => form.setValue("frete", parseCurrencyInput(event.target.value) as OrcamentoInput["frete"], { shouldValidate: true })}
                    onBlur={() => {
                      const v = form.getValues("frete") ?? "";
                      form.setValue("frete", formatCurrencyInput(v) as OrcamentoInput["frete"], { shouldValidate: true });
                    }}
                    placeholder="0,00"
                  />
                </div>
                <div>
                  <Label>Total dos produtos</Label>
                  <Input value={formatCurrency(totalItens)} readOnly />
                </div>
                <div>
                  <Label>Total do orcamento</Label>
                  <Input value={formatCurrency(totalOrcamento)} readOnly />
                </div>
              </div>
            </div>
          ) : (
            <div>
              <Label required>Valor</Label>
              <Input
                inputMode="decimal"
                value={form.watch("valor")}
                onChange={(event) => form.setValue("valor", parseCurrencyInput(event.target.value) as OrcamentoInput["valor"], { shouldValidate: true })}
                onBlur={() => {
                  const v = form.getValues("valor") ?? "";
                  form.setValue("valor", formatCurrencyInput(v) as OrcamentoInput["valor"], { shouldValidate: true });
                }}
                placeholder="0,00"
              />
              <Error message={form.formState.errors.valor?.message} />
            </div>
          )}
          <div>
            <Label required>Forma de pagamento</Label>
            <Select {...form.register("formaPagamento")}>
              {Object.values(FormaPagamento).map((forma) => (
                <option key={forma} value={forma}>
                  {formaPagamentoLabels[forma]}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label>Tem garantia</Label>
            <div className="pt-2">
              <Switch checked={temGarantia} onCheckedChange={(checked) => form.setValue("temGarantia", checked as OrcamentoInput["temGarantia"], { shouldValidate: true })} />
            </div>
          </div>
          {temGarantia ? (
            <div>
              <Label required>Prazo de garantia (dias)</Label>
              <Input type="number" {...form.register("prazoGarantiaDias", { valueAsNumber: true })} />
              <Error message={form.formState.errors.prazoGarantiaDias?.message} />
            </div>
          ) : null}
          <div>
            <Label>Prazo para iniciar (dias)</Label>
            <Input type="number" {...form.register("prazoIniciarDias", { valueAsNumber: true })} />
            <Error message={form.formState.errors.prazoIniciarDias?.message} />
          </div>
          <div>
            <Label>Prazo para entregar (dias)</Label>
            <Input type="number" {...form.register("prazoEntregarDias", { valueAsNumber: true })} />
            <Error message={form.formState.errors.prazoEntregarDias?.message} />
          </div>
          <div className="md:col-span-2">
            <Label>O que esta incluso</Label>
            <Textarea {...form.register("oQueEstaIncluso")} />
            <p className="mt-1 text-xs text-[var(--muted-foreground)]">{(form.watch("oQueEstaIncluso") ?? "").length}/1500</p>
          </div>
          <div>
            <Label required>Status</Label>
            <Select {...form.register("status")}>
              {Object.values(StatusOrcamento).map((option) => (
                <option key={option} value={option}>
                  {orcamentoStatusLabels[option]}
                </option>
              ))}
            </Select>
          </div>
          {precisaAprovador ? (
            <div>
              <Label required>Aprovado por</Label>
              <Select {...form.register("aprovadoPorId")}>
                <option value="">Selecione</option>
                {usuarios.map((usuario) => (
                  <option key={usuario.id} value={usuario.id}>
                    {usuario.nome}
                  </option>
                ))}
              </Select>
              <Error message={form.formState.errors.aprovadoPorId?.message} />
            </div>
          ) : null}
          {precisaDadosCompra ? (
            <div className="md:col-span-2 rounded-[24px] border border-emerald-200 bg-emerald-50 p-4 shadow-sm dark:border-emerald-500/20 dark:bg-emerald-950/35">
              <div className="mb-4">
                <h3 className="font-semibold">Dados para gerar compra</h3>
                <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                  Ao salvar aprovado, estes dados criam ou atualizam automaticamente a compra vinculada.
                </p>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="md:col-span-2">
                  <Label required>Nome da compra</Label>
                  <Input {...form.register("compraNome")} />
                  <Error message={form.formState.errors.compraNome?.message} />
                </div>
                <div className="md:col-span-2">
                  <Label required>Fornecedor</Label>
                  <Select {...form.register("compraFornecedorId")}>
                    <option value="">Selecione</option>
                    {fornecedores.map((fornecedor) => (
                      <option key={fornecedor.id} value={fornecedor.id}>
                        {fornecedor.nome}
                      </option>
                    ))}
                  </Select>
                  <Error message={form.formState.errors.compraFornecedorId?.message} />
                </div>
                <div>
                  <Label required>Data da compra</Label>
                  <Input type="date" {...form.register("compraDataCompra")} />
                  <Error message={form.formState.errors.compraDataCompra?.message} />
                </div>
                <div>
                  <Label>Prazo de entrega</Label>
                  <Input type="date" {...form.register("compraPrazoEntrega")} />
                  <Error message={form.formState.errors.compraPrazoEntrega?.message} />
                </div>
                <div>
                  <Label required>Status da compra</Label>
                  <Select {...form.register("compraStatus")}>
                    {Object.values(StatusCompra).map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </Select>
                  <Error message={form.formState.errors.compraStatus?.message} />
                </div>
                <div>
                  <Label required>Forma de pagamento da compra</Label>
                  <Select {...form.register("compraFormaPagamento")}>
                    {Object.values(FormaPagamento).map((forma) => (
                      <option key={forma} value={forma}>
                        {formaPagamentoLabels[forma]}
                      </option>
                    ))}
                  </Select>
                  <Error message={form.formState.errors.compraFormaPagamento?.message} />
                </div>
                {compraFormaPagamento === FormaPagamento.BOLETO ? (
                  <div>
                    <Label required>Vencimento do boleto</Label>
                    <Input type="date" {...form.register("compraVencimentoBoleto")} />
                    <Error message={form.formState.errors.compraVencimentoBoleto?.message} />
                  </div>
                ) : null}
                <div>
                  <Label required>Valor da compra</Label>
                  <Input
                    inputMode="decimal"
                    value={form.watch("compraValor") ?? ""}
                    onChange={(event) => form.setValue("compraValor", parseCurrencyInput(event.target.value) as OrcamentoInput["compraValor"], { shouldValidate: true })}
                    onBlur={() => {
                      const v = form.getValues("compraValor") ?? "";
                      form.setValue("compraValor", formatCurrencyInput(v) as OrcamentoInput["compraValor"], { shouldValidate: true });
                    }}
                    placeholder="0,00"
                  />
                  <Error message={form.formState.errors.compraValor?.message} />
                </div>
              </div>
            </div>
          ) : null}
          <div className="md:col-span-2">
            <Label>Observacoes</Label>
            <Textarea {...form.register("observacoes")} />
          </div>
          <div className="md:col-span-2 flex justify-end">
            <Button type="submit" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting ? "Salvando..." : "Salvar orcamento"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

function Error({ message }: { message?: string }) {
  return message ? <p className="mt-1 text-xs text-red-500">{message}</p> : null;
}

function firstErrorMessage(value: unknown): string | undefined {
  if (!value || typeof value !== "object") return undefined;
  if ("message" in value && typeof value.message === "string") return value.message;
  for (const nested of Object.values(value)) {
    const message = firstErrorMessage(nested);
    if (message) return message;
  }
  return undefined;
}
