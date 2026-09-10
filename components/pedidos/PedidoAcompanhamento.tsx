"use client";

import { StatusPedido } from "@prisma/client";
import { AlertTriangle, Pencil } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { PedidoPublicCard, PedidoPublicForm, type PedidoFormValues } from "@/components/pedidos/PedidoPublicForm";
import { PedidoStatusBadge } from "@/components/pedidos/PedidoStatusBadge";
import { PedidoTimeline } from "@/components/pedidos/PedidoTimeline";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { formatDate, formatDatetimeLocal } from "@/lib/utils";
import type { PedidoPublicoView } from "@/types";

const CANCELAVEIS: StatusPedido[] = [StatusPedido.SOLICITADO, StatusPedido.EM_ANALISE, StatusPedido.AJUSTE_SOLICITADO, StatusPedido.EM_COTACAO];

const mensagens: Partial<Record<StatusPedido, string>> = {
  SOLICITADO: "Seu pedido foi recebido e aguarda o responsável.",
  EM_ANALISE: "O responsável está analisando o seu pedido.",
  EM_COTACAO: "O pedido está sendo orçado com fornecedores.",
  APROVADO: "Pedido aprovado. A compra foi encaminhada.",
  ATENDIDO: "Material recebido. Pedido concluído.",
  RECUSADO: "O pedido foi recusado.",
  CANCELADO: "O pedido foi cancelado.",
};

