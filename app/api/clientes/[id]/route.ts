import { NaoEncontrado, responder } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { atualizarCliente, excluirCliente } from "@/lib/services/cadastros";
import { exigirContexto } from "@/lib/tenant";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  return responder(async () => {
    const ctx = await exigirContexto("orcamentos");
    const { id } = await params;
    const item = await prisma.cliente.findFirst({ where: { id, empresaId: ctx.empresaId } });
    if (!item) throw new NaoEncontrado();
    return item;
  });
}

export async function PUT(request: Request, { params }: Params) {
  return responder(async () => {
    const ctx = await exigirContexto("orcamentos", "escrever");
    const { id } = await params;
    await atualizarCliente(ctx, id, await request.json());
  });
}

export async function DELETE(_request: Request, { params }: Params) {
  return responder(async () => {
    const ctx = await exigirContexto("orcamentos", "escrever");
    const { id } = await params;
    await excluirCliente(ctx, id);
  });
}
