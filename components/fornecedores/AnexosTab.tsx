"use client";

import { Eye, Paperclip, Trash2, Upload, X } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export interface Anexo {
  id: string;
  nome: string;
  nomeArquivo: string;
  mimeType: string;
  tamanho: number;
  criadoEm: string;
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });
}

export function AnexosTab({
  fornecedorId,
  endpointBase,
  anexos,
  onAnexosChange,
}: {
  fornecedorId: string;
  endpointBase?: string;
  anexos: Anexo[];
  onAnexosChange: (anexos: Anexo[]) => void;
}) {
  const [nome, setNome] = useState("");
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const baseUrl = endpointBase ?? `/api/fornecedores/${fornecedorId}/anexos`;

  function clearFile() {
    setArquivo(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function handleUpload() {
    if (!arquivo) { toast.error("Selecione um arquivo"); return; }
    if (!nome.trim()) { toast.error("Informe o nome do anexo"); return; }

    setUploading(true);
    const formData = new FormData();
    formData.append("arquivo", arquivo);
    formData.append("nome", nome.trim());

    try {
      const res = await fetch(baseUrl, {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        toast.error((err as { error?: string }).error ?? "Erro ao enviar arquivo");
        return;
      }

      const novo: Anexo = await res.json();
      onAnexosChange([novo, ...anexos]);
      setNome("");
      clearFile();
      toast.success("Anexo enviado");
    } catch {
      toast.error("Erro ao enviar arquivo");
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(id: string) {
    setDeletingId(id);
    try {
      const res = await fetch(`${baseUrl}/${id}`, { method: "DELETE" });
      if (!res.ok) { toast.error("Erro ao excluir anexo"); return; }
      onAnexosChange(anexos.filter((a) => a.id !== id));
      toast.success("Anexo excluido");
    } catch {
      toast.error("Erro ao excluir anexo");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-5">
      {/* Upload form */}
      <div className="rounded-[16px] border border-white/30 bg-white/20 p-4 dark:border-white/10 dark:bg-white/5">
        <h3 className="mb-3 font-semibold">Enviar arquivo</h3>
        <div className="grid gap-3 md:grid-cols-[1fr_1fr_auto]">
          <div>
            <Label>Nome do anexo</Label>
            <Input
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Ex.: Contrato 2025"
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); handleUpload(); } }}
            />
          </div>
          <div>
            <Label>Arquivo</Label>
            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                onChange={(e) => setArquivo(e.target.files?.[0] ?? null)}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex h-10 w-full min-w-0 items-center gap-2 truncate rounded-[12px] border border-[var(--border)] bg-white/28 px-3 text-sm backdrop-blur-sm hover:bg-white/45 dark:bg-white/4 dark:hover:bg-white/7"
              >
                <Upload className="h-4 w-4 shrink-0 text-[var(--muted-foreground)]" />
                <span className="truncate text-[var(--muted-foreground)]">
                  {arquivo ? arquivo.name : "Selecionar arquivo"}
                </span>
              </button>
              {arquivo && (
                <button
                  type="button"
                  onClick={clearFile}
                  className="shrink-0 rounded-full p-1 hover:bg-white/30 dark:hover:bg-white/8"
                >
                  <X className="h-4 w-4 text-[var(--muted-foreground)]" />
                </button>
              )}
            </div>
            {arquivo && (
              <p className="mt-1 text-xs text-[var(--muted-foreground)]">{formatBytes(arquivo.size)}</p>
            )}
          </div>
          <div className="flex items-end">
            <Button
              type="button"
              onClick={handleUpload}
              disabled={uploading || !arquivo || !nome.trim()}
            >
              {uploading ? "Enviando..." : "Enviar"}
            </Button>
          </div>
        </div>
        <p className="mt-2 text-xs text-[var(--muted-foreground)]">
          Formatos aceitos: todos exceto .exe e .rar · Tamanho maximo: 20 MB
        </p>
      </div>

      {/* List */}
      {anexos.length === 0 ? (
        <div className="rounded-[16px] border border-dashed border-[var(--border)] p-10 text-center text-sm text-[var(--muted-foreground)]">
          Nenhum anexo ainda. Envie o primeiro arquivo acima.
        </div>
      ) : (
        <div className="grid gap-2">
          {anexos.map((anexo) => (
            <div
              key={anexo.id}
              className="flex items-center gap-3 rounded-[14px] border border-white/30 bg-white/20 px-4 py-3 dark:border-white/10 dark:bg-white/5"
            >
              <Paperclip className="h-5 w-5 shrink-0 text-[var(--muted-foreground)]" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{anexo.nome}</p>
                <p className="truncate text-xs text-[var(--muted-foreground)]">
                  {anexo.nomeArquivo} &middot; {formatBytes(anexo.tamanho)} &middot; {formatDate(anexo.criadoEm)}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <a
                  href={`${baseUrl}/${anexo.id}/view`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Button type="button" variant="outline" size="sm">
                    <Eye className="mr-1.5 h-3.5 w-3.5" />
                    Visualizar
                  </Button>
                </a>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-red-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/20"
                  onClick={() => handleDelete(anexo.id)}
                  disabled={deletingId === anexo.id}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