export function PedidoAcompanhamento({ token, pedido }: { token: string; pedido: PedidoPublicoView }) {
  const router = useRouter();
  const [editando, setEditando] = useState(false);
  const [cancelando, setCancelando] = useState(false);
  const [motivoCancelamento, setMotivoCancelamento] = useState("");
  const [enviandoCancelamento, setEnviandoCancelamento] = useState(false);
  const aguardandoAjuste = pedido.status === StatusPedido.AJUSTE_SOLICITADO;

  async function cancelar() {
    setEnviandoCancelamento(true);
    const response = await fetch(`/api/public/pedidos/${token}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ acao: "cancelar", motivo: motivoCancelamento }),
    });
    setEnviandoCancelamento(false);
    if (!response.ok) {
      const body = await response.json().catch(() => null);
      toast.error(body?.error ?? "Nao foi possivel cancelar.");
      return;
    }
    toast.success("Pedido cancelado.");
    setCancelando(false);
    router.refresh();
  }

  if (editando) {
    const valores: PedidoFormValues = {
      solicitanteNome: pedido.solicitanteNome,
      solicitanteEmail: pedido.solicitanteEmail ?? "",
      solicitanteTelefone: pedido.solicitanteTelefone ?? "",
      setor: pedido.setor ?? "",
      dataPedido: formatDatetimeLocal(pedido.dataPedido),
      prazoEntrega: formatDatetimeLocal(pedido.prazoEntrega),
      fornecedorSugerido: pedido.fornecedorSugerido ?? "",
      motivo: pedido.motivo,
      observacoesSolicitante: pedido.observacoesSolicitante ?? "",
      itens: pedido.itens.map((item) => ({ id: item.id, quantidade: item.quantidade, unidade: item.unidade, descricao: item.descricao })),
      website: "",
    };
    return (
      <PedidoPublicCard titulo={`Ajustar pedido ${pedido.codigo}`} subtitulo={pedido.motivoDecisao ? `Pedido do responsável: ${pedido.motivoDecisao}` : undefined}>
        <PedidoPublicForm
          modo="ajuste"
          token={token}
          valores={valores}
          onConcluido={() => {
            setEditando(false);
            router.refresh();
          }}
        />
      </PedidoPublicCard>
    );
  }

  return (
    <PedidoPublicCard
      titulo={`Pedido ${pedido.codigo}`}
      subtitulo={
        <span>
          Enviado por {pedido.solicitanteNome}
          {pedido.setor ? ` (${pedido.setor})` : ""} em {formatDate(pedido.dataPedido)}
        </span>
      }
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center gap-3">
          <PedidoStatusBadge status={pedido.status} className="px-3 py-1.5 text-sm" />
          <p className="text-sm text-[var(--muted-foreground)]">{mensagens[pedido.status]}</p>
        </div>

        {aguardandoAjuste ? (
          <div className="rounded-[22px] border border-orange-200 bg-orange-50 p-4 text-sm text-orange-950 dark:border-orange-400/20 dark:bg-orange-500/10 dark:text-orange-100">
            <div className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <div className="space-y-2">
                <p className="font-medium">O responsável pediu um ajuste no pedido.</p>
                {pedido.motivoDecisao ? <p className="whitespace-pre-line">{pedido.motivoDecisao}</p> : null}
                <Button type="button" size="sm" onClick={() => setEditando(true)}>
                  <Pencil className="mr-1.5 h-3.5 w-3.5" />
                  Ajustar e reenviar
                </Button>
              </div>
            </div>
          </div>
        ) : null}

        {(pedido.status === StatusPedido.RECUSADO || pedido.status === StatusPedido.CANCELADO) && pedido.motivoDecisao ? (
          <p className="rounded-[22px] bg-slate-100 p-4 text-sm dark:bg-white/5">
            <span className="font-medium">Motivo: </span>
            {pedido.motivoDecisao}
          </p>
        ) : null}

        <section>
          <h3 className="mb-2 text-sm font-semibold uppercase tracking-[0.14em] text-[var(--muted-foreground)]">Itens</h3>
          <div className="overflow-x-auto rounded-[22px] border border-[var(--border)]/70">
            <table className="w-full text-sm">
              <thead className="bg-slate-50/80 text-left text-xs uppercase text-[var(--muted-foreground)] dark:bg-white/5">
                <tr>
                  <th className="px-3 py-2">Item</th>
                  <th className="px-3 py-2">Qtde.</th>
                  <th className="px-3 py-2">Unid.</th>
                  <th className="px-3 py-2">Descrição</th>
                </tr>
              </thead>
              <tbody>
                {pedido.itens.map((item, index) => (
                  <tr key={item.id} className="border-t border-[var(--border)]/60">
                    <td className="px-3 py-2">{index + 1}</td>
                    <td className="px-3 py-2">{item.quantidade}</td>
                    <td className="px-3 py-2">{item.unidade}</td>
                    <td className="px-3 py-2">{item.descricao}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <Info label="Prazo para retirada / entrega" valor={pedido.prazoEntrega ? formatDate(pedido.prazoEntrega) : "Não informado"} />
          <Info label="Fornecedor sugerido" valor={pedido.fornecedorSugerido || "-"} />
          <div className="sm:col-span-2">
            <Info label="Motivo" valor={pedido.motivo} />
          </div>
          {pedido.observacoesSolicitante ? (
            <div className="sm:col-span-2">
              <Info label="Observações" valor={pedido.observacoesSolicitante} />
            </div>
          ) : null}
        </dl>

        <section>
          <h3 className="mb-3 text-sm font-semibold uppercase tracking-[0.14em] text-[var(--muted-foreground)]">Andamento</h3>
          <PedidoTimeline eventos={pedido.eventos} />
        </section>

        {CANCELAVEIS.includes(pedido.status) ? (
          <div className="flex justify-end border-t border-[var(--border)]/60 pt-4">
            <Button type="button" variant="ghost" size="sm" onClick={() => setCancelando(true)}>
              Cancelar pedido
            </Button>
          </div>
        ) : null}
      </div>

      <Dialog open={cancelando} onClose={() => setCancelando(false)} title="Cancelar pedido" description="O responsável será avisado de que você não precisa mais destes itens.">
        <div className="space-y-4">
          <div>
            <Label>Motivo (opcional)</Label>
            <Textarea className="min-h-20" value={motivoCancelamento} onChange={(event) => setMotivoCancelamento(event.target.value)} maxLength={1500} />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setCancelando(false)}>
              Voltar
            </Button>
            <Button type="button" variant="destructive" disabled={enviandoCancelamento} onClick={() => void cancelar()}>
              {enviandoCancelamento ? "Cancelando..." : "Cancelar pedido"}
            </Button>
          </div>
        </div>
      </Dialog>
    </PedidoPublicCard>
  );
}

function Info({ label, valor }: { label: string; valor: string }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-[var(--muted-foreground)]">{label}</dt>
      <dd className="mt-0.5 whitespace-pre-line">{valor}</dd>
    </div>
  );
}
