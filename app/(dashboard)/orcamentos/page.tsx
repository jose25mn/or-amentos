import { Plus } from "lucide-react";
import Link from "next/link";

import { PageHeader } from "@/components/layout/PageHeader";
import { OrcamentosLista } from "@/components/orcamentos/OrcamentosLista";
import { buttonClasses } from "@/components/ui/button";
import { getOrcamentos } from "@/lib/data";
import { contextoDaPagina, pode } from "@/lib/tenant";

export const metadata = { title: "Orçamentos" };

export default async function OrcamentosPage() {
  const ctx = await contextoDaPagina("orcamentos");
  const orcamentos = await getOrcamentos(ctx.empresaId);
  const podeEditar = pode(ctx.role, "orcamentos", "escrever");

  return (
    <>
      <PageHeader
        title="Orçamentos"
        description="Tudo o que você mandou para clientes, do rascunho ao serviço concluído."
        actions={
          podeEditar ? (
            <Link href="/orcamentos/novo" className={buttonClasses()}>
              <Plus /> Novo orçamento
            </Link>
          ) : null
        }
      />
      <OrcamentosLista orcamentos={orcamentos} podeEditar={podeEditar} />
    </>
  );
}
