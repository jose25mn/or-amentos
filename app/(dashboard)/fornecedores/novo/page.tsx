import { FornecedorForm } from "@/components/fornecedores/FornecedorForm";
import { PageHeader } from "@/components/layout/PageHeader";
import { VoltarLink } from "@/components/shared/VoltarLink";
import { contextoDaPagina } from "@/lib/tenant";

export const metadata = { title: "Cadastrar fornecedor" };

export default async function NovoFornecedorPage() {
  await contextoDaPagina("compras", "escrever");
  return (
    <>
      <PageHeader back={<VoltarLink href="/fornecedores">Fornecedores</VoltarLink>} title="Cadastrar fornecedor" />
      <div className="max-w-2xl rounded-[10px] border bg-[var(--card)] p-5">
        <FornecedorForm />
      </div>
    </>
  );
}
