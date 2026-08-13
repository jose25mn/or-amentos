"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Paperclip, Trash2, Upload, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { ReclameAquiCard } from "@/components/fornecedores/ReclameAquiCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { fornecedorSchema, type FornecedorInput } from "@/lib/validations/fornecedor";

const categorias = ["Materiais", "Serviços", "Equipamentos", "Tecnologia", "Outros"];

const BLOCKED_EXTENSIONS = new Set([
  ".exe", ".rar", ".bat", ".cmd", ".msi", ".msp",
  ".sh", ".ps1", ".vbs", ".vbe", ".scr", ".com", ".pif",
]);

const MAX_SIZE = 20 * 1024 * 1024;

type PendingAnexo = { key: string; nome: string; arquivo: File };

function formatBytes(bytes: number) {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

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
  const isCreate = !fornecedor;
  const showAnexos = isCreate && !compact;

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

  const cnpjInformado = form.watch("cnpj") ?? "";
  const nomeInformado = form.watch("nome") ?? "";

  // Pending attachments (only used in create mode)
  const [pendingAnexos, setPendingAnexos] = useState<PendingAnexo[]>([]);
  const [novoNome, setNovoNome] = useState("");
  const [novoArquivo, setNovoArquivo] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  function clearAnexoInput() {
    setNovoArquivo(null);
    setNovoNome("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function addPending() {
    if (!novoArquivo) { toast.error("Selecione um arquivo"); return; }
    if (!novoNome.trim()) { toast.error("Informe o nome do anexo"); return; }

    const ext = novoArquivo.name.slice(novoArquivo.name.lastIndexOf(".")).toLowerCase();
    if (BLOCKED_EXTENSIONS.has(ext)) { toast.error("Tipo de arquivo não permitido"); return; }
    if (novoArquivo.size > MAX_SIZE) { toast.error("Arquivo muito grande (máximo 20 MB)"); return; }

    setPendingAnexos((prev) => [
      ...prev,
      { key: `${Date.now()}-${Math.random()}`, nome: novoNome.trim(), arquivo: novoArquivo },
    ]);
    clearAnexoInput();
  }

  function removePending(key: string) {
    setPendingAnexos((prev) => prev.filter((a) => a.key !== key));
  }

  async function onSubmit(values: FornecedorInput) {
    const response = await fetch(
      fornecedor ? `/api/fornecedores/${fornecedor.id}` : "/api/fornecedores",
      {
        method: fornecedor ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      },
    );

    if (!response.ok) {
      toast.error("Não foi possível salvar o fornecedor.");
      return;
    }

    // Upload pending attachments after creation
    if (isCreate && pendingAnexos.length > 0) {
      const { id: newId } = await response.json();
      const results = await Promise.allSettled(
        pendingAnexos.map(({ nome, arquivo }) => {
          const fd = new FormData();
          fd.append("nome", nome);
          fd.append("arquivo", arquivo);
          return fetch(`/api/fornecedores/${newId}/anexos`, { method: "POST", body: fd });
        }),
      );
      const failed = results.filter((r) => r.status === "rejected").length;
      if (failed > 0) toast.warning(`${failed} anexo(s) não puderam ser enviados`);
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
        {/* Fornecedor ja salvo com CNPJ ja chega com a reputacao carregada. */}
        <ReclameAquiCard cnpj={cnpjInformado} nome={nomeInformado} autoConsultar={!isCreate} />
      </div>

      {showAnexos && (
        <div className="md:col-span-2">
          <div className="rounded-[16px] border border-white/30 bg-white/20 p-4 dark:border-white/10 dark:bg-white/5">
            <h3 className="mb-3 font-semibold">Anexos <span className="text-sm font-normal text-[var(--muted-foreground)]">(opcional)</span></h3>

            {/* Add attachment row */}
            <div className="grid gap-3 md:grid-cols-[1fr_1fr_auto]">
              <div>
                <Label>Nome do anexo</Label>
                <Input
                  value={novoNome}
                  onChange={(e) => setNovoNome(e.target.value)}
                  placeholder="Ex.: Contrato 2025"
                  onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addPending(); } }}
                />
              </div>
              <div>
                <Label>Arquivo</Label>
                <div className="flex items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    className="hidden"
                    onChange={(e) => setNovoArquivo(e.target.files?.[0] ?? null)}
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex h-10 w-full min-w-0 items-center gap-2 truncate rounded-[12px] border border-[var(--border)] bg-white/28 px-3 text-sm backdrop-blur-sm hover:bg-white/45 dark:bg-white/4 dark:hover:bg-white/7"
                  >
                    <Upload className="h-4 w-4 shrink-0 text-[var(--muted-foreground)]" />
                    <span className="truncate text-[var(--muted-foreground)]">
                      {novoArquivo ? novoArquivo.name : "Selecionar arquivo"}
                    </span>
                  </button>
                  {novoArquivo && (
                    <button
                      type="button"
                      onClick={clearAnexoInput}
                      className="shrink-0 rounded-full p-1 hover:bg-white/30 dark:hover:bg-white/8"
                    >
                      <X className="h-4 w-4 text-[var(--muted-foreground)]" />
                    </button>
                  )}
                </div>
                {novoArquivo && (
                  <p className="mt-1 text-xs text-[var(--muted-foreground)]">{formatBytes(novoArquivo.size)}</p>
                )}
              </div>
              <div className="flex items-end">
                <Button
                  type="button"
                  variant="outline"
                  onClick={addPending}
                  disabled={!novoArquivo || !novoNome.trim()}
                >
                  Adicionar
                </Button>
              </div>
            </div>

            <p className="mt-2 text-xs text-[var(--muted-foreground)]">
              Formatos aceitos: todos exceto .exe e .rar · Máximo 20 MB por arquivo
            </p>

            {/* Pending list */}
            {pendingAnexos.length > 0 && (
              <div className="mt-3 grid gap-2">
                {pendingAnexos.map((a) => (
                  <div
                    key={a.key}
                    className="flex items-center gap-3 rounded-[12px] border border-white/30 bg-white/30 px-3 py-2 dark:border-white/10 dark:bg-white/5"
                  >
                    <Paperclip className="h-4 w-4 shrink-0 text-[var(--muted-foreground)]" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{a.nome}</p>
                      <p className="truncate text-xs text-[var(--muted-foreground)]">
                        {a.arquivo.name} · {formatBytes(a.arquivo.size)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removePending(a.key)}
                      className="shrink-0 rounded-full p-1 text-red-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/20"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <div className={compact ? "" : "md:col-span-2"}>
        <Button type="submit" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting
            ? "Salvando..."
            : isCreate && pendingAnexos.length > 0
              ? `Salvar fornecedor + ${pendingAnexos.length} anexo${pendingAnexos.length > 1 ? "s" : ""}`
              : "Salvar fornecedor"}
        </Button>
      </div>
    </form>
  );
}
