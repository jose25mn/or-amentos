import { CompraForm } from "@/components/compras/CompraForm";
import { prisma } from "@/lib/prisma";

export default async function NovaCompraPage() {
  const fornecedores = await prisma.fornecedor.findMany({
    where: { ativo: true },
    orderBy: { nome: "asc" },
    select: { id: true, nome: true },
  });

  return <CompraForm fornecedores={fornecedores} />;
}
