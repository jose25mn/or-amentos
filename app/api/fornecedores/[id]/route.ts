import { NaoEncontrado, responder } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { atualizarFornecedor, excluirFornecedor } from "@/lib/services/cadastros";
import { exigirContexto } from "@/lib/tenant";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  return responder(async () => {
    const ctx = await exigirContexto("compras");
    const { id } = await params;
    const item = await prisma.fornecedor.findFirst({ where: { id, empresaId: ctx.empresaId } });
    if (!item) throw new NaoEncontrado();
    return item;
  });
}

export async function PUT(request: Request, { params }: Params) {
  return responder(async () => {
    const ctx = await exigirContexto("compras", "escrever");
    const { id } = await params;
    await atualizarFornecedor(ctx, id, await request.json());
  });
}

export async function DELETE(_request: Request, { params }: Params) {
  return responder(async () => {
    const ctx = await exigirContexto("compras", "escrever");
    const { id } = await params;
    await excluirFornecedor(ctx, id);
  });
}
