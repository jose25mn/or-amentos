import { NextResponse } from "next/server";

import { readJson, RegraNegocioError, withApi } from "@/lib/api";
import { getPedidoPublico } from "@/lib/data";
import { cancelarPeloSolicitante, reenviarPedidoAjustado } from "@/lib/pedidos/publico";

// Acompanhamento do solicitante: o token longo e aleatorio funciona como chave de acesso.
export async function GET(_request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const pedido = await getPedidoPublico(token);
  return pedido ? NextResponse.json(pedido) : NextResponse.json({ error: "Pedido nao encontrado" }, { status: 404 });
}

export async function PUT(request: Request, { params }: { params: Promise<{ token: string }> }) {
  return withApi(async () => {
    const { token } = await params;
    await reenviarPedidoAjustado(token, await readJson(request));
  });
}

export async function POST(request: Request, { params }: { params: Promise<{ token: string }> }) {
  return withApi(async () => {
    const { token } = await params;
    const body = await readJson(request);
    if (body?.acao !== "cancelar") throw new RegraNegocioError("Acao invalida", 400);
    await cancelarPeloSolicitante(token, typeof body.motivo === "string" ? body.motivo : undefined);
  });
}
