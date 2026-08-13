import { StatusPedido } from "@prisma/client";

import { Badge } from "@/components/ui/badge";
import { pedidoStatusLabels } from "@/lib/data";

const colors: Record<StatusPedido, string> = {
  SOLICITADO: "bg-amber-100 text-amber-900 dark:bg-amber-950/50 dark:text-amber-200",
  EM_ANALISE: "bg-blue-100 text-blue-800 dark:bg-blue-950/50 dark:text-blue-200",
  APROVADO: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200",
  RECUSADO: "bg-red-100 text-red-800 dark:bg-red-950/50 dark:text-red-200",
  ATENDIDO: "bg-teal-100 text-teal-800 dark:bg-teal-950/50 dark:text-teal-200",
};

export function PedidoStatusBadge({ status }: { status: StatusPedido }) {
  return <Badge className={colors[status]}>{pedidoStatusLabels[status]}</Badge>;
}
