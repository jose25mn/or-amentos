import { readJson, withApi } from "@/lib/api";
import { excluirCotacaoAction, salvarCotacaoAction } from "@/lib/actions/pedidos";

type Params = { params: Promise<{ id: string; cotacaoId: string }> };

export async function PUT(request: Request, { params }: Params) {
  return withApi(async () => {
    const { id, cotacaoId } = await params;
    await salvarCotacaoAction(id, await readJson(request), cotacaoId);
  });
}

export async function DELETE(_request: Request, { params }: Params) {
  return withApi(async () => {
    const { id, cotacaoId } = await params;
    await excluirCotacaoAction(id, cotacaoId);
  });
}
