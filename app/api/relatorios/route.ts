import { responder } from "@/lib/api";
import { getCompras, getOrcamentos } from "@/lib/data";
import { exigirContexto, pode } from "@/lib/tenant";

export async function GET() {
  return responder(async () => {
    const ctx = await exigirContexto();
    const [compras, orcamentos] = await Promise.all([
      pode(ctx.role, "compras") ? getCompras(ctx.empresaId) : [],
      pode(ctx.role, "orcamentos") ? getOrcamentos(ctx.empresaId) : [],
    ]);
    return { compras, orcamentos };
  });
}
