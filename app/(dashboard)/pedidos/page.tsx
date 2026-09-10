import { PedidoTable } from "@/components/pedidos/PedidoTable";
import { auth } from "@/lib/auth";
import { getPedidos } from "@/lib/data";
import { ROLES_GESTAO_PEDIDO } from "@/lib/pedidos/regras";

export default async function PedidosPage() {
  const [pedidos, session] = await Promise.all([getPedidos(), auth()]);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">Pedidos de compra</h1>
        <p className="mt-1 text-sm text-[var(--muted-foreground)]">
          Pedidos enviados pelo link. Analise, peça ajustes, faça cotações e aprove para gerar a compra.
        </p>
      </div>
      <PedidoTable pedidos={pedidos} podeGerenciarLinks={!!session?.user && ROLES_GESTAO_PEDIDO.includes(session.user.role)} />
    </div>
  );
}
