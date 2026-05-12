import { StatusOrcamento } from "@prisma/client";

import { Badge } from "@/components/ui/badge";
import { orcamentoStatusLabels } from "@/lib/data";

const colors: Record<StatusOrcamento, string> = {
  EM_ANALISE: "bg-blue-100 text-blue-800 dark:bg-blue-950/50 dark:text-blue-300",
  APROVADO: "bg-green-100 text-green-800 dark:bg-green-950/50 dark:text-green-300",
  REPROVADO: "bg-red-100 text-red-800 dark:bg-red-950/50 dark:text-red-300",
  AGUARDANDO_RETORNO: "bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300",
  EM_EXECUCAO: "bg-violet-100 text-violet-800 dark:bg-violet-950/50 dark:text-violet-300",
  CONCLUIDO: "bg-slate-700 text-slate-50",
  CANCELADO: "bg-rose-950 text-rose-100",
};

export function OrcamentoStatusBadge({ status }: { status: StatusOrcamento }) {
  return <Badge className={colors[status]}>{orcamentoStatusLabels[status]}</Badge>;
}
