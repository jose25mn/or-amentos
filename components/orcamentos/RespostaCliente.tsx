"use client";

import { Check, Printer, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { FieldError, Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { responderOrcamentoAction } from "@/lib/actions/conta";

export function RespostaCliente({
  token,
  numero,
  empresa,
  telefoneEmpresa,
  estado,
}: {
  token: string;
  numero: string;
  empresa: string;
  telefoneEmpresa: string | null;
  estado: "aberto" | "vencido" | "respondido" | "fechado";
}) {
  const router = useRouter();
  const [decisao, setDecisao] = useState<"APROVAR" | "RECUSAR" | null>(null);
  const [nome, setNome] = useState("");
  const [comentario, setComentario] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, startTransition] = useTransition();

  function enviar() {
    if (!decisao) return;
    setErro(null);
    startTransition(async () => {
      const resultado = await responderOrcamentoAction(token, { decisao, nome, comentario });
      if (!resultado.ok) {
        setErro(resultado.erro);
        return;
      }
      setDecisao(null);
      router.refresh();
    });
  }

  const contato = telefoneEmpresa ? `https://wa.me/${telefoneEmpresa.replace(/\D/g, "").replace(/^(?!55)/, "55")}` : null;

  return (
    <>
      <div className="no-print fixed inset-x-0 bottom-0 z-40 border-t bg-[var(--card)]/95 px-4 py-3 backdrop-blur sm:py-4">
        <div className="mx-auto flex max-w-[820px] flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {estado === "aberto" ? (
            <>
              <p className="text-sm text-[var(--muted-foreground)]">
                Orçamento nº {numero} de <strong className="text-[var(--foreground)]">{empresa}</strong>. Está de acordo?
              </p>
              <div className="grid grid-cols-[auto_1fr] gap-2 sm:flex">
                <Button variant="outline" onClick={() => setDecisao("RECUSAR")}>
                  <X /> Recusar
                </Button>
                <Button variant="success" onClick={() => setDecisao("APROVAR")}>
                  <Check /> Aprovar orçamento
                </Button>
              </div>
            </>
          ) : (
            <>
              <p className="text-sm text-[var(--muted-foreground)]">
                {estado === "vencido"
                  ? "A validade deste orçamento acabou. Fale com a empresa para receber uma versão atualizada."
                  : estado === "respondido"
                    ? "Resposta registrada. Obrigado!"
                    : "Este orçamento não está mais aberto para resposta."}
              </p>
              <div className="flex gap-2">
                {contato ? (
                  <a href={contato} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center rounded-md border border-[var(--border-strong)] px-4 text-sm font-semibold">
                    Falar com a empresa
                  </a>
                ) : null}
                <Button variant="outline" onClick={() => window.print()}>
                  <Printer /> Salvar PDF
                </Button>
              </div>
            </>
          )}
        </div>
      </div>

      <Dialog
        open={!!decisao}
        onClose={() => setDecisao(null)}
        title={decisao === "APROVAR" ? "Aprovar orçamento" : "Recusar orçamento"}
        description={
          decisao === "APROVAR"
            ? `${empresa} vai receber sua aprovação e entrar em contato para combinar o início.`
            : `Conte o motivo, se quiser. Isso ajuda ${empresa} a ajustar a proposta.`
        }
      >
        <div className="space-y-4">
          <div>
            <Label htmlFor="resp-nome" required>
              Seu nome
            </Label>
            <Input id="resp-nome" autoComplete="name" value={nome} onChange={(event) => setNome(event.target.value)} />
          </div>
          <div>
            <Label htmlFor="resp-com">{decisao === "APROVAR" ? "Observação (opcional)" : "Motivo (opcional)"}</Label>
            <Textarea id="resp-com" className="min-h-20" value={comentario} onChange={(event) => setComentario(event.target.value)} />
          </div>
          <FieldError message={erro ?? undefined} />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setDecisao(null)}>
              Voltar
            </Button>
            <Button
              disabled={pendente || nome.trim().length < 2}
              variant={decisao === "APROVAR" ? "success" : "destructive"}
              onClick={enviar}
            >
              {pendente ? "Enviando…" : decisao === "APROVAR" ? "Confirmar aprovação" : "Confirmar recusa"}
            </Button>
          </div>
        </div>
      </Dialog>
    </>
  );
}
