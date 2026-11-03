import { responder } from "@/lib/api";
import { getCompras } from "@/lib/data";
import { criarCompra } from "@/lib/services/compras";
import { exigirContexto } from "@/lib/tenant";

export async function GET() {
  return responder(async () => {
    const ctx = await exigirContexto("compras");
    return getCompras(ctx.empresaId);
  });
}

export async function POST(request: Request) {
  return responder(async () => {
    const ctx = await exigirContexto("compras", "escrever");
    return criarCompra(ctx, await request.json());
  });
}
