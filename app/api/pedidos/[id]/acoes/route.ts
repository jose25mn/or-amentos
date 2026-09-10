import { readJson, withApi } from "@/lib/api";
import { executarAcaoPedidoAction } from "@/lib/actions/pedidos";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return withApi(async () => {
    const { id } = await params;
    await executarAcaoPedidoAction(id, await readJson(request));
  });
}
