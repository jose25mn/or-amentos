import { StatusPedido } from "@prisma/client";

import { Badge } from "@/components/ui/badge";
import { pedidoStatusLabels } from "@/lib/pedidos/regras";
import { cn } from "@/lib/utils";

export const pedidoStatusColors: Record<StatusPedido, string> = {
  SOLICITADO: "bg-amber-100 text-amber-900 dark:bg-amber-950/50 dark:text-amber-200",
  EM_ANALISE: "bg-blue-100 text-blue-800 dark:bg-blue-950/50 dark:text-blue-200",
  AJUSTE_SOLICITADO: "bg-orange-100 text-orange-900 dark:bg-orange-950/50 dark:text-orange-200",
  EM_COTACAO: "bg-violet-100 text-violet-800 dark:bg-violet-950/50 dark:text-violet-200",
  APROVADO: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200",
  RECUSADO: "bg-red-100 text-red-800 dark:bg-red-950/50 dark:text-red-200",
  ATENDIDO: "bg-teal-100 text-teal-800 dark:bg-teal-950/50 dark:text-teal-200",
  CANCELADO: "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
};

export function PedidoStatusBadge({ status, className }: { status: StatusPedido; className?: string }) {
  return <Badge className={cn(pedidoStatusColors[status], className)}>{pedidoStatusLabels[status]}</Badge>;
}
