"use client";

import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FieldError, Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn, erroDaResposta } from "@/lib/utils";
import type { ClienteInput } from "@/lib/validations/cliente";

type Values = { nome: string; cnpj: string; telefone: string; email: string; endereco: string; observacoes: string; ativo: boolean };

export function ClienteForm({
  cliente,
  compact,
  onSuccess,
}: {
  cliente?: Partial<ClienteInput> & { id: string };
  compact?: boolean;
  onSuccess?: (criado?: { id: string; nome: string }) => void;
}) {
  const router = useRouter();
  const form = useForm<Values>({
    defaultValues: {
      nome: cliente?.nome ?? "",
      cnpj: cliente?.cnpj ?? "",
      telefone: cliente?.telefone ?? "",
      email: cliente?.email ?? "",
      endereco: cliente?.endereco ?? "",
      observacoes: cliente?.observacoes ?? "",
      ativo: cliente?.ativo ?? true,
    },
  });

  async function onSubmit(values: Values) {
    const response = await fetch(cliente ? `/api/clientes/${cliente.id}` : "/api/clientes", {
      method: cliente ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });

    if (!response.ok) {
      toast.error(await erroDaResposta(response, "Não foi possível salvar o cliente."));
      return;
    }

    const criado = cliente ? undefined : ((await response.json()) as { id: string; nome: string });
    toast.success(cliente ? "Cliente salvo." : "Cliente cadastrado.");
    onSuccess?.(criado);
    if (!compact) {
      router.push(cliente ? `/clientes/${cliente.id}` : "/clientes");
    }
    router.refresh();
  }

  const span = compact ? "" : "sm:col-span-2";

  return (
    <form className={cn("grid gap-4", !compact && "sm:grid-cols-2")} onSubmit={form.handleSubmit(onSubmit)}>
      <div className={span}>
        <Label htmlFor="cli-nome" required>
          Nome ou razão social
        </Label>
        <Input id="cli-nome" aria-invalid={!!form.formState.errors.nome} {...form.register("nome", { required: "Informe o nome" })} />
        <FieldError message={form.formState.errors.nome?.message} />
      </div>
      <div>
        <Label htmlFor="cli-tel">Telefone / WhatsApp</Label>
        <Input id="cli-tel" inputMode="tel" {...form.register("telefone")} />
      </div>
      <div>
        <Label htmlFor="cli-email">E-mail</Label>
        <Input id="cli-email" type="email" {...form.register("email")} />
      </div>
      <div>
        <Label htmlFor="cli-cnpj">CPF ou CNPJ</Label>
        <Input id="cli-cnpj" {...form.register("cnpj")} />
      </div>
      <div>
        <Label htmlFor="cli-end">Endereço</Label>
        <Input id="cli-end" {...form.register("endereco")} />
      </div>
      {!compact ? (
        <div className={span}>
          <Label htmlFor="cli-obs">Observações</Label>
          <Textarea id="cli-obs" {...form.register("observacoes")} />
        </div>
      ) : null}
      <div className={span}>
        <Button type="submit" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? "Salvando…" : cliente ? "Salvar cliente" : "Cadastrar cliente"}
        </Button>
      </div>
    </form>
  );
}
