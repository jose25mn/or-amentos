import { TipoOrcamento } from "@prisma/client";

import { OrcamentosListPage } from "@/components/orcamentos/OrcamentosListPage";

export default function OrcamentosManutencoesPage() {
  return (
    <OrcamentosListPage
      tipo={TipoOrcamento.MANUTENCAO}
      title="Orçamentos de manutenções"
      novoHref="/orcamentos/novo?tipo=MANUTENCAO"
    />
  );
}
