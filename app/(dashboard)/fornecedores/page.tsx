import { Plus } from "lucide-react";
import Link from "next/link";

import { FornecedoresLista } from "@/components/fornecedores/FornecedoresLista";
import { PageHeader } from "@/components/layout/PageHeader";
import { buttonClasses } from "@/components/ui/button";
import { prisma } from "@/lib/prisma";
import { contextoDaPagina, pode } from "@/lib/tenant";
import { decimalToNumber } from "@/lib/utils";

export const metadata = { title: "Fornecedores" };

export default async function FornecedoresPage() {
  const ctx = await contextoDaPagina("compras");
  const [fornecedores, somas] = await Promise.all([
    prisma.fornecedor.findMany({ where: { empresaId: ctx.empresaId }, include: { _count: { select: { compras: true } } }, orderBy: { nome: "asc" } }),
    prisma.compra.groupBy({ by: ["fornecedorId"], where: { empresaId: ctx.empresaId, status: { not: "CANCELADO" } }, _sum: { valor: true } }),
  ]);
  const total = new Map(somas.map((item) => [item.fornecedorId, decimalToNumber(item._sum.valor ?? 0)]));
  const podeEditar = pode(ctx.role, "compras", "escrever");

  return (
    <>
      <PageHeader
        title="Fornecedores"
        description="De quem a empresa compra, com histórico e avaliação."
        actions={
          podeEditar ? (
            <Link href="/fornecedores/novo" className={buttonClasses()}>
              <Plus /> Cadastrar fornecedor
            </Link>
          ) : null
        }
      />
      <FornecedoresLista
        podeEditar={podeEditar}
        fornecedores={fornecedores.map((f) => ({
          id: f.id,
          nome: f.nome,
          cnpj: f.cnpj,
          telefone: f.telefone,
          email: f.email,
          categoria: f.categoria,
          avaliacao: f.avaliacao,
          prazoMedioDias: f.prazoMedioDias,
          ativo: f.ativo,
          compras: f._count.compras,
          total: total.get(f.id) ?? 0,
        }))}
      />
    </>
  );
}
