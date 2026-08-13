import { TipoOrcamento } from "@prisma/client";

import { OrcamentosListPage } from "@/components/orcamentos/OrcamentosListPage";

export default function OrcamentosComprasPage() {
  return (
    <OrcamentosListPage
      tipo={TipoOrcamento.COMPRA}
      title="Orçamentos de compras"
      novoHref="/orcamentos/novo?tipo=COMPRA"
    />
  );
}
