import { readJson, withApi } from "@/lib/api";
import { criarLinkSolicitacaoAction } from "@/lib/actions/pedidos";
import { requireRole } from "@/lib/auth-guard";
import { getLinksSolicitacao } from "@/lib/data";
import { ROLES_GESTAO_PEDIDO } from "@/lib/pedidos/regras";

export async function GET() {
  return withApi(async () => {
    await requireRole(ROLES_GESTAO_PEDIDO);
    return getLinksSolicitacao();
  });
}

export async function POST(request: Request) {
  return withApi(async () => criarLinkSolicitacaoAction(await readJson(request)), 201);
}
