"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Copy, ExternalLink, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { copiarTexto } from "@/lib/clipboard";
import { UNIDADES_SUGERIDAS } from "@/lib/pedidos/regras";
import { pedidoPublicSchema } from "@/lib/validations/pedido";

export type PedidoFormValues = {
  solicitanteNome: string;
  solicitanteEmail: string;
  solicitanteTelefone: string;
  setor: string;
  dataPedido: string;
  prazoEntrega: string;
  fornecedorSugerido: string;
  motivo: string;
  observacoesSolicitante: string;
  itens: { id?: string; quantidade: number | string; unidade: string; descricao: string }[];
  website: string;
};

function hoje() {
  const agora = new Date();
  return new Date(agora.getTime() - agora.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

function valoresIniciais(setor = ""): PedidoFormValues {
  return {
    solicitanteNome: "",
    solicitanteEmail: "",
    solicitanteTelefone: "",
    setor,
    dataPedido: hoje(),
    prazoEntrega: "",
    fornecedorSugerido: "",
    motivo: "",
    observacoesSolicitante: "",
    itens: [{ quantidade: 1, unidade: "un", descricao: "" }],
    website: "",
  };
}

async function mensagemDeErro(response: Response) {
  const body = await response.json().catch(() => null);
  return (body?.error as string | undefined) ?? "Nao foi possivel enviar. Tente novamente.";
}

type Props =
  | { modo: "novo"; linkToken?: string; setorPadrao?: string | null }
  | { modo: "ajuste"; token: string; valores: PedidoFormValues; onConcluido: () => void };

export function PedidoPublicForm(props: Props) {
  const [enviado, setEnviado] = useState<{ codigo: string; token: string; email: boolean } | null>(null);
  const setorPadrao = props.modo === "novo" ? props.setorPadrao ?? "" : "";
  const form = useForm<PedidoFormValues>({
    resolver: zodResolver(pedidoPublicSchema) as never,
    defaultValues: props.modo === "ajuste" ? props.valores : valoresIniciais(setorPadrao),
  });
  const itens = useFieldArray({ control: form.control, name: "itens" });
  const erros = form.formState.errors;

  async function onSubmit(values: PedidoFormValues) {
    const response =
      props.modo === "ajuste"
        ? await fetch(`/api/public/pedidos/${props.token}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(values),
          })
        : await fetch("/api/public/pedidos", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ...values, linkToken: props.linkToken }),
          });

    if (!response.ok) {
      toast.error(await mensagemDeErro(response));
      return;
    }

    if (props.modo === "ajuste") {
      toast.success("Pedido reenviado para o responsável.");
      props.onConcluido();
      return;
    }

    const body = (await response.json()) as { codigo: string; token: string };
    setEnviado({ ...body, email: !!values.solicitanteEmail });
    form.reset(valoresIniciais(setorPadrao));
  }

  if (enviado) {
    return <PedidoEnviado {...enviado} onNovo={() => setEnviado(null)} />;
  }

  return (
    <form className="space-y-6" onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <Secao titulo="Seus dados">
        <div className="grid gap-4 md:grid-cols-2">
          <Campo label="Nome" required erro={erros.solicitanteNome?.message}>
            <Input {...form.register("solicitanteNome")} placeholder="Seu nome" autoComplete="name" />
          </Campo>
          <Campo label="Setor" erro={erros.setor?.message}>
            <Input {...form.register("setor")} placeholder="Ex.: Manutenção, Produção" />
          </Campo>
          <Campo label="E-mail" erro={erros.solicitanteEmail?.message} ajuda="Para receber as atualizações do pedido.">
            <Input type="email" {...form.register("solicitanteEmail")} placeholder="voce@empresa.com" autoComplete="email" />
          </Campo>
          <Campo label="Telefone" erro={erros.solicitanteTelefone?.message}>
            <Input {...form.register("solicitanteTelefone")} placeholder="(00) 00000-0000" autoComplete="tel" />
          </Campo>
        </div>
      </Secao>

      <Secao titulo="Itens do pedido">
        <datalist id="unidades-pedido">
          {UNIDADES_SUGERIDAS.map((unidade) => (
            <option key={unidade} value={unidade} />
          ))}
        </datalist>
        <div className="space-y-3">
          <div className="hidden grid-cols-[2.5rem_6rem_6rem_1fr_2.75rem] gap-2 px-1 text-xs font-medium uppercase tracking-wide text-[var(--muted-foreground)] md:grid">
            <span>Item</span>
            <span>Qtde.</span>
            <span>Unid.</span>
            <span>Descrição do produto</span>
            <span />
          </div>
          {itens.fields.map((field, index) => {
            const erroItem = erros.itens?.[index];
            return (
              <div
                key={field.id}
                className="grid grid-cols-[1fr_1fr_2.75rem] gap-2 rounded-[22px] border border-[var(--border)]/60 p-3 md:grid-cols-[2.5rem_6rem_6rem_1fr_2.75rem] md:items-start md:border-0 md:p-0"
              >
                <span className="col-span-3 text-sm font-semibold text-[var(--muted-foreground)] md:col-span-1 md:pt-3.5 md:text-center">{index + 1}</span>
                <div>
                  <Input type="number" min={1} step={1} inputMode="numeric" aria-label={`Quantidade do item ${index + 1}`} {...form.register(`itens.${index}.quantidade`)} />
                  <ErroCampo message={erroItem?.quantidade?.message} />
                </div>
                <div>
                  <Input list="unidades-pedido" aria-label={`Unidade do item ${index + 1}`} {...form.register(`itens.${index}.unidade`)} />
                  <ErroCampo message={erroItem?.unidade?.message} />
                </div>
                <div className="col-span-3 row-start-3 md:col-span-1 md:row-start-auto">
                  <Input aria-label={`Descrição do item ${index + 1}`} placeholder="Ex.: Luva nitrílica tamanho M" {...form.register(`itens.${index}.descricao`)} />
                  <ErroCampo message={erroItem?.descricao?.message} />
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="row-start-2 md:row-start-auto"
                  title="Remover item"
                  disabled={itens.fields.length === 1}
                  onClick={() => itens.remove(index)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            );
          })}
          <ErroCampo message={erros.itens?.message ?? erros.itens?.root?.message} />
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={itens.fields.length >= 30}
            onClick={() => itens.append({ quantidade: 1, unidade: "un", descricao: "" })}
          >
            <Plus className="mr-1.5 h-4 w-4" />
            Adicionar item
          </Button>
        </div>
      </Secao>

      <Secao titulo="Detalhes">
        <div className="grid gap-4 md:grid-cols-2">
          <Campo label="Data do pedido" required erro={erros.dataPedido?.message}>
            <Input type="date" {...form.register("dataPedido")} />
          </Campo>
          <Campo label="Prazo para retirada / entrega" erro={erros.prazoEntrega?.message} ajuda="Até quando você precisa do material.">
            <Input type="date" {...form.register("prazoEntrega")} />
          </Campo>
          <div className="md:col-span-2">
            <Campo label="Fornecedor sugerido" erro={erros.fornecedorSugerido?.message} ajuda="Opcional. O responsável define o fornecedor final.">
              <Input {...form.register("fornecedorSugerido")} placeholder="Nome do fornecedor, se souber" />
            </Campo>
          </div>
          <div className="md:col-span-2">
            <Campo label="Motivo do pedido" required erro={erros.motivo?.message}>
              <Textarea {...form.register("motivo")} className="min-h-24" placeholder="Explique por que precisa destes itens" />
            </Campo>
          </div>
          <div className="md:col-span-2">
            <Campo label="Observações" erro={erros.observacoesSolicitante?.message}>
              <Textarea {...form.register("observacoesSolicitante")} className="min-h-20" />
            </Campo>
          </div>
        </div>
      </Secao>

      {/* Honeypot: invisivel para pessoas, robôs costumam preencher. */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Website
          <input tabIndex={-1} autoComplete="off" {...form.register("website")} />
        </label>
      </div>

      <div className="flex justify-end gap-3">
        {props.modo === "ajuste" ? (
          <Button type="button" variant="outline" onClick={props.onConcluido}>
            Cancelar
          </Button>
        ) : null}
        <Button type="submit" size="lg" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? "Enviando..." : props.modo === "ajuste" ? "Reenviar pedido" : "Enviar pedido"}
        </Button>
      </div>
    </form>
  );
}

function PedidoEnviado({ codigo, token, email, onNovo }: { codigo: string; token: string; email: boolean; onNovo: () => void }) {
  const caminho = `/acompanhar/${token}`;
  const url = typeof window === "undefined" ? caminho : `${window.location.origin}${caminho}`;

  async function copiar() {
    if (await copiarTexto(url)) toast.success("Link copiado.");
    else toast.info("Selecione o link no campo e copie manualmente.");
  }

  return (
    <div className="space-y-5 text-center">
      <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600 dark:text-emerald-400" />
      <div>
        <h2 className="text-xl font-semibold">Pedido {codigo} enviado</h2>
        <p className="mt-1 text-sm text-[var(--muted-foreground)]">
          O responsável vai analisar e você pode acompanhar o andamento pelo link abaixo.
          {email ? " Você também receberá as atualizações por e-mail." : ""}
        </p>
      </div>
      <div className="rounded-[22px] border border-amber-200 bg-amber-50 p-3 text-left text-sm text-amber-900 dark:border-amber-400/20 dark:bg-amber-500/10 dark:text-amber-100">
        Guarde este link: é por ele que você vê o status e faz ajustes se o responsável pedir.
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input readOnly value={url} onFocus={(event) => event.currentTarget.select()} aria-label="Link de acompanhamento" />
        <Button type="button" variant="outline" onClick={copiar} className="shrink-0">
          <Copy className="mr-1.5 h-4 w-4" />
          Copiar
        </Button>
      </div>
      <div className="flex flex-col justify-center gap-2 sm:flex-row">
        <Link href={caminho}>
          <Button type="button" className="w-full">
            <ExternalLink className="mr-1.5 h-4 w-4" />
            Acompanhar pedido
          </Button>
        </Link>
        <Button type="button" variant="ghost" onClick={onNovo}>
          Enviar outro pedido
        </Button>
      </div>
    </div>
  );
}

export function PedidoPublicCard({ titulo, subtitulo, children }: { titulo: string; subtitulo?: React.ReactNode; children: React.ReactNode }) {
  return (
    <Card className="mx-auto w-full max-w-3xl border-white/60 bg-white/78 shadow-2xl hover:translate-y-0 dark:border-white/10 dark:bg-slate-950/88">
      <CardHeader>
        <CardTitle>{titulo}</CardTitle>
        {subtitulo ? <div className="mt-2 text-sm text-[var(--muted-foreground)]">{subtitulo}</div> : null}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

function Secao({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="mb-3 text-sm font-semibold uppercase tracking-[0.14em] text-[var(--muted-foreground)]">{titulo}</h3>
      {children}
    </section>
  );
}

function Campo({ label, required, erro, ajuda, children }: { label: string; required?: boolean; erro?: string; ajuda?: string; children: React.ReactNode }) {
  return (
    <div>
      <Label required={required}>{label}</Label>
      {children}
      {ajuda && !erro ? <p className="mt-1 text-xs text-[var(--muted-foreground)]">{ajuda}</p> : null}
      <ErroCampo message={erro} />
    </div>
  );
}

function ErroCampo({ message }: { message?: string }) {
  return message ? <p className="mt-1 text-xs text-red-500">{message}</p> : null;
}
