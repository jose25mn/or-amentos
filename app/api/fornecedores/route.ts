import { responder } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { criarFornecedor } from "@/lib/services/cadastros";
import { exigirContexto } from "@/lib/tenant";

export async function GET() {
  return responder(async () => {
    const ctx = await exigirContexto("compras");
    return prisma.fornecedor.findMany({ where: { empresaId: ctx.empresaId }, orderBy: { nome: "asc" } });
  });
}

export async function POST(request: Request) {
  return responder(async () => {
    const ctx = await exigirContexto("compras", "escrever");
    return criarFornecedor(ctx, await request.json());
  });
}
