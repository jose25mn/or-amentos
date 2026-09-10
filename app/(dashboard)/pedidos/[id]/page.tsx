import { notFound } from "next/navigation";

import { PedidoDetalhe } from "@/components/pedidos/PedidoDetalhe";
import { auth } from "@/lib/auth";
import { getPedidoDetalhe } from "@/lib/data";
import { prisma } from "@/lib/prisma";

export default async function PedidoDetalhePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [pedido, fornecedores, usuarios, session] = await Promise.all([
    getPedidoDetalhe(id),
    prisma.fornecedor.findMany({ where: { ativo: true }, orderBy: { nome: "asc" }, select: { id: true, nome: true } }),
    prisma.usuario.findMany({ where: { ativo: true }, orderBy: { nome: "asc" }, select: { id: true, nome: true } }),
    auth(),
  ]);

  if (!pedido) notFound();

  // Mantem na lista um fornecedor ja escolhido que depois foi desativado.
  const opcoesFornecedor =
    pedido.fornecedorId && !fornecedores.some((item) => item.id === pedido.fornecedorId)
      ? [...fornecedores, { id: pedido.fornecedorId, nome: `${pedido.fornecedorNome} (inativo)` }]
      : fornecedores;

  return <PedidoDetalhe pedido={pedido} fornecedores={opcoesFornecedor} usuarios={usuarios} role={session?.user?.role ?? "VIEWER"} />;
}
