import { PageHeader } from "@/components/layout/PageHeader";
import { OrcamentoForm } from "@/components/orcamentos/OrcamentoForm";
import { VoltarLink } from "@/components/shared/VoltarLink";
import { getEmpresa, getLookups } from "@/lib/data";
import { contextoDaPagina } from "@/lib/tenant";

export const metadata = { title: "Novo orçamento" };

export default async function NovoOrcamentoPage() {
  const ctx = await contextoDaPagina("orcamentos", "escrever");
  const [{ clientes, usuarios }, empresa] = await Promise.all([getLookups(ctx.empresaId), getEmpresa(ctx.empresaId)]);

  return (
    <>
      <PageHeader back={<VoltarLink href="/orcamentos">Orçamentos</VoltarLink>} title="Novo orçamento" />
      <OrcamentoForm
        clientes={clientes}
        usuarios={usuarios}
        padroes={{ validadeDias: empresa.validadeOrcamentoDias, condicoes: empresa.termosOrcamento ?? "" }}
      />
    </>
  );
}
