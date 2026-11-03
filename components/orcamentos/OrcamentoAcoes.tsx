"use client";

import type { StatusOrcamento } from "@prisma/client";
import { Copy, CopyPlus, Link2, Mail, MoreHorizontal, Pencil, Printer, Send, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { Button, buttonClasses } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Dropdown, DropdownItem } from "@/components/ui/dropdown";
import { Input } from "@/components/ui/input";
import { orcamentoStatusLabels, orcamentoStatusOrdem } from "@/lib/labels";
import { erroDaResposta } from "@/lib/utils";

type Props = {
  id: string;
  token: string;
  numero: string;
  titulo: string;
  valor: string;
  status: StatusOrcamento;
  empresaNome: string;
  cliente: { nome: string; telefone: string | null; email: string | null };
  podeEditar: boolean;
};

function soDigitos(telefone: string) {
  const digitos = telefone.replace(/\D/g, "");
  if (!digitos) return "";
  return digitos.length <= 11 ? `55${digitos}` : digitos;
}

export function OrcamentoAcoes(props: Props) {
  const router = useRouter();
  const [enviar, setEnviar] = useState(false);
  const [excluir, setExcluir] = useState(false);

  const link = typeof window !== "undefined" ? `${window.location.origin}/p/${props.token}` : `/p/${props.token}`;
  const mensagem = `Olá, ${props.cliente.nome.split(" ")[0]}! Segue o orçamento nº ${props.numero} (${props.titulo}) da ${props.empresaNome}, no valor de ${props.valor}. Você pode ver os detalhes e aprovar por aqui: ${link}`;

  async function patch(body: object) {
    const response = await fetch(`/api/orcamentos/${props.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!response.ok) throw new Error(await erroDaResposta(response, "Não foi possível concluir."));
    return response.json();
  }

  async function marcarEnviado() {
    if (props.status !== "EM_ANALISE" || !props.podeEditar) return;
    await patch({ acao: "enviado" }).catch(() => undefined);
    router.refresh();
  }

  async function copiar() {
    await navigator.clipboard.writeText(link);
    toast.success("Link copiado.");
    await marcarEnviado();
  }

  async function mudarStatus(status: StatusOrcamento) {
    try {
      await patch({ acao: "status", status });
      toast.success(`Marcado como ${orcamentoStatusLabels[status].toLowerCase()}.`);
      router.refresh();
    } catch (error) {
      toast.error((error as Error).message);
    }
  }

  async function duplicar() {
    try {
      const { id } = (await patch({ acao: "duplicar" })) as { id: string };
      toast.success("Cópia criada como rascunho.");
      router.push(`/orcamentos/${id}/editar`);
    } catch (error) {
      toast.error((error as Error).message);
    }
  }

  async function remover() {
    const response = await fetch(`/api/orcamentos/${props.id}`, { method: "DELETE" });
    if (!response.ok) {
      toast.error(await erroDaResposta(response, "Não foi possível excluir."));
      return;
    }
    toast.success("Orçamento excluído.");
    router.push("/orcamentos");
    router.refresh();
  }

  const whatsapp = `https://wa.me/${props.cliente.telefone ? soDigitos(props.cliente.telefone) : ""}?text=${encodeURIComponent(mensagem)}`;
  const email = `mailto:${props.cliente.email ?? ""}?subject=${encodeURIComponent(`Orçamento nº ${props.numero} — ${props.empresaNome}`)}&body=${encodeURIComponent(mensagem)}`;

  return (
    <>
      <div className="no-print flex flex-wrap items-center gap-2">
        <Button onClick={() => setEnviar(true)}>
          <Send /> Enviar ao cliente
        </Button>
        <Button variant="outline" onClick={() => window.print()}>
          <Printer /> Baixar PDF
        </Button>
        {props.podeEditar ? (
          <>
            <Link href={`/orcamentos/${props.id}/editar`} className={buttonClasses({ variant: "outline" })}>
              <Pencil /> Editar
            </Link>
            <Dropdown
              label="Mais ações"
              trigger={
                <span className={buttonClasses({ variant: "outline", size: "icon" })}>
                  <MoreHorizontal />
                </span>
              }
            >
              <DropdownItem onClick={duplicar}>
                <CopyPlus /> Duplicar
              </DropdownItem>
              <p className="px-2.5 pb-1 pt-2 text-xs text-[var(--muted-foreground)]">Marcar como</p>
              {orcamentoStatusOrdem
                .filter((status) => status !== props.status)
                .map((status) => (
                  <DropdownItem key={status} onClick={() => mudarStatus(status)}>
                    {orcamentoStatusLabels[status]}
                  </DropdownItem>
                ))}
              <div className="my-1 border-t" />
              <DropdownItem tone="danger" onClick={() => setExcluir(true)}>
                <Trash2 /> Excluir
              </DropdownItem>
            </Dropdown>
          </>
        ) : null}
      </div>

      <Dialog open={enviar} onClose={() => setEnviar(false)} title="Enviar ao cliente" description="O cliente abre o link, vê o orçamento e aprova ou recusa — sem precisar de conta.">
        <div className="space-y-4">
          <div className="flex gap-2">
            <Input readOnly value={link} aria-label="Link do orçamento" onFocus={(event) => event.target.select()} />
            <Button variant="outline" onClick={copiar} aria-label="Copiar link">
              <Copy />
            </Button>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <a href={whatsapp} target="_blank" rel="noreferrer" onClick={marcarEnviado} className={buttonClasses({ variant: "success" })}>
              <WhatsappIcon /> WhatsApp
            </a>
            <a href={email} onClick={marcarEnviado} className={buttonClasses({ variant: "outline" })}>
              <Mail /> E-mail
            </a>
          </div>
          <a href={`/p/${props.token}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm text-[var(--primary)] hover:underline">
            <Link2 className="h-4 w-4" /> Ver como o cliente vê
          </a>
          {!props.cliente.telefone ? (
            <p className="text-xs text-[var(--muted-foreground)]">O cliente não tem telefone cadastrado: o WhatsApp vai abrir para você escolher o contato.</p>
          ) : null}
        </div>
      </Dialog>

      <ConfirmDialog
        open={excluir}
        onClose={() => setExcluir(false)}
        title={`Excluir orçamento nº ${props.numero}?`}
        description="O link enviado ao cliente para de funcionar. Essa ação não pode ser desfeita."
        onConfirm={remover}
      />
    </>
  );
}

function WhatsappIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden fill="currentColor">
      <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2c0 1.3.9 2.5 1.1 2.7.1.2 1.9 2.9 4.6 4 1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.2-.2-.5-.3Z" />
    </svg>
  );
}
