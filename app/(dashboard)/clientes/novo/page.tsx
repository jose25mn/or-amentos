import { ClienteForm } from "@/components/clientes/ClienteForm";
import { PageHeader } from "@/components/layout/PageHeader";
import { VoltarLink } from "@/components/shared/VoltarLink";
import { contextoDaPagina } from "@/lib/tenant";

export const metadata = { title: "Cadastrar cliente" };

export default async function NovoClientePage() {
  await contextoDaPagina("orcamentos", "escrever");
  return (
    <>
      <PageHeader back={<VoltarLink href="/clientes">Clientes</VoltarLink>} title="Cadastrar cliente" />
      <div className="max-w-2xl rounded-[10px] border bg-[var(--card)] p-5">
        <ClienteForm />
      </div>
    </>
  );
}
