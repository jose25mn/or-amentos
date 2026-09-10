"use client";

import { FormaPagamento } from "@prisma/client";
import { CheckCircle2, XCircle } from "lucide-react";
import { useState } from "react";

import { chamarApiPedido } from "@/components/pedidos/api";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { formaPagamentoLabels } from "@/lib/labels";
import { ACOES_PEDIDO, type AcaoPedido } from "@/lib/pedidos/regras";
import { formatCurrency, formatDatetimeLocal } from "@/lib/utils";
import type { PedidoDetalhe } from "@/types";

const textos: Partial<Record<AcaoPedido, { descricao: string; placeholder: string }>> = {
  solicitar_ajuste: {
    descricao: "O pedido volta para o solicitante corrigir e reenviar pelo link. Explique o que precisa mudar.",
    placeholder: "Ex.: informe o tamanho das luvas e a marca preferida",
  },
  recusar: { descricao: "O solicitante verá o motivo na página de acompanhamento.", placeholder: "Motivo da recusa" },
  cancelar: { descricao: "Use quando o pedido não for mais necessário.", placeholder: "Motivo do cancelamento" },
  aprovar: { descricao: "Ao aprovar, uma compra pendente é criada com os itens, fornecedor e valores deste pedido.", placeholder: "Comentário para o solicitante (opcional)" },
};

export function PedidoAcaoDialog({
  pedido,
  acao,
  totalLiquido,
  onClose,
  onDone,
}: {
  pedido: PedidoDetalhe;
  acao: AcaoPedido | null;
  totalLiquido: number;
  onClose: () => void;
  onDone: () => void;
}) {
  const [comentario, setComentario] = useState("");
  const [compra, setCompra] = useState(() => ({
    compraNome: `Pedido ${pedido.codigo} - ${pedido.itens[0]?.descricao ?? pedido.solicitanteNome}`.slice(0, 120),
    dataCompra: formatDatetimeLocal(new Date()),
    prazoEntrega: formatDatetimeLocal(pedido.prazoEntrega),
  }));
  const [enviando, setEnviando] = useState(false);

  if (!acao) return null;
  const config = ACOES_PEDIDO[acao];
  const texto = textos[acao];

  const pendencias =
    acao === "aprovar"
      ? [
          { ok: !!pedido.fornecedorId, texto: "Fornecedor definido" },
          { ok: !!pedido.formaPagamento, texto: "Forma de pagamento definida" },
          { ok: pedido.formaPagamento !== FormaPagamento.BOLETO || !!pedido.vencimentoBoleto, texto: "Vencimento do boleto informado" },
          { ok: pedido.itens.every((item) => item.valorUnitario !== null), texto: "Valor unitário de todos os itens" },
        ]
      : [];
  const bloqueado = pendencias.some((item) => !item.ok) || (config.exigeComentario && !comentario.trim());

  async function confirmar() {
    setEnviando(true);
    const result = await chamarApiPedido(`/api/pedidos/${pedido.id}/acoes`, "POST", {
      acao,
      comentario,
      ...(acao === "aprovar" ? compra : {}),
    });
    setEnviando(false);
    if (result) {
      setComentario("");
      onDone();
    }
  }

  const destrutiva = acao === "recusar" || acao === "cancelar";

  return (
    <Dialog open onClose={onClose} title={`${config.label} pedido ${pedido.codigo}`} description={texto?.descricao}>
      <div className="space-y-4">
        {acao === "aprovar" ? (
          <>
            <ul className="space-y-1.5 text-sm">
              {pendencias.map((item) => (
                <li key={item.texto} className="flex items-center gap-2">
                  {item.ok ? <CheckCircle2 className="h-4 w-4 text-emerald-600" /> : <XCircle className="h-4 w-4 text-red-500" />}
                  <span className={item.ok ? "" : "text-red-600 dark:text-red-400"}>{item.texto}</span>
                </li>
              ))}
            </ul>
            <div className="rounded-2xl bg-slate-100 p-3 text-sm dark:bg-white/5">
              <p>
                <span className="text-[var(--muted-foreground)]">Fornecedor:</span> {pedido.fornecedorNome ?? "-"}
              </p>
              <p>
                <span className="text-[var(--muted-foreground)]">Pagamento:</span>{" "}
                {pedido.formaPagamento ? formaPagamentoLabels[pedido.formaPagamento] : "-"}
                {pedido.faturadoPara ? ` (${pedido.faturadoPara})` : ""}
              </p>
              <p className="mt-1 text-base font-semibold">Total líquido: {formatCurrency(totalLiquido)}</p>
            </div>
            <div>
              <Label required>Nome da compra</Label>
              <Input value={compra.compraNome} maxLength={120} onChange={(event) => setCompra((state) => ({ ...state, compraNome: event.target.value }))} />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label required>Data da compra</Label>
                <Input type="date" value={compra.dataCompra} onChange={(event) => setCompra((state) => ({ ...state, dataCompra: event.target.value }))} />
              </div>
              <div>
                <Label>Prazo de entrega</Label>
                <Input type="date" value={compra.prazoEntrega} onChange={(event) => setCompra((state) => ({ ...state, prazoEntrega: event.target.value }))} />
              </div>
            </div>
          </>
        ) : null}

        {acao !== "iniciar_analise" && acao !== "iniciar_cotacao" && acao !== "reabrir" && acao !== "marcar_atendido" ? (
          <div>
            <Label required={config.exigeComentario}>Comentário</Label>
            <Textarea className="min-h-24" value={comentario} maxLength={1500} placeholder={texto?.placeholder} onChange={(event) => setComentario(event.target.value)} />
          </div>
        ) : (
          <p className="text-sm text-[var(--muted-foreground)]">Confirma a ação &ldquo;{config.label.toLowerCase()}&rdquo;?</p>
        )}

        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Voltar
          </Button>
          <Button type="button" variant={destrutiva ? "destructive" : "default"} disabled={bloqueado || enviando} onClick={() => void confirmar()}>
            {enviando ? "Salvando..." : config.label}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
