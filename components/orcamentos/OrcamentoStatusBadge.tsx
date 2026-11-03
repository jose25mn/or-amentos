import type { StatusOrcamento } from "@prisma/client";

import { Badge, type Tom } from "@/components/ui/badge";
import { orcamentoStatusLabels } from "@/lib/labels";

export const orcamentoTom: Record<StatusOrcamento, Tom> = {
  EM_ANALISE: "neutro",
  AGUARDANDO_RETORNO: "via",
  APROVADO: "verde",
  EM_EXECUCAO: "carbono",
  CONCLUIDO: "verde",
  REPROVADO: "vermelho",
  CANCELADO: "neutro",
};

export function OrcamentoStatusBadge({ status }: { status: StatusOrcamento }) {
  return <Badge tom={orcamentoTom[status]}>{orcamentoStatusLabels[status]}</Badge>;
}
