"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { fornecedorSchema, type FornecedorInput } from "@/lib/validations/fornecedor";

const categorias = ["Materiais", "Serviços", "Equipamentos", "Tecnologia", "Outros"];

export function FornecedorForm({
  fornecedor,
  compact,
  onSuccess,
}: {
  fornecedor?: Partial<FornecedorInput> & { id: string };
  compact?: boolean;
  onSuccess?: () => void;
}) {
  const router = useRouter();
  const form = useForm<FornecedorInput>({
    resolver: zodResolver(fornecedorSchema) as never,
    mode: "onChange",
    defaultValues: {
      nome: fornecedor?.nome ?? "",
      cnpj: fornecedor?.cnpj ?? "",
      telefone: fornecedor?.telefone ?? "",
      email: fornecedor?.email ?? "",
      categoria: fornecedor?.categoria ?? "",
      prazoMedioDias: fornecedor?.prazoMedioDias ?? null,
      avaliacao: fornecedor?.avaliacao ?? 3,
      observacoes: fornecedor?.observacoes ?? "",
      ativo: fornecedor?.ativo ?? true,
    },
  });

  async function onSubmit(values: FornecedorInput) {
    const response = await fetch(fornecedor ? `/api/fornecedores/${fornecedor.id}` : "/api/fornecedores", {
      method: fornecedor ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });

    if (!response.ok) {
      toast.error("Não foi possível salvar o fornecedor.");
      return;
    }

    toast.success(fornecedor ? "Fornecedor atualizado." : "Fornecedor criado.");
    onSuccess?.();
    if (!compact) {
      router.push("/fornecedores");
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
      <div>
        <Label>Categoria</Label>
        <Select {...form.register("categoria")}>
          <option value="">Selecione</option>
          {categorias.map((categoria) => (
            <option key={categoria} value={categoria}>
              {categoria}
            </option>
          ))}
        </Select>
      </div>
      <div>
        <Label>Prazo médio (dias)</Label>
        <Input type="number" {...form.register("prazoMedioDias", { valueAsNumber: true })} />
      </div>
      <div>
        <Label>Avaliação (1-5)</Label>
        <Input type="number" min={1} max={5} {...form.register("avaliacao", { valueAsNumber: true })} />
      </div>
      <div className={compact ? "" : "md:col-span-2"}>
        <Label>Observações</Label>
        <Textarea {...form.register("observacoes")} />
      </div>
      <div className={compact ? "" : "md:col-span-2"}>
        <Button type="submit" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? "Salvando..." : "Salvar fornecedor"}
        </Button>
      </div>
    </form>
  );
}
