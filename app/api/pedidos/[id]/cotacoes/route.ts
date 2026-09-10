import { readJson, withApi } from "@/lib/api";
import { salvarCotacaoAction } from "@/lib/actions/pedidos";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return withApi(async () => {
    const { id } = await params;
    await salvarCotacaoAction(id, await readJson(request));
  }, 201);
}
