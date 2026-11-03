import { Plus } from "lucide-react";
import Link from "next/link";

import { ClientesLista } from "@/components/clientes/ClientesLista";
import { PageHeader } from "@/components/layout/PageHeader";
import { buttonClasses } from "@/components/ui/button";
import { STATUS_APROVADOS } from "@/lib/labels";
import { prisma } from "@/lib/prisma";
import { contextoDaPagina, pode } from "@/lib/tenant";
import { decimalToNumber } from "@/lib/utils";

export const metadata = { title: "Clientes" };

export default async function ClientesPage() {
  const ctx = await contextoDaPagina("orcamentos");
  const [clientes, aprovados] = await Promise.all([
    prisma.cliente.findMany({ where: { empresaId: ctx.empresaId }, include: { _count: { select: { orcamentos: true } } }, orderBy: { nome: "asc" } }),
    prisma.orcamento.groupBy({ by: ["clienteId"], where: { empresaId: ctx.empresaId, status: { in: STATUS_APROVADOS } }, _sum: { valor: true } }),
  ]);
  const somaPorCliente = new Map(aprovados.map((item) => [item.clienteId, decimalToNumber(item._sum.valor ?? 0)]));
  const podeEditar = pode(ctx.role, "orcamentos", "escrever");

  return (
    <>
      <PageHeader
        title="Clientes"
        description="Quem recebe seus orçamentos."
        actions={
          podeEditar ? (
            <Link href="/clientes/novo" className={buttonClasses()}>
              <Plus /> Cadastrar cliente
            </Link>
          ) : null
        }
      />
      <ClientesLista
        podeEditar={podeEditar}
        clientes={clientes.map((c) => ({
          id: c.id,
          nome: c.nome,
          cnpj: c.cnpj,
          telefone: c.telefone,
          email: c.email,
          ativo: c.ativo,
          orcamentos: c._count.orcamentos,
          aprovado: somaPorCliente.get(c.id) ?? 0,
        }))}
      />
    </>
  );
}
