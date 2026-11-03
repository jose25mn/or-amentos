import { NaoEncontrado, responder } from "@/lib/api";
import { getCompras } from "@/lib/data";
import { atualizarCompra, excluirCompra, marcarCompraPaga } from "@/lib/services/compras";
import { exigirContexto } from "@/lib/tenant";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  return responder(async () => {
    const ctx = await exigirContexto("compras");
    const { id } = await params;
    const [compra] = await getCompras(ctx.empresaId, { id });
    if (!compra) throw new NaoEncontrado("Compra não encontrada.");
    return compra;
  });
}

export async function PUT(request: Request, { params }: Params) {
  return responder(async () => {
    const ctx = await exigirContexto("compras", "escrever");
    const { id } = await params;
    await atualizarCompra(ctx, id, await request.json());
  });
}

export async function PATCH(request: Request, { params }: Params) {
  return responder(async () => {
    const ctx = await exigirContexto("compras", "escrever");
    const { id } = await params;
    const body = (await request.json()) as { pago?: boolean };
    await marcarCompraPaga(ctx, id, !!body.pago);
  });
}

export async function DELETE(_request: Request, { params }: Params) {
  return responder(async () => {
    const ctx = await exigirContexto("compras", "escrever");
    const { id } = await params;
    await excluirCompra(ctx, id);
  });
}
