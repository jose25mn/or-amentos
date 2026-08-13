import { PedidoTable } from "@/components/pedidos/PedidoTable";
import { getPedidos } from "@/lib/data";

export default async function PedidosPage() {
  const pedidos = await getPedidos();

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">Pedidos</h1>
        <p className="mt-1 text-sm text-[var(--muted-foreground)]">
          Solicitações de produtos enviadas pelos funcionários pelo formulário público.
        </p>
      </div>
      <PedidoTable pedidos={pedidos} />
    </div>
  );
}
