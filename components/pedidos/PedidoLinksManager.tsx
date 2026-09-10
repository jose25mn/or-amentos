"use client";

import { CalendarClock, Copy, Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { chamarApiPedido } from "@/components/pedidos/api";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { copiarTexto } from "@/lib/clipboard";
import { Switch } from "@/components/ui/switch";
import { formatDate, formatDatetimeLocal } from "@/lib/utils";
import type { LinkSolicitacaoRow } from "@/types";

export function PedidoLinksManager({ links }: { links: LinkSolicitacaoRow[] }) {
  const router = useRouter();
  const [novo, setNovo] = useState({ nome: "", setor: "", expiraEm: "" });
  const [criando, setCriando] = useState(false);
  const [excluindo, setExcluindo] = useState<LinkSolicitacaoRow | null>(null);
  const [criado, setCriado] = useState<string | null>(null);
  const [validade, setValidade] = useState<{ link: LinkSolicitacaoRow; data: string; salvando: boolean } | null>(null);

  function url(token: string) {
    return `${window.location.origin}/solicitar-pedido/${token}`;
  }

  async function copiar(token: string) {
    if (await copiarTexto(url(token))) toast.success("Link copiado.");
    else toast.info(`Copie o link: ${url(token)}`, { duration: 15000 });
  }

  async function criar(event: React.FormEvent) {
    event.preventDefault();
    setCriando(true);
    const result = await chamarApiPedido("/api/pedidos/links", "POST", novo);
    setCriando(false);
    if (result?.token) {
      const token = String(result.token);
      setNovo({ nome: "", setor: "", expiraEm: "" });
      setCriado(url(token));
      router.refresh();
      await copiar(token);
    }
  }

  async function alternar(link: LinkSolicitacaoRow) {
    const result = await chamarApiPedido(`/api/pedidos/links/${link.id}`, "PATCH", { ativo: !link.ativo });
    if (result) router.refresh();
  }

  async function salvarValidade(expiraEm: string | null) {
    if (!validade) return;
    setValidade((state) => (state ? { ...state, salvando: true } : state));
    const result = await chamarApiPedido(`/api/pedidos/links/${validade.link.id}`, "PATCH", { expiraEm });
    if (!result) {
      setValidade((state) => (state ? { ...state, salvando: false } : state));
      return;
    }
    toast.success(expiraEm ? "Validade atualizada." : "Validade removida: o link não expira mais.");
    setValidade(null);
    router.refresh();
  }

  async function excluir() {
    if (!excluindo) return;
    const result = await chamarApiPedido(`/api/pedidos/links/${excluindo.id}`, "DELETE");
    setExcluindo(null);
    if (result) router.refresh();
  }

  const hoje = () => {
    const agora = new Date();
    return new Date(agora.getTime() - agora.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  };

  const expirado = (link: LinkSolicitacaoRow) => !!link.expiraEm && new Date(link.expiraEm) < new Date();

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
      <Card className="h-fit hover:translate-y-0">
        <CardHeader>
          <CardTitle>Novo link</CardTitle>
          <p className="mt-1 text-sm text-[var(--muted-foreground)]">Crie um link para cada setor ou equipe. Os pedidos chegam identificados e o setor vem preenchido.</p>
        </CardHeader>
        <CardContent>
          <form className="space-y-4" onSubmit={criar}>
            <div>
              <Label required>Nome do link</Label>
              <Input required minLength={2} maxLength={120} value={novo.nome} placeholder="Ex.: Equipe de manutenção" onChange={(event) => setNovo((state) => ({ ...state, nome: event.target.value }))} />
            </div>
            <div>
              <Label>Setor</Label>
              <Input maxLength={80} value={novo.setor} placeholder="Preenchido automaticamente no pedido" onChange={(event) => setNovo((state) => ({ ...state, setor: event.target.value }))} />
            </div>
            <div>
              <Label>Válido até</Label>
              <Input type="date" min={hoje()} value={novo.expiraEm} onChange={(event) => setNovo((state) => ({ ...state, expiraEm: event.target.value }))} />
              <p className="mt-1 text-xs text-[var(--muted-foreground)]">Deixe em branco para não expirar.</p>
            </div>
            <Button type="submit" disabled={criando || novo.nome.trim().length < 2 || (!!novo.expiraEm && novo.expiraEm < hoje())} className="w-full">
              <Plus className="mr-1.5 h-4 w-4" />
              {criando ? "Criando..." : "Criar e copiar link"}
            </Button>
            {novo.expiraEm && novo.expiraEm < hoje() ? <p className="text-xs text-red-500">A validade não pode ser uma data que já passou.</p> : null}
          </form>
          {criado ? (
            <div className="mt-4 space-y-2 rounded-[22px] border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-950 dark:border-emerald-400/20 dark:bg-emerald-500/10 dark:text-emerald-100">
              <p className="font-medium">Link criado. Envie para o setor:</p>
              <Input readOnly value={criado} onFocus={(event) => event.currentTarget.select()} aria-label="Link criado" />
            </div>
          ) : null}
        </CardContent>
      </Card>

      <Card className="hover:translate-y-0">
        <CardHeader>
          <CardTitle>Links criados</CardTitle>
          <p className="mt-1 text-sm text-[var(--muted-foreground)]">
            O formulário geral <code className="rounded bg-slate-100 px-1 dark:bg-white/10">/solicitar-pedido</code> continua disponível para quem não tem um link próprio.
          </p>
        </CardHeader>
        <CardContent>
          {links.length ? (
            <ul className="divide-y divide-[var(--border)]/60">
              {links.map((link) => (
                <li key={link.id} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="font-medium">
                      {link.nome}
                      {link.setor ? <span className="font-normal text-[var(--muted-foreground)]"> · {link.setor}</span> : null}
                    </p>
                    <p className="text-xs text-[var(--muted-foreground)]">
                      {link.totalPedidos} pedido(s) · criado em {formatDate(link.criadoEm)}
                      {link.criadoPorNome ? ` por ${link.criadoPorNome}` : ""}
                      {link.expiraEm && !expirado(link) ? ` · válido até ${formatDate(link.expiraEm)}` : ""}
                      {!link.expiraEm ? " · sem validade" : ""}
                    </p>
                    {expirado(link) ? (
                      <p className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">
                        Expirou em {formatDate(link.expiraEm)}: não aceita pedidos. Altere a validade para voltar a usar.
                      </p>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-2 text-xs text-[var(--muted-foreground)]">
                      <Switch checked={link.ativo} onCheckedChange={() => void alternar(link)} />
                      {link.ativo ? "Ativo" : "Desativado"}
                    </div>
                    <Button
                      type="button"
                      variant={expirado(link) ? "default" : "ghost"}
                      size="sm"
                      title="Alterar validade"
                      onClick={() => setValidade({ link, data: link.expiraEm && !expirado(link) ? formatDatetimeLocal(link.expiraEm) : "", salvando: false })}
                    >
                      <CalendarClock className="mr-1 h-3.5 w-3.5" />
                      Validade
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={!link.ativo || expirado(link)}
                      title={expirado(link) ? "Link expirado: altere a validade" : !link.ativo ? "Link desativado" : "Copiar link"}
                      onClick={() => void copiar(link.token)}
                    >
                      <Copy className="mr-1 h-3.5 w-3.5" />
                      Copiar
                    </Button>
                    <Button type="button" variant="ghost" size="icon" title="Excluir link" onClick={() => setExcluindo(link)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-[var(--muted-foreground)]">Nenhum link criado ainda.</p>
          )}
        </CardContent>
      </Card>

      <Dialog
        open={!!validade}
        onClose={() => setValidade(null)}
        title={`Validade de "${validade?.link.nome ?? ""}"`}
        description="Depois da data escolhida o link para de aceitar pedidos. Sem validade, ele funciona até ser desativado."
      >
        {validade ? (
          <div className="space-y-4">
            <div>
              <Label>Válido até</Label>
              <Input type="date" min={hoje()} value={validade.data} onChange={(event) => setValidade((state) => (state ? { ...state, data: event.target.value } : state))} />
              {validade.data && validade.data < hoje() ? <p className="mt-1 text-xs text-red-500">Escolha uma data a partir de hoje.</p> : null}
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setValidade(null)}>
                Cancelar
              </Button>
              <Button type="button" variant="secondary" disabled={validade.salvando} onClick={() => void salvarValidade(null)}>
                Remover validade
              </Button>
              <Button type="button" disabled={validade.salvando || !validade.data || validade.data < hoje()} onClick={() => void salvarValidade(validade.data)}>
                Salvar data
              </Button>
            </div>
          </div>
        ) : null}
      </Dialog>

      <ConfirmDialog
        open={!!excluindo}
        onClose={() => setExcluindo(null)}
        title="Excluir link"
        description="O link para de funcionar. Os pedidos já enviados por ele são mantidos."
        onConfirm={() => void excluir()}
      />
    </div>
  );
}
