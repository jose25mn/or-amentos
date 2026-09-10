import { readJson, RegraNegocioError, withApi } from "@/lib/api";
import { atualizarDadosPedidoAction, excluirPedidoAction } from "@/lib/actions/pedidos";
import { requireRole } from "@/lib/auth-guard";
import { getPedidoDetalhe } from "@/lib/data";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  return withApi(async () => {
    await requireRole();
    const { id } = await params;
    const pedido = await getPedidoDetalhe(id);
    if (!pedido) throw new RegraNegocioError("Pedido nao encontrado", 404);
    return pedido;
  });
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return withApi(async () => {
    const { id } = await params;
    await atualizarDadosPedidoAction(id, await readJson(request));
  });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  return withApi(async () => {
    const { id } = await params;
    await excluirPedidoAction(id);
  });
}
