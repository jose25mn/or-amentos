"use client";

import { FormaPagamento, StatusOrcamento } from "@prisma/client";
import { GripVertical, Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { toast } from "sonner";

import { ClienteForm } from "@/components/clientes/ClienteForm";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { FieldError, FieldHint, Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { formaPagamentoLabels, orcamentoStatusLabels, orcamentoStatusOrdem, STATUS_APROVADOS } from "@/lib/labels";
import { erroDaResposta, formatCurrency, parseNumeroBR } from "@/lib/utils";

type ItemForm = { descricao: string; unidade: string; quantidade: string; valorUnitario: string };

export type OrcamentoFormValues = {
  titulo: string;
  clienteId: string;
  itens: ItemForm[];
  desconto: string;
  formaPagamento: FormaPagamento;
  validadeDias: string;
  temGarantia: boolean;
  prazoGarantiaDias: string;
  prazoIniciarDias: string;
  prazoEntregarDias: string;
  oQueEstaIncluso: string;
  condicoes: string;
  status: StatusOrcamento;
  aprovadoPorId: string;
  observacoes: string;
};

const itemVazio: ItemForm = { descricao: "", unidade: "", quantidade: "1", valorUnitario: "" };

const numeroCampo = (value: string) => (value.trim() === "" ? null : Number(value));

export function OrcamentoForm({
  clientes: clientesIniciais,
  usuarios,
  padroes,
  orcamento,
}: {
  clientes: { id: string; nome: string }[];
  usuarios: { id: string; nome: string }[];
  padroes: { validadeDias: number; condicoes: string };
  orcamento?: { id: string; values: OrcamentoFormValues };
}) {
  const router = useRouter();
  const [clientes, setClientes] = useState(clientesIniciais);
  const [novoCliente, setNovoCliente] = useState(false);

  const form = useForm<OrcamentoFormValues>({
    defaultValues: orcamento?.values ?? {
      titulo: "",
      clienteId: "",
      itens: [{ ...itemVazio }],
      desconto: "",
      formaPagamento: FormaPagamento.PIX,
      validadeDias: String(padroes.validadeDias),
      temGarantia: false,
      prazoGarantiaDias: "",
      prazoIniciarDias: "",
      prazoEntregarDias: "",
      oQueEstaIncluso: "",
      condicoes: padroes.condicoes,
      status: StatusOrcamento.EM_ANALISE,
      aprovadoPorId: "",
      observacoes: "",
    },
  });
  const { register, control, watch, setValue, formState } = form;
  const { fields, append, remove, move } = useFieldArray({ control, name: "itens" });

  const itens = watch("itens");
  const temGarantia = watch("temGarantia");
  const status = watch("status");
  const subtotal = itens.reduce((acc, item) => acc + parseNumeroBR(item.quantidade) * parseNumeroBR(item.valorUnitario), 0);
  const desconto = parseNumeroBR(watch("desconto") ?? "");
  const total = Math.max(0, subtotal - desconto);

  async function onSubmit(values: OrcamentoFormValues) {
    const payload = {
      ...values,
      itens: values.itens.map((item) => ({
        descricao: item.descricao,
        unidade: item.unidade,
        quantidade: parseNumeroBR(item.quantidade),
        valorUnitario: parseNumeroBR(item.valorUnitario),
      })),
      desconto: parseNumeroBR(values.desconto),
      validadeDias: numeroCampo(values.validadeDias),
      prazoGarantiaDias: numeroCampo(values.prazoGarantiaDias),
      prazoIniciarDias: numeroCampo(values.prazoIniciarDias),
      prazoEntregarDias: numeroCampo(values.prazoEntregarDias),
    };

    const response = await fetch(orcamento ? `/api/orcamentos/${orcamento.id}` : "/api/orcamentos", {
      method: orcamento ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      toast.error(await erroDaResposta(response, "Não foi possível salvar o orçamento."));
      return;
    }

    const { id } = (await response.json()) as { id: string };
    toast.success(orcamento ? "Orçamento salvo." : "Orçamento criado.");
    router.push(`/orcamentos/${id ?? orcamento?.id}`);
    router.refresh();
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="space-y-6">
        <section className="rounded-[10px] border bg-[var(--card)] p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label htmlFor="titulo" required>
                Título
              </Label>
              <Input
                id="titulo"
                placeholder="Ex.: Troca do telhado da garagem"
                aria-invalid={!!formState.errors.titulo}
                {...register("titulo", { required: "Dê um título ao orçamento", minLength: { value: 2, message: "Título muito curto" } })}
              />
              <FieldError message={formState.errors.titulo?.message} />
            </div>
            <div className="sm:col-span-2">
              <div className="mb-1.5 flex items-center justify-between">
                <Label htmlFor="clienteId" required className="mb-0">
                  Cliente
                </Label>
                <Button variant="link" size="sm" onClick={() => setNovoCliente(true)}>
                  <Plus /> Cadastrar cliente
                </Button>
              </div>
              <Select
                id="clienteId"
                aria-invalid={!!formState.errors.clienteId}
                {...register("clienteId", { required: "Selecione um cliente" })}
              >
                <option value="">Selecione</option>
                {clientes.map((cliente) => (
                  <option key={cliente.id} value={cliente.id}>
                    {cliente.nome}
                  </option>
                ))}
              </Select>
              <FieldError message={formState.errors.clienteId?.message} />
            </div>
          </div>
        </section>

        <section className="rounded-[10px] border bg-[var(--card)]">
          <div className="flex items-center justify-between px-5 pt-5">
            <h2 className="text-base font-semibold">Itens</h2>
            <span className="text-sm text-[var(--muted-foreground)]">{fields.length} {fields.length === 1 ? "item" : "itens"}</span>
          </div>

          <div className="mt-3 hidden grid-cols-[20px_minmax(0,1fr)_64px_80px_112px_104px_36px] gap-2 px-5 text-xs font-medium text-[var(--muted-foreground)] md:grid">
            <span />
            <span>Descrição</span>
            <span>Unid.</span>
            <span>Qtd.</span>
            <span>Valor unit.</span>
            <span className="text-right">Total</span>
            <span />
          </div>

          <ol className="divide-y">
            {fields.map((field, index) => {
              const linha = itens[index];
              const totalLinha = linha ? parseNumeroBR(linha.quantidade) * parseNumeroBR(linha.valorUnitario) : 0;
              const erro = formState.errors.itens?.[index]?.descricao?.message;
              return (
                <li key={field.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 px-5 py-3 md:grid-cols-[20px_minmax(0,1fr)_64px_80px_112px_104px_36px] md:items-start">
                  <div className="hidden pt-2.5 md:block">
                    <button
                      type="button"
                      aria-label="Subir item"
                      title="Subir item"
                      disabled={index === 0}
                      onClick={() => move(index, index - 1)}
                      className="text-[var(--muted-foreground)] disabled:opacity-30"
                    >
                      <GripVertical className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="col-span-2 md:col-span-1">
                    <Input
                      aria-label={`Descrição do item ${index + 1}`}
                      placeholder="Serviço ou material"
                      aria-invalid={!!erro}
                      {...register(`itens.${index}.descricao`, { required: "Descreva o item" })}
                    />
                    <FieldError message={erro} />
                  </div>
                  <div className="col-span-2 grid grid-cols-3 gap-2 md:contents">
                    <Input aria-label="Unidade" placeholder="un" maxLength={10} {...register(`itens.${index}.unidade`)} />
                    <Input aria-label="Quantidade" inputMode="decimal" className="tabular" {...register(`itens.${index}.quantidade`)} />
                    <Input
                      aria-label="Valor unitário"
                      inputMode="decimal"
                      placeholder="0,00"
                      className="tabular"
                      {...register(`itens.${index}.valorUnitario`)}
                    />
                  </div>
                  <p className="self-center text-sm font-semibold tabular md:pt-0 md:text-right">{formatCurrency(totalLinha)}</p>
                  <button
                    type="button"
                    aria-label={`Remover item ${index + 1}`}
                    disabled={fields.length === 1}
                    onClick={() => remove(index)}
                    className="flex h-10 w-9 items-center justify-center justify-self-end rounded-md text-[var(--muted-foreground)] hover:bg-[var(--muted)] hover:text-[var(--destructive)] disabled:opacity-30"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              );
            })}
          </ol>

          <div className="flex flex-col gap-4 border-t px-5 py-4 sm:flex-row sm:items-start sm:justify-between">
            <Button variant="outline" onClick={() => append({ ...itemVazio })}>
              <Plus /> Adicionar item
            </Button>
            <dl className="grid min-w-[240px] grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 text-sm">
              <dt className="text-[var(--muted-foreground)]">Subtotal</dt>
              <dd className="text-right tabular">{formatCurrency(subtotal)}</dd>
              <dt>
                <label htmlFor="desconto" className="text-[var(--muted-foreground)]">
                  Desconto (R$)
                </label>
              </dt>
              <dd>
                <Input id="desconto" inputMode="decimal" placeholder="0,00" className="h-8 w-28 text-right tabular" {...register("desconto")} />
              </dd>
              <dt className="pt-1 font-semibold">Total</dt>
              <dd className="pt-1 text-right font-display text-xl font-bold tabular">{formatCurrency(total)}</dd>
            </dl>
          </div>
          {desconto > subtotal ? <p className="px-5 pb-4 text-xs text-[var(--destructive)]">O desconto é maior que o subtotal.</p> : null}
        </section>

        <section className="space-y-4 rounded-[10px] border bg-[var(--card)] p-5">
          <div>
            <Label htmlFor="oQueEstaIncluso">O que está incluso</Label>
            <Textarea id="oQueEstaIncluso" placeholder="Mão de obra, materiais, deslocamento…" {...register("oQueEstaIncluso")} />
          </div>
          <div>
            <Label htmlFor="condicoes">Condições</Label>
            <Textarea id="condicoes" {...register("condicoes")} />
            <FieldHint>O texto padrão vem das configurações da empresa.</FieldHint>
          </div>
          <div>
            <Label htmlFor="observacoes">Anotações internas</Label>
            <Textarea id="observacoes" className="min-h-16" {...register("observacoes")} />
            <FieldHint>Só a sua equipe vê. Não aparece para o cliente.</FieldHint>
          </div>
        </section>
      </div>

      <aside className="space-y-6 lg:sticky lg:top-4 lg:self-start">
        <section className="space-y-4 rounded-[10px] border bg-[var(--card)] p-5">
          <h2 className="text-base font-semibold">Condições comerciais</h2>
          <div>
            <Label htmlFor="formaPagamento" required>
              Pagamento
            </Label>
            <Select id="formaPagamento" {...register("formaPagamento")}>
              {Object.values(FormaPagamento).map((forma) => (
                <option key={forma} value={forma}>
                  {formaPagamentoLabels[forma]}
                </option>
              ))}
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="prazoIniciarDias">Início (dias)</Label>
              <Input id="prazoIniciarDias" type="number" min={0} {...register("prazoIniciarDias")} />
            </div>
            <div>
              <Label htmlFor="prazoEntregarDias">Entrega (dias)</Label>
              <Input id="prazoEntregarDias" type="number" min={0} {...register("prazoEntregarDias")} />
            </div>
          </div>
          <div>
            <Label htmlFor="validadeDias">Validade da proposta (dias)</Label>
            <Input id="validadeDias" type="number" min={1} {...register("validadeDias")} />
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-medium">Tem garantia</span>
            <Switch label="Tem garantia" checked={temGarantia} onCheckedChange={(checked) => setValue("temGarantia", checked)} />
          </div>
          {temGarantia ? (
            <div>
              <Label htmlFor="prazoGarantiaDias" required>
                Garantia (dias)
              </Label>
              <Input
                id="prazoGarantiaDias"
                type="number"
                min={1}
                aria-invalid={!!formState.errors.prazoGarantiaDias}
                {...register("prazoGarantiaDias", { validate: (value) => !temGarantia || Number(value) > 0 || "Informe o prazo" })}
              />
              <FieldError message={formState.errors.prazoGarantiaDias?.message} />
            </div>
          ) : null}
        </section>

        {orcamento ? (
          <section className="space-y-4 rounded-[10px] border bg-[var(--card)] p-5">
            <div>
              <Label htmlFor="status">Situação</Label>
              <Select id="status" {...register("status")}>
                {orcamentoStatusOrdem.map((option) => (
                  <option key={option} value={option}>
                    {orcamentoStatusLabels[option]}
                  </option>
                ))}
              </Select>
            </div>
            {STATUS_APROVADOS.includes(status) ? (
              <div>
                <Label htmlFor="aprovadoPorId">Aprovado por (equipe)</Label>
                <Select id="aprovadoPorId" {...register("aprovadoPorId")}>
                  <option value="">Cliente, pelo link</option>
                  {usuarios.map((usuario) => (
                    <option key={usuario.id} value={usuario.id}>
                      {usuario.nome}
                    </option>
                  ))}
                </Select>
              </div>
            ) : null}
          </section>
        ) : null}

        <div className="flex flex-col gap-2">
          <Button type="submit" size="lg" disabled={formState.isSubmitting || desconto > subtotal}>
            {formState.isSubmitting ? "Salvando…" : orcamento ? "Salvar orçamento" : "Criar orçamento"}
          </Button>
          <Button variant="ghost" onClick={() => router.back()}>
            Cancelar
          </Button>
        </div>
      </aside>

      <Dialog open={novoCliente} onClose={() => setNovoCliente(false)} title="Cadastrar cliente">
        <ClienteForm
          compact
          onSuccess={(cliente) => {
            setNovoCliente(false);
            if (cliente) {
              setClientes((lista) => [...lista, cliente].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")));
              setValue("clienteId", cliente.id, { shouldValidate: true });
            }
          }}
        />
      </Dialog>
    </form>
  );
}
