"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { clienteSchema, type ClienteInput } from "@/lib/validations/cliente";

export function ClienteForm({
  cliente,
  compact,
  onSuccess,
}: {
  cliente?: Partial<ClienteInput> & { id: string };
  compact?: boolean;
  onSuccess?: () => void;
}) {
  const router = useRouter();
  const form = useForm<ClienteInput>({
    resolver: zodResolver(clienteSchema) as never,
    mode: "onChange",
    defaultValues: {
      nome: cliente?.nome ?? "",
      cnpj: cliente?.cnpj ?? "",
      telefone: cliente?.telefone ?? "",
      email: cliente?.email ?? "",
      observacoes: cliente?.observacoes ?? "",
      ativo: cliente?.ativo ?? true,
    },
  });

  async function onSubmit(values: ClienteInput) {
    const response = await fetch(cliente ? `/api/clientes/${cliente.id}` : "/api/clientes", {
      method: cliente ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });

    if (!response.ok) {
      toast.error("Não foi possível salvar o cliente.");
      return;
    }

    toast.success(cliente ? "Cliente atualizado." : "Cliente criado.");
    onSuccess?.();
    if (!compact) {
      router.push("/clientes");
      router.refresh();
    }
  }

  return (
    <form className={`grid gap-4 ${compact ? "" : "md:grid-cols-2"}`} onSubmit={form.handleSubmit(onSubmit)}>
      <div className={compact ? "" : "md:col-span-2"}>
        <Label required>Nome</Label>
        <Input {...form.register("nome")} />
      </div>
      <div>
        <Label>CNPJ</Label>
        <Input {...form.register("cnpj")} />
      </div>
      <div>
        <Label>Telefone</Label>
        <Input {...form.register("telefone")} />
      </div>
      <div>
        <Label>E-mail</Label>
        <Input type="email" {...form.register("email")} />
      </div>
      <div className={compact ? "" : "md:col-span-2"}>
        <Label>Observações</Label>
        <Textarea {...form.register("observacoes")} />
      </div>
      <div className={compact ? "" : "md:col-span-2"}>
        <Button type="submit" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? "Salvando..." : "Salvar cliente"}
        </Button>
      </div>
    </form>
  );
}
