import { FormaPagamento, StatusCompra } from "@prisma/client";
import { differenceInCalendarDays, startOfDay } from "date-fns";

import { Badge } from "@/components/ui/badge";
import { compraStatusLabels } from "@/lib/labels";
import type { CompraRow } from "@/types";

export function CompraStatusBadge({ status }: { status: StatusCompra }) {
  const tom = status === "CHEGOU" ? "verde" : status === "CANCELADO" ? "neutro" : "carbono";
  return <Badge tom={tom}>{compraStatusLabels[status]}</Badge>;
}

/** Situação do pagamento: pago, vence em X dias, vencido. */
export function PagamentoBadge({ compra }: { compra: Pick<CompraRow, "pagoEm" | "formaPagamento" | "vencimentoBoleto" | "status"> }) {
  if (compra.status === "CANCELADO") return null;
  if (compra.pagoEm) return <Badge tom="verde">Pago</Badge>;
  if (compra.formaPagamento !== FormaPagamento.BOLETO || !compra.vencimentoBoleto) return <Badge tom="neutro">A pagar</Badge>;
  const dias = differenceInCalendarDays(new Date(compra.vencimentoBoleto), startOfDay(new Date()));
  if (dias < 0) return <Badge tom="vermelho">Vencido há {-dias} {-dias === 1 ? "dia" : "dias"}</Badge>;
  if (dias === 0) return <Badge tom="vermelho">Vence hoje</Badge>;
  if (dias <= 3) return <Badge tom="alerta">Vence em {dias} {dias === 1 ? "dia" : "dias"}</Badge>;
  return <Badge tom="neutro">A pagar</Badge>;
}
