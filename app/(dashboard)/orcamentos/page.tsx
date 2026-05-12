import Link from "next/link";

import { OrcamentoTable } from "@/components/orcamentos/OrcamentoTable";
import { Button } from "@/components/ui/button";
import { getOrcamentos } from "@/lib/data";
import { prisma } from "@/lib/prisma";

export default async function OrcamentosPage() {
  const [orcamentos, clientes] = await Promise.all([
    getOrcamentos(),
    prisma.cliente.findMany({ select: { id: true, nome: true }, orderBy: { nome: "asc" } }),
  ]);

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Link href="/orcamentos/novo">
          <Button>Novo orçamento</Button>
        </Link>
      </div>
      <OrcamentoTable orcamentos={orcamentos} clientes={clientes} />
    </div>
  );
}
