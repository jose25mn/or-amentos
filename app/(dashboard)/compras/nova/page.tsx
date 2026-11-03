import { CompraForm } from "@/components/compras/CompraForm";
import { PageHeader } from "@/components/layout/PageHeader";
import { VoltarLink } from "@/components/shared/VoltarLink";
import { getLookups } from "@/lib/data";
import { contextoDaPagina } from "@/lib/tenant";

export const metadata = { title: "Registrar compra" };

export default async function NovaCompraPage() {
  const ctx = await contextoDaPagina("compras", "escrever");
  const { fornecedores } = await getLookups(ctx.empresaId);
  return (
    <>
      <PageHeader back={<VoltarLink href="/compras">Compras e boletos</VoltarLink>} title="Registrar compra" />
      <CompraForm fornecedores={fornecedores} />
    </>
  );
}
