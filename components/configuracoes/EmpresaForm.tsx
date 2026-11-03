"use client";

import { ImageUp, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useRef, useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FieldError, FieldHint, Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { salvarEmpresaAction } from "@/lib/actions/conta";
import type { EmpresaInput } from "@/lib/validations/empresa";

type Values = {
  nome: string;
  cnpj: string;
  telefone: string;
  email: string;
  endereco: string;
  cidade: string;
  logoUrl: string;
  validadeOrcamentoDias: number;
  termosOrcamento: string;
};

/** Reduz a logo para no máximo 320px e guarda como data URL (sem precisar de storage). */
async function lerLogo(arquivo: File): Promise<string> {
  const url = URL.createObjectURL(arquivo);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = url;
    });
    const escala = Math.min(1, 320 / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.width * escala);
    canvas.height = Math.round(img.height * escala);
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL(arquivo.type === "image/jpeg" ? "image/jpeg" : "image/png", 0.9);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function EmpresaForm({ empresa }: { empresa: EmpresaInput }) {
  const router = useRouter();
  const { update } = useSession();
  const arquivo = useRef<HTMLInputElement>(null);
  const [pendente, startTransition] = useTransition();
  const form = useForm<Values>({
    defaultValues: {
      nome: empresa.nome,
      cnpj: empresa.cnpj ?? "",
      telefone: empresa.telefone ?? "",
      email: empresa.email ?? "",
      endereco: empresa.endereco ?? "",
      cidade: empresa.cidade ?? "",
      logoUrl: empresa.logoUrl ?? "",
      validadeOrcamentoDias: Number(empresa.validadeOrcamentoDias ?? 15),
      termosOrcamento: empresa.termosOrcamento ?? "",
    },
  });
  const logo = form.watch("logoUrl");

  function salvar(values: Values) {
    startTransition(async () => {
      const resultado = await salvarEmpresaAction(values);
      if (!resultado.ok) {
        toast.error(resultado.erro);
        return;
      }
      await update({ empresaNome: values.nome });
      toast.success("Dados da empresa salvos.");
      router.refresh();
    });
  }

  return (
    <form onSubmit={form.handleSubmit(salvar)} className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
      <section className="grid gap-4 rounded-[10px] border bg-[var(--card)] p-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <h2 className="text-base font-semibold">Dados que aparecem no orçamento</h2>
          <p className="text-sm text-[var(--muted-foreground)]">O cliente vê essas informações no topo de cada orçamento.</p>
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="emp-nome" required>
            Nome da empresa
          </Label>
          <Input id="emp-nome" {...form.register("nome", { required: "Informe o nome", minLength: { value: 2, message: "Nome muito curto" } })} />
          <FieldError message={form.formState.errors.nome?.message} />
        </div>
        <div>
          <Label htmlFor="emp-cnpj">CNPJ</Label>
          <Input id="emp-cnpj" {...form.register("cnpj")} />
        </div>
        <div>
          <Label htmlFor="emp-tel">Telefone / WhatsApp</Label>
          <Input id="emp-tel" inputMode="tel" {...form.register("telefone")} />
        </div>
        <div>
          <Label htmlFor="emp-email">E-mail</Label>
          <Input id="emp-email" type="email" {...form.register("email")} />
        </div>
        <div>
          <Label htmlFor="emp-cidade">Cidade</Label>
          <Input id="emp-cidade" placeholder="Ex.: Criciúma, SC" {...form.register("cidade")} />
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="emp-end">Endereço</Label>
          <Input id="emp-end" {...form.register("endereco")} />
        </div>
        <div className="sm:col-span-2 border-t pt-4">
          <h2 className="text-base font-semibold">Padrões do orçamento</h2>
        </div>
        <div>
          <Label htmlFor="emp-val">Validade padrão (dias)</Label>
          <Input id="emp-val" type="number" min={1} max={365} {...form.register("validadeOrcamentoDias", { valueAsNumber: true })} />
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="emp-termos">Condições padrão</Label>
          <Textarea id="emp-termos" {...form.register("termosOrcamento")} />
          <FieldHint>Entra automaticamente em todo orçamento novo. Dá para mudar em cada um.</FieldHint>
        </div>
      </section>

      <aside className="space-y-4">
        <section className="rounded-[10px] border bg-[var(--card)] p-5">
          <h2 className="mb-3 text-base font-semibold">Logo</h2>
          <div className="flex aspect-square w-full items-center justify-center rounded-md border border-dashed border-[var(--border-strong)] bg-[var(--muted)]/40 p-4">
            {logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={logo} alt="Logo da empresa" className="max-h-full max-w-full object-contain" />
            ) : (
              <span className="text-sm text-[var(--muted-foreground)]">Sem logo</span>
            )}
          </div>
          <input
            ref={arquivo}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={async (event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              if (file.size > 5 * 1024 * 1024) {
                toast.error("Imagem muito grande. Use uma de até 5 MB.");
                return;
              }
              form.setValue("logoUrl", await lerLogo(file), { shouldDirty: true });
            }}
          />
          <div className="mt-3 flex gap-2">
            <Button variant="outline" className="flex-1" onClick={() => arquivo.current?.click()}>
              <ImageUp /> {logo ? "Trocar" : "Enviar logo"}
            </Button>
            {logo ? (
              <Button variant="ghost" size="icon" aria-label="Remover logo" onClick={() => form.setValue("logoUrl", "", { shouldDirty: true })}>
                <X />
              </Button>
            ) : null}
          </div>
          <FieldHint>PNG ou JPG. Fundo transparente fica melhor.</FieldHint>
        </section>
        <Button type="submit" size="lg" className="w-full" disabled={pendente}>
          {pendente ? "Salvando…" : "Salvar dados da empresa"}
        </Button>
      </aside>
    </form>
  );
}
