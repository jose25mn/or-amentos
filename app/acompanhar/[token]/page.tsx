import type { Metadata } from "next";

import { PedidoAcompanhamento } from "@/components/pedidos/PedidoAcompanhamento";
import { PedidoPublicCard } from "@/components/pedidos/PedidoPublicForm";
import { getPedidoPublico } from "@/lib/data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Acompanhar pedido",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function AcompanharPedidoPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const pedido = await getPedidoPublico(token);

  return (
    <main className="min-h-screen px-4 py-8 md:py-12">
      {pedido ? (
        <PedidoAcompanhamento token={token} pedido={pedido} />
      ) : (
        <PedidoPublicCard titulo="Pedido não encontrado">
          <p className="text-sm text-[var(--muted-foreground)]">Confira se o link está completo ou fale com o responsável pelas compras.</p>
        </PedidoPublicCard>
      )}
    </main>
  );
}
