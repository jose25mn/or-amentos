import { notFound } from "next/navigation";

import { CompraForm } from "@/components/compras/CompraForm";
import { prisma } from "@/lib/prisma";

export default async function CompraDetalhePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [compra, fornecedores] = await Promise.all([
    prisma.compra.findUnique({ where: { id } }),
    prisma.fornecedor.findMany({ where: { ativo: true }, orderBy: { nome: "asc" }, select: { id: true, nome: true } }),
  ]);

  if (!compra) notFound();

  return (
    <CompraForm
      fornecedores={fornecedores}
      compra={{
        id: compra.id,
        fornecedorId: compra.fornecedorId,
        dataCompra: compra.dataCompra.toISOString(),
        prazoEntrega: compra.prazoEntrega?.toISOString() ?? "",
        status: compra.status,
        formaPagamento: compra.formaPagamento,
        vencimentoBoleto: compra.vencimentoBoleto?.toISOString() ?? "",
        valor: compra.valor.toString(),
        observacoes: compra.observacoes ?? "",
      }}
    />
  );
}
