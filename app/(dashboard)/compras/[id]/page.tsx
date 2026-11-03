import { notFound } from "next/navigation";

import { CompraForm } from "@/components/compras/CompraForm";
import { PageHeader } from "@/components/layout/PageHeader";
import { DeleteButton } from "@/components/shared/DeleteButton";
import { VoltarLink } from "@/components/shared/VoltarLink";
import { getLookups } from "@/lib/data";
import { prisma } from "@/lib/prisma";
import { contextoDaPagina } from "@/lib/tenant";
import { decimalToNumber } from "@/lib/utils";

export const metadata = { title: "Editar compra" };

export default async function CompraDetalhePage({ params }: { params: Promise<{ id: string }> }) {
  const ctx = await contextoDaPagina("compras", "escrever");
  const { id } = await params;
  const [compra, { fornecedores }] = await Promise.all([
    prisma.compra.findFirst({ where: { id, empresaId: ctx.empresaId } }),
    getLookups(ctx.empresaId),
  ]);
  if (!compra) notFound();

  return (
    <>
      <PageHeader
        back={<VoltarLink href="/compras">Compras e boletos</VoltarLink>}
        title={`Compra ${compra.numero}`}
        actions={<DeleteButton endpoint={`/api/compras/${compra.id}`} label="Compra" redirectTo="/compras" />}
      />
      <CompraForm
        fornecedores={fornecedores}
        compra={{
          id: compra.id,
          descricao: compra.descricao ?? "",
          fornecedorId: compra.fornecedorId,
          dataCompra: compra.dataCompra.toISOString(),
          prazoEntrega: compra.prazoEntrega?.toISOString() ?? "",
          status: compra.status,
          formaPagamento: compra.formaPagamento,
          vencimentoBoleto: compra.vencimentoBoleto?.toISOString() ?? "",
          pago: !!compra.pagoEm,
          valor: decimalToNumber(compra.valor),
          observacoes: compra.observacoes ?? "",
        }}
      />
    </>
  );
}
