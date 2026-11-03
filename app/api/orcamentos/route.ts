import { responder } from "@/lib/api";
import { getOrcamentos } from "@/lib/data";
import { criarOrcamento } from "@/lib/services/orcamentos";
import { exigirContexto } from "@/lib/tenant";

export async function GET() {
  return responder(async () => {
    const ctx = await exigirContexto("orcamentos");
    return getOrcamentos(ctx.empresaId);
  });
}

export async function POST(request: Request) {
  return responder(async () => {
    const ctx = await exigirContexto("orcamentos", "escrever");
    return criarOrcamento(ctx, await request.json());
  });
}
