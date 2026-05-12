import { ClientesPage } from "@/components/clientes/ClientesPage";
import { prisma } from "@/lib/prisma";

export default async function ClientesPageRoute() {
  const clientes = await prisma.cliente.findMany({
    include: { _count: { select: { orcamentos: true } } },
    orderBy: { nome: "asc" },
  });

  return <ClientesPage clientes={clientes} />;
}
