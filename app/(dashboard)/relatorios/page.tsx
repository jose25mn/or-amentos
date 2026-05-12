import { RelatoriosClient } from "@/components/relatorios/RelatoriosClient";
import { getCompras, getOrcamentos } from "@/lib/data";
import { prisma } from "@/lib/prisma";

export default async function RelatoriosPage() {
  const [compras, orcamentos, fornecedores, clientes] = await Promise.all([
    getCompras(),
    getOrcamentos(),
    prisma.fornecedor.findMany({ select: { id: true, nome: true }, orderBy: { nome: "asc" } }),
    prisma.cliente.findMany({ select: { id: true, nome: true }, orderBy: { nome: "asc" } }),
  ]);

  return <RelatoriosClient compras={compras} orcamentos={orcamentos} fornecedores={fornecedores} clientes={clientes} />;
}
