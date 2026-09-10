import { readJson, withApi } from "@/lib/api";
import { atualizarLinkSolicitacaoAction, excluirLinkSolicitacaoAction } from "@/lib/actions/pedidos";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return withApi(async () => {
    const { id } = await params;
    await atualizarLinkSolicitacaoAction(id, await readJson(request));
  });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  return withApi(async () => {
    const { id } = await params;
    await excluirLinkSolicitacaoAction(id);
  });
}
