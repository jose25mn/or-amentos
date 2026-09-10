import { redirect } from "next/navigation";

import { PedidoLinksManager } from "@/components/pedidos/PedidoLinksManager";
import { auth } from "@/lib/auth";
import { getLinksSolicitacao } from "@/lib/data";
import { ROLES_GESTAO_PEDIDO } from "@/lib/pedidos/regras";

export default async function PedidoLinksPage() {
  const session = await auth();
  if (!session?.user || !ROLES_GESTAO_PEDIDO.includes(session.user.role)) {
    redirect("/pedidos");
  }
  const links = await getLinksSolicitacao();

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">Links de pedido</h1>
        <p className="mt-1 text-sm text-[var(--muted-foreground)]">Quem recebe o link preenche o pedido sem precisar de login.</p>
      </div>
      <PedidoLinksManager links={links} />
    </div>
  );
}
