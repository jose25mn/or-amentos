import type { Metadata } from "next";

import { PedidoPublicCard, PedidoPublicForm } from "@/components/pedidos/PedidoPublicForm";

export const metadata: Metadata = {
  title: "Pedido de compra",
  robots: { index: false, follow: false },
};

export default function SolicitarPedidoPage() {
  return (
    <main className="min-h-screen px-4 py-8 md:py-12">
      <PedidoPublicCard titulo="Pedido de compra" subtitulo="Preencha os itens que você precisa. O responsável vai analisar, orçar e aprovar.">
        <PedidoPublicForm modo="novo" />
      </PedidoPublicCard>
    </main>
  );
}
