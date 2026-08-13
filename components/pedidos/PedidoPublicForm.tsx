"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2 } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { pedidoPublicSchema, type PedidoPublicInput } from "@/lib/validations/pedido";

export function PedidoPublicForm() {
  const [sent, setSent] = useState(false);
  const form = useForm<PedidoPublicInput>({
    resolver: zodResolver(pedidoPublicSchema) as never,
    defaultValues: {
      nome: "",
      produto: "",
      dataPedido: new Date().toISOString().slice(0, 10),
      motivo: "",
    },
  });

  async function onSubmit(values: PedidoPublicInput) {
    const response = await fetch("/api/pedidos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });

    if (response.ok) {
      form.reset({
        nome: "",
        produto: "",
        dataPedido: new Date().toISOString().slice(0, 10),
        motivo: "",
      });
      setSent(true);
    }
  }

  return (
    <Card className="mx-auto w-full max-w-2xl border-white/60 bg-white/78 shadow-2xl dark:border-white/10 dark:bg-slate-950/88">
      <CardHeader>
        <CardTitle>Solicitação de produto</CardTitle>
        <p className="mt-2 text-sm text-[var(--muted-foreground)]">Preencha os dados do pedido para a equipe avaliar.</p>
      </CardHeader>
      <CardContent>
        {sent ? (
          <div className="mb-4 flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 dark:border-emerald-400/20 dark:bg-emerald-500/12 dark:text-emerald-100">
            <CheckCircle2 className="h-4 w-4" />
            Pedido enviado.
          </div>
        ) : null}
        <form className="grid gap-4" onSubmit={form.handleSubmit(onSubmit)}>
          <div>
            <Label required>Nome</Label>
            <Input {...form.register("nome")} placeholder="Seu nome" />
            <Error message={form.formState.errors.nome?.message} />
          </div>
          <div>
            <Label required>Produto</Label>
            <Input {...form.register("produto")} placeholder="Ex.: Luva, cabo, ferramenta, material..." />
            <Error message={form.formState.errors.produto?.message} />
          </div>
          <div>
            <Label required>Data do pedido</Label>
            <Input type="date" {...form.register("dataPedido")} />
            <Error message={form.formState.errors.dataPedido?.message} />
          </div>
          <div>
            <Label required>Motivo do pedido</Label>
            <Textarea {...form.register("motivo")} placeholder="Explique por que precisa deste produto" />
            <Error message={form.formState.errors.motivo?.message} />
          </div>
          <div className="flex justify-end">
            <Button type="submit" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting ? "Enviando..." : "Enviar solicitação"}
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
