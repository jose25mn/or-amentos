import { readJson, withApi } from "@/lib/api";
import { criarPedidoPublico, ipDaRequisicao } from "@/lib/pedidos/publico";

// Rota publica (sem login): recebe os pedidos enviados pelo link.
export async function POST(request: Request) {
  return withApi(async () => {
    const body = await readJson(request);
    const linkToken = typeof body?.linkToken === "string" ? body.linkToken : null;
    return criarPedidoPublico(body, { ip: ipDaRequisicao(request), linkToken });
  }, 201);
}
