import type { Metadata } from "next";

import { PedidoPublicCard, PedidoPublicForm } from "@/components/pedidos/PedidoPublicForm";
import { getLinkSolicitacaoAtivo } from "@/lib/data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Pedido de compra",
  robots: { index: false, follow: false },
};

export default async function SolicitarPedidoLinkPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const link = await getLinkSolicitacaoAtivo(token);

  return (
    <main className="min-h-screen px-4 py-8 md:py-12">
      {link ? (
        <PedidoPublicCard
          titulo="Pedido de compra"
          subtitulo={
            <>
              {link.nome}
              {link.setor ? ` · ${link.setor}` : ""}. Preencha os itens que você precisa; o responsável vai analisar, orçar e aprovar.
            </>
          }
        >
          <PedidoPublicForm modo="novo" linkToken={token} setorPadrao={link.setor} />
        </PedidoPublicCard>
      ) : (
        <PedidoPublicCard titulo="Link indisponível">
          <p className="text-sm text-[var(--muted-foreground)]">
            Este link de pedido foi desativado ou expirou. Peça um novo link ao responsável pelas compras.
          </p>
        </PedidoPublicCard>
      )}
    </main>
  );
}
