import { Plus } from "lucide-react";
import Link from "next/link";

import { ComprasLista } from "@/components/compras/ComprasLista";
import { PageHeader } from "@/components/layout/PageHeader";
import { buttonClasses } from "@/components/ui/button";
import { getCompras } from "@/lib/data";
import { contextoDaPagina, pode } from "@/lib/tenant";

export const metadata = { title: "Compras e boletos" };

export default async function ComprasPage() {
  const ctx = await contextoDaPagina("compras");
  const compras = await getCompras(ctx.empresaId);
  const podeEditar = pode(ctx.role, "compras", "escrever");

  return (
    <>
      <PageHeader
        title="Compras e boletos"
        description="O que a empresa comprou, quando chega e quando vence."
        actions={
          podeEditar ? (
            <Link href="/compras/nova" className={buttonClasses()}>
              <Plus /> Registrar compra
            </Link>
          ) : null
        }
      />
      <ComprasLista compras={compras} podeEditar={podeEditar} />
    </>
  );
}
