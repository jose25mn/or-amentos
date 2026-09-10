"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { FormaPagamento, FrequenciaRecorrencia, StatusCompra } from "@prisma/client";
import { Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { toast } from "sonner";

import { FornecedorForm } from "@/components/fornecedores/FornecedorForm";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { formaPagamentoLabels } from "@/lib/data";
import { frequenciaRecorrenciaLabels } from "@/lib/recorrencia";
import { formatCurrency, formatCurrencyInput, formatDatetimeLocal, formatDatetimeLocalMinute, parseCurrencyInput } from "@/lib/utils";
import { compraSchema, type CompraInput } from "@/lib/validations/compra";

export function CompraForm({
  fornecedores,
  compra,
  pedidoOrigem,
}: {
  fornecedores: { id: string; nome: string }[];
  compra?: Partial<CompraInput> & { id: string };
  pedidoOrigem?: { id: string; codigo: string } | null;
}) {
  const router = useRouter();
  const [openFornecedor, setOpenFornecedor] = useState(false);
  const form = useForm<CompraInput>({
    resolver: zodResolver(compraSchema) as never,
    mode: "onChange",
    defaultValues: {
      nome: compra?.nome ?? "",
      fornecedorId: compra?.fornecedorId ?? "",
      dataCompra: compra?.dataCompra ? formatDatetimeLocal(compra.dataCompra) : formatDatetimeLocal(new Date()),
      prazoEntrega: compra?.prazoEntrega ? formatDatetimeLocal(compra.prazoEntrega) : "",
      status: compra?.status ?? StatusCompra.PENDENTE,
      formaPagamento: compra?.formaPagamento ?? FormaPagamento.PIX,
      vencimentoBoleto: compra?.vencimentoBoleto ? formatDatetimeLocal(compra.vencimentoBoleto) : "",
      recorrente: compra?.recorrente ?? false,
      frequenciaRecorrencia: compra?.frequenciaRecorrencia ?? FrequenciaRecorrencia.MENSAL,
      avisoDiasAntes: compra?.avisoDiasAntes ?? 3,
      notificarEmail: compra?.notificarEmail ?? true,
      notificarWhatsapp: compra?.notificarWhatsapp ?? false,
      whatsappDestino: compra?.whatsappDestino ?? "",
      valor: compra?.valor ?? "",
      frete: compra?.frete ?? "0.00",
      desconto: compra?.desconto ?? "0.00",
      itens: compra?.itens?.length ? compra.itens : [{ produto: "", fabricante: "", quantidade: 1, valorUnitario: "0.00" }],
      recebidoPor: compra?.recebidoPor ?? "",
      recebidoEm: compra?.recebidoEm ? formatDatetimeLocalMinute(compra.recebidoEm) : "",
      recebimentoOk: compra?.recebimentoOk ?? undefined,
      notaFiscal: compra?.notaFiscal ?? "",
      numeroRnc: compra?.numeroRnc ?? "",
      observacoes: compra?.observacoes ?? "",
    },
  });
  const itensFieldArray = useFieldArray({
    control: form.control,
    name: "itens",
  });

  const formaPagamento = form.watch("formaPagamento");
  const recorrente = form.watch("recorrente");
  const notificarWhatsapp = form.watch("notificarWhatsapp");
  const itensCompra = form.watch("itens") ?? [];
  const freteCompra = form.watch("frete") ?? "0.00";
  const descontoCompra = form.watch("desconto") ?? "0.00";
  const totalItens = itensCompra.reduce((total, item) => total + Number(item.quantidade || 0) * Number(item.valorUnitario || 0), 0);
  const totalCompra = totalItens + Number(freteCompra || 0) - Number(descontoCompra || 0);

  useEffect(() => {
    if (itensCompra.length) {
      form.setValue("valor", totalCompra.toFixed(2), { shouldValidate: true });
    }
  }, [form, itensCompra.length, totalCompra]);

  async function onSubmit(values: CompraInput) {
    const response = await fetch(compra ? `/api/compras/${compra.id}` : "/api/compras", {
      method: compra ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });

    if (!response.ok) {
      toast.error("Nao foi possivel salvar a compra.");
      return;
    }

    toast.success(compra ? "Compra atualizada." : "Compra criada.");
    router.push("/compras");
    router.refresh();
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
          <div>
            <CardTitle>{compra ? "Editar compra" : "Nova compra"}</CardTitle>
            <p className="mt-2 text-sm text-[var(--muted-foreground)]">Registre fornecedor, prazo, pagamento e risco operacional no mesmo fluxo.</p>
            {pedidoOrigem ? (
              <p className="mt-1 text-sm">
                Gerada a partir do{" "}
                <Link href={`/pedidos/${pedidoOrigem.id}`} className="font-medium text-teal-700 hover:underline dark:text-teal-300">
                  pedido {pedidoOrigem.codigo}
                </Link>
                . Ao registrar o recebimento com inspeção aprovada, o pedido é concluído.
              </p>
            ) : null}
          </div>
          <div className="rounded-2xl border border-white/35 bg-white/25 px-4 py-3 text-sm text-[var(--muted-foreground)] dark:border-white/8 dark:bg-white/4">
            Status inicial recomendado: <strong className="text-[var(--foreground)]">Pendente</strong>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <form className="grid gap-4 md:grid-cols-2" onSubmit={form.handleSubmit(onSubmit)}>
          <div className="md:col-span-2">
            <Label required>Nome da compra</Label>
            <Input {...form.register("nome")} placeholder="Ex.: Materiais para obra" />
            <Error message={form.formState.errors.nome?.message} />
          </div>
          <div className="md:col-span-2">
            <div className="mb-1.5 flex items-center justify-between">
              <Label required>Fornecedor</Label>
              <Button type="button" variant="outline" size="sm" onClick={() => setOpenFornecedor(true)}>
                <Plus className="mr-1 h-4 w-4" />
                Novo fornecedor
              </Button>
            </div>
            <Select {...form.register("fornecedorId")}>
              <option value="">Selecione</option>
              {fornecedores.map((fornecedor) => (
                <option key={fornecedor.id} value={fornecedor.id}>
                  {fornecedor.nome}
                </option>
              ))}
            </Select>
            <Error message={form.formState.errors.fornecedorId?.message} />
          </div>
          <div>
            <Label required>Data da compra</Label>
            <Input type="date" {...form.register("dataCompra")} />
            <Error message={form.formState.errors.dataCompra?.message} />
          </div>
          <div>
            <Label>Prazo de entrega</Label>
            <Input type="date" {...form.register("prazoEntrega")} />
            <p className="mt-1 text-xs text-[var(--muted-foreground)]">Use quando a compra depender de recebimento ou instalacao.</p>
            <Error message={form.formState.errors.prazoEntrega?.message} />
          </div>
          <div>
            <Label required>Status</Label>
            <Select {...form.register("status")}>
              {Object.values(StatusCompra).map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </Select>
          </div>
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
          {formaPagamento === FormaPagamento.BOLETO ? (
            <div className="md:col-span-2 rounded-[24px] border border-amber-200 bg-amber-50 p-4 shadow-sm dark:border-amber-500/20 dark:bg-amber-950/35">
              <div className="mb-4">
                <h3 className="font-semibold">Controle de boleto</h3>
                <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                  Defina vencimento, recorrencia e canais de aviso para evitar pagamentos esquecidos.
                </p>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <Label required>Vencimento do boleto</Label>
                  <Input type="date" {...form.register("vencimentoBoleto")} />
                  <Error message={form.formState.errors.vencimentoBoleto?.message} />
                </div>
                <div>
                  <Label required>Avisar quantos dias antes</Label>
                  <Input type="number" min={0} max={60} {...form.register("avisoDiasAntes", { valueAsNumber: true })} />
                  <Error message={form.formState.errors.avisoDiasAntes?.message} />
                </div>
                <label className="flex items-center gap-2 rounded-2xl border border-white/60 bg-white/50 px-3 py-2 text-sm dark:border-white/10 dark:bg-white/5">
                  <input type="checkbox" {...form.register("recorrente")} />
                  Compra recorrente
                </label>
                {recorrente ? (
                  <div>
                    <Label required>Frequencia</Label>
                    <Select {...form.register("frequenciaRecorrencia")}>
                      {Object.values(FrequenciaRecorrencia).map((frequencia) => (
                        <option key={frequencia} value={frequencia}>
                          {frequenciaRecorrenciaLabels[frequencia]}
                        </option>
                      ))}
                    </Select>
                  </div>
                ) : null}
                <label className="flex items-center gap-2 rounded-2xl border border-white/60 bg-white/50 px-3 py-2 text-sm dark:border-white/10 dark:bg-white/5">
                  <input type="checkbox" {...form.register("notificarEmail")} />
                  Avisar por e-mail
                </label>
                <label className="flex items-center gap-2 rounded-2xl border border-white/60 bg-white/50 px-3 py-2 text-sm dark:border-white/10 dark:bg-white/5">
                  <input type="checkbox" {...form.register("notificarWhatsapp")} />
                  Avisar por WhatsApp
                </label>
                {notificarWhatsapp ? (
                  <div className="md:col-span-2">
                    <Label required>WhatsApp para aviso</Label>
                    <Input {...form.register("whatsappDestino")} placeholder="Ex.: 5548999999999" />
                    <Error message={form.formState.errors.whatsappDestino?.message} />
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}
          <div className="md:col-span-2 rounded-[16px] border border-white/30 bg-white/20 p-4 dark:border-white/10 dark:bg-white/5">
            <div className="mb-3 flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
              <div>
                <h3 className="font-semibold">Produtos da compra</h3>
                <p className="mt-1 text-sm text-[var(--muted-foreground)]">Informe quantidade e valor unitario para calcular o total automaticamente.</p>
              </div>
              <Button type="button" variant="outline" onClick={() => itensFieldArray.append({ produto: "", fabricante: "", quantidade: 1, valorUnitario: "0.00" })}>
                Adicionar produto
              </Button>
            </div>
            <div className="grid gap-3">
              {itensFieldArray.fields.map((field, index) => {
                const item = itensCompra[index];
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
                          form.setValue(`itens.${index}.valorUnitario` as const, formatCurrencyInput(v), { shouldValidate: true });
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
            <div className="mt-4 grid gap-3 md:grid-cols-4">
              <div>
                <Label>Frete</Label>
                <Input
                  inputMode="decimal"
                  value={freteCompra}
                  onChange={(event) => form.setValue("frete", parseCurrencyInput(event.target.value) as CompraInput["frete"], { shouldValidate: true })}
                  onBlur={() => {
                    const v = form.getValues("frete") ?? "";
                    form.setValue("frete", formatCurrencyInput(v) as CompraInput["frete"], { shouldValidate: true });
                  }}
                  placeholder="0,00"
                />
              </div>
              <div>
                <Label>Desconto</Label>
                <Input
                  inputMode="decimal"
                  value={descontoCompra}
                  onChange={(event) => form.setValue("desconto", parseCurrencyInput(event.target.value) as CompraInput["desconto"], { shouldValidate: true })}
                  onBlur={() => {
                    const v = form.getValues("desconto") ?? "";
                    form.setValue("desconto", formatCurrencyInput(v) as CompraInput["desconto"], { shouldValidate: true });
                  }}
                  placeholder="0,00"
                />
              </div>
              <div>
                <Label>Total dos produtos</Label>
                <Input value={formatCurrency(totalItens)} readOnly />
              </div>
              <div>
                <Label>Total da compra</Label>
                <Input value={formatCurrency(totalCompra)} readOnly />
              </div>
            </div>
          </div>
          <div className="md:col-span-2 rounded-[16px] border border-white/30 bg-white/20 p-4 dark:border-white/10 dark:bg-white/5">
            <h3 className="mb-3 font-semibold">Recebimento</h3>
            <div className="grid gap-4 md:grid-cols-3">
              <div>
                <Label>Quem recebeu</Label>
                <Input {...form.register("recebidoPor")} placeholder="Nome de quem recebeu" />
                <Error message={form.formState.errors.recebidoPor?.message} />
              </div>
              <div>
                <Label>Data e hora</Label>
                <Input type="datetime-local" {...form.register("recebidoEm")} />
                <Error message={form.formState.errors.recebidoEm?.message} />
              </div>
              <div>
                <Label>Estava tudo ok?</Label>
                <Select
                  value={form.watch("recebimentoOk") === undefined ? "" : form.watch("recebimentoOk") ? "true" : "false"}
                  onChange={(event) => form.setValue("recebimentoOk", event.target.value === "" ? undefined : event.target.value === "true", { shouldValidate: true })}
                >
                  <option value="">Selecione</option>
                  <option value="true">Sim</option>
                  <option value="false">Nao</option>
                </Select>
                <Error message={form.formState.errors.recebimentoOk?.message} />
              </div>
              <div>
                <Label>NF</Label>
                <Input {...form.register("notaFiscal")} placeholder="Número da nota fiscal" />
                <Error message={form.formState.errors.notaFiscal?.message} />
              </div>
              {form.watch("recebimentoOk") === false ? (
                <div>
                  <Label>Nº RNC</Label>
                  <Input {...form.register("numeroRnc")} placeholder="Registro de não conformidade" />
                  <Error message={form.formState.errors.numeroRnc?.message} />
                </div>
              ) : null}
            </div>
          </div>
          <div className="md:col-span-2">
            <Label>Observacoes</Label>
            <Textarea {...form.register("observacoes")} />
          </div>
          <div className="md:col-span-2 flex justify-end">
            <Button type="submit" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting ? "Salvando..." : "Salvar compra"}
            </Button>
          </div>
        </form>
      </CardContent>
      <Dialog open={openFornecedor} onClose={() => setOpenFornecedor(false)} title="Novo fornecedor">
        <FornecedorForm
          compact
          onSuccess={() => {
            setOpenFornecedor(false);
            router.refresh();
            toast.success("Fornecedor criado.");
          }}
        />
      </Dialog>
    </Card>
  );
}

function Error({ message }: { message?: string }) {
  return message ? <p className="mt-1 text-xs text-red-500">{message}</p> : null;
}
