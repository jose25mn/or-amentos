import { PageHeader } from "@/components/layout/PageHeader";
import { RelatoriosClient } from "@/components/relatorios/RelatoriosClient";
import { getCompras, getOrcamentos } from "@/lib/data";
import { contextoDaPagina, pode } from "@/lib/tenant";

export const metadata = { title: "Relatórios" };

export default async function RelatoriosPage() {
  const ctx = await contextoDaPagina();
  const [compras, orcamentos] = await Promise.all([
    pode(ctx.role, "compras") ? getCompras(ctx.empresaId) : [],
    pode(ctx.role, "orcamentos") ? getOrcamentos(ctx.empresaId) : [],
  ]);

  return (
    <>
      <PageHeader title="Relatórios" description="Quanto entrou em orçamentos aprovados e quanto saiu em compras, por período." />
      <RelatoriosClient compras={compras} orcamentos={orcamentos} />
    </>
  );
}
