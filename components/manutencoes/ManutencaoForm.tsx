"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { PrioridadeManutencao, StatusManutencao } from "@prisma/client";
import { Paperclip, Trash2, Upload, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { AnexosTab, type Anexo } from "@/components/fornecedores/AnexosTab";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { manutencaoStatusLabels, prioridadeManutencaoLabels } from "@/lib/data";
import { formatDatetimeLocal } from "@/lib/utils";
import { manutencaoSchema, type ManutencaoInput } from "@/lib/validations/manutencao";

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

export function ManutencaoForm({
  manutencao,
  initialAnexos = [],
}: {
  manutencao?: Partial<ManutencaoInput> & { id: string };
  initialAnexos?: Anexo[];
}) {
  const router = useRouter();
  const isCreate = !manutencao;
  const [anexos, setAnexos] = useState<Anexo[]>(initialAnexos);
  const [pendingAnexos, setPendingAnexos] = useState<PendingAnexo[]>([]);
  const [novoNome, setNovoNome] = useState("");
  const [novoArquivo, setNovoArquivo] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const form = useForm<ManutencaoInput>({
    resolver: zodResolver(manutencaoSchema) as never,
    mode: "onChange",
    defaultValues: {
      titulo: manutencao?.titulo ?? "",
      equipamento: manutencao?.equipamento ?? "",
      local: manutencao?.local ?? "",
      responsavel: manutencao?.responsavel ?? "",
      status: manutencao?.status ?? StatusManutencao.ABERTA,
      prioridade: manutencao?.prioridade ?? PrioridadeManutencao.MEDIA,
      dataAbertura: manutencao?.dataAbertura ? formatDatetimeLocal(manutencao.dataAbertura) : formatDatetimeLocal(new Date()),
      previsaoConclusao: manutencao?.previsaoConclusao ? formatDatetimeLocal(manutencao.previsaoConclusao) : "",
      dataConclusao: manutencao?.dataConclusao ? formatDatetimeLocal(manutencao.dataConclusao) : "",
      descricao: manutencao?.descricao ?? "",
      observacoes: manutencao?.observacoes ?? "",
    },
  });

  const status = form.watch("status");

  function clearAnexoInput() {
    setNovoArquivo(null);
    setNovoNome("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function addPending() {
    if (!novoArquivo) { toast.error("Selecione um arquivo"); return; }
    if (!novoNome.trim()) { toast.error("Informe o nome do anexo"); return; }

    const ext = novoArquivo.name.slice(novoArquivo.name.lastIndexOf(".")).toLowerCase();
    if (BLOCKED_EXTENSIONS.has(ext)) { toast.error("Tipo de arquivo nao permitido"); return; }
    if (novoArquivo.size > MAX_SIZE) { toast.error("Arquivo muito grande (maximo 20 MB)"); return; }

    setPendingAnexos((prev) => [
      ...prev,
      { key: `${Date.now()}-${Math.random()}`, nome: novoNome.trim(), arquivo: novoArquivo },
    ]);
    clearAnexoInput();
  }

  function removePending(key: string) {
    setPendingAnexos((prev) => prev.filter((anexo) => anexo.key !== key));
  }

  async function onSubmit(values: ManutencaoInput) {
    const response = await fetch(manutencao ? `/api/manutencoes/${manutencao.id}` : "/api/manutencoes", {
      method: manutencao ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });

    if (!response.ok) {
      toast.error("Nao foi possivel salvar a manutencao.");
      return;
    }

    if (isCreate && pendingAnexos.length > 0) {
      const { id: newId } = await response.json();
      const results = await Promise.allSettled(
        pendingAnexos.map(({ nome, arquivo }) => {
          const formData = new FormData();
          formData.append("nome", nome);
          formData.append("arquivo", arquivo);
          return fetch(`/api/manutencoes/${newId}/anexos`, { method: "POST", body: formData }).then((uploadResponse) => {
            if (!uploadResponse.ok) throw new Error("Upload failed");
            return uploadResponse;
          });
        }),
      );
      const failed = results.filter((result) => result.status === "rejected").length;
      if (failed > 0) toast.warning(`${failed} anexo(s) nao puderam ser enviados`);
    }

    toast.success(manutencao ? "Manutencao atualizada." : "Manutencao criada.");
    router.push("/manutencoes");
    router.refresh();
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{manutencao ? "Editar manutencao" : "Nova manutencao"}</CardTitle>
      </CardHeader>
      <CardContent>
        <form className="grid gap-4 md:grid-cols-2" onSubmit={form.handleSubmit(onSubmit)}>
          <div>
            <Label required>Titulo</Label>
            <Input {...form.register("titulo")} />
            <FieldError message={form.formState.errors.titulo?.message} />
          </div>
          <div>
            <Label required>Equipamento</Label>
            <Input {...form.register("equipamento")} />
            <FieldError message={form.formState.errors.equipamento?.message} />
          </div>
          <div>
            <Label>Local</Label>
            <Input {...form.register("local")} />
          </div>
          <div>
            <Label>Responsavel</Label>
            <Input {...form.register("responsavel")} />
          </div>
          <div>
            <Label required>Status</Label>
            <Select {...form.register("status")}>
              {Object.values(StatusManutencao).map((item) => (
                <option key={item} value={item}>
                  {manutencaoStatusLabels[item]}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label required>Prioridade</Label>
            <Select {...form.register("prioridade")}>
              {Object.values(PrioridadeManutencao).map((item) => (
                <option key={item} value={item}>
                  {prioridadeManutencaoLabels[item]}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label required>Data de abertura</Label>
            <Input type="date" {...form.register("dataAbertura")} />
            <FieldError message={form.formState.errors.dataAbertura?.message} />
          </div>
          <div>
            <Label>Previsao de conclusao</Label>
            <Input type="date" {...form.register("previsaoConclusao")} />
          </div>
          {status === StatusManutencao.CONCLUIDA ? (
            <div>
              <Label required>Data de conclusao</Label>
              <Input type="date" {...form.register("dataConclusao")} />
              <FieldError message={form.formState.errors.dataConclusao?.message} />
            </div>
          ) : null}
          <div className="md:col-span-2">
            <Label>Descricao</Label>
            <Textarea {...form.register("descricao")} />
          </div>
          <div className="md:col-span-2">
            <Label>Observacoes</Label>
            <Textarea {...form.register("observacoes")} />
          </div>
          <div className="md:col-span-2">
            {isCreate ? (
              <div className="rounded-[16px] border border-white/30 bg-white/20 p-4 dark:border-white/10 dark:bg-white/5">
                <h3 className="mb-3 font-semibold">Anexos <span className="text-sm font-normal text-[var(--muted-foreground)]">(opcional)</span></h3>
                <div className="grid gap-3 md:grid-cols-[1fr_1fr_auto]">
                  <div>
                    <Label>Nome do anexo</Label>
                    <Input
                      value={novoNome}
                      onChange={(event) => setNovoNome(event.target.value)}
                      placeholder="Ex.: Laudo tecnico"
                      onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); addPending(); } }}
                    />
                  </div>
                  <div>
                    <Label>Arquivo</Label>
                    <div className="flex items-center gap-2">
                      <input
                        ref={fileInputRef}
                        type="file"
                        className="hidden"
                        onChange={(event) => setNovoArquivo(event.target.files?.[0] ?? null)}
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
                    <Button type="button" variant="outline" onClick={addPending} disabled={!novoArquivo || !novoNome.trim()}>
                      Adicionar
                    </Button>
                  </div>
                </div>
                <p className="mt-2 text-xs text-[var(--muted-foreground)]">
                  Formatos aceitos: todos exceto .exe e .rar &middot; Maximo 20 MB por arquivo
                </p>
                {pendingAnexos.length > 0 && (
                  <div className="mt-3 grid gap-2">
                    {pendingAnexos.map((anexo) => (
                      <div
                        key={anexo.key}
                        className="flex items-center gap-3 rounded-[12px] border border-white/30 bg-white/30 px-3 py-2 dark:border-white/10 dark:bg-white/5"
                      >
                        <Paperclip className="h-4 w-4 shrink-0 text-[var(--muted-foreground)]" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">{anexo.nome}</p>
                          <p className="truncate text-xs text-[var(--muted-foreground)]">
                            {anexo.arquivo.name} &middot; {formatBytes(anexo.arquivo.size)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removePending(anexo.key)}
                          className="shrink-0 rounded-full p-1 text-red-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/20"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <AnexosTab
                fornecedorId={manutencao.id}
                endpointBase={`/api/manutencoes/${manutencao.id}/anexos`}
                anexos={anexos}
                onAnexosChange={setAnexos}
              />
            )}
          </div>
          <div className="md:col-span-2 flex justify-end">
            <Button type="submit" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting
                ? "Salvando..."
                : isCreate && pendingAnexos.length > 0
                  ? `Salvar manutencao + ${pendingAnexos.length} anexo${pendingAnexos.length > 1 ? "s" : ""}`
                  : "Salvar manutencao"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

function FieldError({ message }: { message?: string }) {
  return message ? <p className="mt-1 text-xs text-red-500">{message}</p> : null;
}
