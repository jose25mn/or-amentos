import Link from "next/link";

import { CompraTable } from "@/components/compras/CompraTable";
import { Button } from "@/components/ui/button";
import { getCompras } from "@/lib/data";
import { prisma } from "@/lib/prisma";

export default async function ComprasPage() {
  const [compras, fornecedores] = await Promise.all([
    getCompras(),
    prisma.fornecedor.findMany({ orderBy: { nome: "asc" }, select: { id: true, nome: true } }),
  ]);

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Link href="/compras/nova">
          <Button>Nova compra</Button>
        </Link>
      </div>
      <CompraTable compras={compras} fornecedores={fornecedores} />
    </div>
  );
}
