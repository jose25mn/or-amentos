import { StatusCompra } from "@prisma/client";

import { Badge } from "@/components/ui/badge";
import { compraStatusLabels } from "@/lib/data";

const colors: Record<StatusCompra, string> = {
  PENDENTE: "bg-amber-100 text-amber-900 dark:bg-amber-950/50 dark:text-amber-200",
  PAGO: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300",
  CHEGOU: "bg-green-100 text-green-800 dark:bg-green-950/50 dark:text-green-300",
  CANCELADO: "bg-red-100 text-red-800 dark:bg-red-950/50 dark:text-red-300",
};

export function CompraStatusBadge({ status }: { status: StatusCompra }) {
  return <Badge className={colors[status]}>{compraStatusLabels[status]}</Badge>;
}
