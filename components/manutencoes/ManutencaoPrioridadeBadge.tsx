import { PrioridadeManutencao } from "@prisma/client";

import { Badge } from "@/components/ui/badge";
import { prioridadeManutencaoLabels } from "@/lib/data";

const colors: Record<PrioridadeManutencao, string> = {
  BAIXA: "bg-slate-100 text-slate-700",
  MEDIA: "bg-cyan-100 text-cyan-700",
  ALTA: "bg-orange-100 text-orange-700",
  CRITICA: "bg-red-100 text-red-700",
};

export function ManutencaoPrioridadeBadge({ prioridade }: { prioridade: PrioridadeManutencao }) {
  return <Badge className={colors[prioridade]}>{prioridadeManutencaoLabels[prioridade]}</Badge>;
}
