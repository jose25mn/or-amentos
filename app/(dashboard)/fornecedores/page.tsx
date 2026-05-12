import { FornecedoresPage } from "@/components/fornecedores/FornecedoresPage";
import { prisma } from "@/lib/prisma";

export default async function FornecedoresPageRoute() {
  const fornecedores = await prisma.fornecedor.findMany({
    include: { _count: { select: { compras: true } } },
    orderBy: { nome: "asc" },
  });

  return <FornecedoresPage fornecedores={fornecedores} />;
}
