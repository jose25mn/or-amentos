import { notFound } from "next/navigation";

import { FornecedorForm } from "@/components/fornecedores/FornecedorForm";
import { PageHeader } from "@/components/layout/PageHeader";
import { DeleteButton } from "@/components/shared/DeleteButton";
import { VoltarLink } from "@/components/shared/VoltarLink";
import { prisma } from "@/lib/prisma";
import { contextoDaPagina } from "@/lib/tenant";

export const metadata = { title: "Fornecedor" };

export default async function FornecedorDetalhePage({ params }: { params: Promise<{ id: string }> }) {
  const ctx = await contextoDaPagina("compras", "escrever");
  const { id } = await params;
  const fornecedor = await prisma.fornecedor.findFirst({ where: { id, empresaId: ctx.empresaId }, include: { _count: { select: { compras: true } } } });
  if (!fornecedor) notFound();

  return (
    <>
      <PageHeader
        back={<VoltarLink href="/fornecedores">Fornecedores</VoltarLink>}
        title={fornecedor.nome}
        description={`${fornecedor._count.compras} ${fornecedor._count.compras === 1 ? "compra registrada" : "compras registradas"}`}
        actions={
          !fornecedor._count.compras ? <DeleteButton endpoint={`/api/fornecedores/${fornecedor.id}`} label="Fornecedor" redirectTo="/fornecedores" /> : null
        }
      />
      <div className="max-w-2xl rounded-[10px] border bg-[var(--card)] p-5">
        <FornecedorForm
          fornecedor={{
            id: fornecedor.id,
            nome: fornecedor.nome,
            cnpj: fornecedor.cnpj ?? "",
            telefone: fornecedor.telefone ?? "",
            email: fornecedor.email ?? "",
            categoria: fornecedor.categoria ?? "",
            prazoMedioDias: fornecedor.prazoMedioDias,
            avaliacao: fornecedor.avaliacao,
            observacoes: fornecedor.observacoes ?? "",
            ativo: fornecedor.ativo,
          }}
        />
      </div>
    </>
  );
}
