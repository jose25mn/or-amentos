import { withApi } from "@/lib/api";
import { selecionarCotacaoAction } from "@/lib/actions/pedidos";

export async function POST(_request: Request, { params }: { params: Promise<{ id: string; cotacaoId: string }> }) {
  return withApi(async () => {
    const { id, cotacaoId } = await params;
    await selecionarCotacaoAction(id, cotacaoId);
  });
}
