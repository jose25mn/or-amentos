import { responder } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { criarCliente } from "@/lib/services/cadastros";
import { exigirContexto } from "@/lib/tenant";

export async function GET() {
  return responder(async () => {
    const ctx = await exigirContexto("orcamentos");
    return prisma.cliente.findMany({ where: { empresaId: ctx.empresaId }, orderBy: { nome: "asc" } });
  });
}

export async function POST(request: Request) {
  return responder(async () => {
    const ctx = await exigirContexto("orcamentos", "escrever");
    return criarCliente(ctx, await request.json());
  });
}
