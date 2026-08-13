import { StatusManutencao } from "@prisma/client";

import { Badge } from "@/components/ui/badge";
import { manutencaoStatusLabels } from "@/lib/data";

const colors: Record<StatusManutencao, string> = {
  ABERTA: "bg-slate-100 text-slate-700",
  EM_ANDAMENTO: "bg-blue-100 text-blue-700",
  AGUARDANDO_PECA: "bg-amber-100 text-amber-700",
  CONCLUIDA: "bg-emerald-100 text-emerald-700",
  CANCELADA: "bg-rose-100 text-rose-700",
};

export function ManutencaoStatusBadge({ status }: { status: StatusManutencao }) {
  return <Badge className={colors[status]}>{manutencaoStatusLabels[status]}</Badge>;
}
