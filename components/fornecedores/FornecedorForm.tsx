"use client";

import { Star } from "lucide-react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FieldError, Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn, erroDaResposta } from "@/lib/utils";

export const categoriasFornecedor = ["Materiais", "Serviços", "Equipamentos", "Tecnologia", "Outros"];

type Values = {
  nome: string;
  cnpj: string;
  telefone: string;
  email: string;
  categoria: string;
  prazoMedioDias: string;
  avaliacao: number;
  observacoes: string;
  ativo: boolean;
};

export function FornecedorForm({
  fornecedor,
  compact,
  onSuccess,
}: {
  fornecedor?: Partial<Omit<Values, "prazoMedioDias" | "avaliacao">> & { id: string; prazoMedioDias?: number | null; avaliacao?: number | null };
  compact?: boolean;
  onSuccess?: (criado?: { id: string; nome: string }) => void;
}) {
  const router = useRouter();
  const form = useForm<Values>({
    defaultValues: {
      nome: fornecedor?.nome ?? "",
      cnpj: fornecedor?.cnpj ?? "",
      telefone: fornecedor?.telefone ?? "",
      email: fornecedor?.email ?? "",
      categoria: fornecedor?.categoria ?? "",
      prazoMedioDias: fornecedor?.prazoMedioDias != null ? String(fornecedor.prazoMedioDias) : "",
      avaliacao: fornecedor?.avaliacao ?? 3,
      observacoes: fornecedor?.observacoes ?? "",
      ativo: fornecedor?.ativo ?? true,
    },
  });
  const avaliacao = form.watch("avaliacao");

  async function onSubmit(values: Values) {
    const response = await fetch(fornecedor ? `/api/fornecedores/${fornecedor.id}` : "/api/fornecedores", {
      method: fornecedor ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });

    if (!response.ok) {
      toast.error(await erroDaResposta(response, "Não foi possível salvar o fornecedor."));
      return;
    }

    const criado = fornecedor ? undefined : ((await response.json()) as { id: string; nome: string });
    toast.success(fornecedor ? "Fornecedor salvo." : "Fornecedor cadastrado.");
    onSuccess?.(criado);
    if (!compact) {
      router.push("/fornecedores");
      router.refresh();
    }
  }

  const span = compact ? "" : "sm:col-span-2";

  return (
    <form className={cn("grid gap-4", !compact && "sm:grid-cols-2")} onSubmit={form.handleSubmit(onSubmit)}>
      <div className={span}>
        <Label htmlFor="for-nome" required>
          Nome
        </Label>
        <Input id="for-nome" aria-invalid={!!form.formState.errors.nome} {...form.register("nome", { required: "Informe o nome" })} />
        <FieldError message={form.formState.errors.nome?.message} />
      </div>
      <div>
        <Label htmlFor="for-cat">Categoria</Label>
        <Select id="for-cat" {...form.register("categoria")}>
          <option value="">Sem categoria</option>
          {categoriasFornecedor.map((categoria) => (
            <option key={categoria} value={categoria}>
              {categoria}
            </option>
          ))}
        </Select>
      </div>
      <div>
        <Label htmlFor="for-tel">Telefone</Label>
        <Input id="for-tel" inputMode="tel" {...form.register("telefone")} />
      </div>
      {!compact ? (
        <>
          <div>
            <Label htmlFor="for-cnpj">CNPJ</Label>
            <Input id="for-cnpj" {...form.register("cnpj")} />
          </div>
          <div>
            <Label htmlFor="for-email">E-mail</Label>
            <Input id="for-email" type="email" {...form.register("email")} />
          </div>
          <div>
            <Label htmlFor="for-prazo">Prazo médio de entrega (dias)</Label>
            <Input id="for-prazo" type="number" min={0} {...form.register("prazoMedioDias")} />
          </div>
          <div>
            <span className="mb-1.5 block text-sm font-medium">Avaliação</span>
            <div className="flex h-10 items-center gap-1" role="radiogroup" aria-label="Avaliação">
              {[1, 2, 3, 4, 5].map((nota) => (
                <button
                  key={nota}
                  type="button"
                  role="radio"
                  aria-checked={avaliacao === nota}
                  aria-label={`${nota} de 5`}
                  onClick={() => form.setValue("avaliacao", nota)}
                  className="rounded p-0.5 text-[#C9961A]"
                >
                  <Star className={cn("h-5 w-5", nota <= avaliacao && "fill-current")} />
                </button>
              ))}
            </div>
          </div>
          <div className={span}>
            <Label htmlFor="for-obs">Observações</Label>
            <Textarea id="for-obs" {...form.register("observacoes")} />
          </div>
        </>
      ) : null}
      <div className={span}>
        <Button type="submit" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? "Salvando…" : fornecedor ? "Salvar fornecedor" : "Cadastrar fornecedor"}
        </Button>
      </div>
    </form>
  );
}
