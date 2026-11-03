import { Plus } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ClienteForm } from "@/components/clientes/ClienteForm";
import { ClienteHistorico } from "@/components/clientes/ClienteHistorico";
import { PageHeader } from "@/components/layout/PageHeader";
import { DeleteButton } from "@/components/shared/DeleteButton";
import { VoltarLink } from "@/components/shared/VoltarLink";
import { buttonClasses } from "@/components/ui/button";
import { getOrcamentos } from "@/lib/data";
import { prisma } from "@/lib/prisma";
import { contextoDaPagina, pode } from "@/lib/tenant";

export const metadata = { title: "Cliente" };

export default async function ClienteDetalhePage({ params }: { params: Promise<{ id: string }> }) {
  const ctx = await contextoDaPagina("orcamentos");
  const { id } = await params;
  const [cliente, orcamentos] = await Promise.all([
    prisma.cliente.findFirst({ where: { id, empresaId: ctx.empresaId } }),
    getOrcamentos(ctx.empresaId, { clienteId: id }),
  ]);
  if (!cliente) notFound();
  const podeEditar = pode(ctx.role, "orcamentos", "escrever");

  return (
    <>
      <PageHeader
        back={<VoltarLink href="/clientes">Clientes</VoltarLink>}
        title={cliente.nome}
        actions={
          podeEditar ? (
            <>
              {!orcamentos.length ? (
                <DeleteButton endpoint={`/api/clientes/${cliente.id}`} label="Cliente" redirectTo="/clientes" />
              ) : null}
              <Link href="/orcamentos/novo" className={buttonClasses()}>
                <Plus /> Novo orçamento
              </Link>
            </>
          ) : null
        }
      />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <ClienteHistorico orcamentos={orcamentos} />
        {podeEditar ? (
          <section className="self-start rounded-[10px] border bg-[var(--card)] p-5">
            <h2 className="mb-4 text-base font-semibold">Dados do cliente</h2>
            <ClienteForm
              compact
              cliente={{
                id: cliente.id,
                nome: cliente.nome,
                cnpj: cliente.cnpj ?? "",
                telefone: cliente.telefone ?? "",
                email: cliente.email ?? "",
                endereco: cliente.endereco ?? "",
                observacoes: cliente.observacoes ?? "",
                ativo: cliente.ativo,
              }}
            />
          </section>
        ) : null}
      </div>
    </>
  );
}
