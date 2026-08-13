import { NextResponse } from "next/server";

import { deletePedidoAction, updatePedidoAction } from "@/lib/actions/pedidos";
import { auth } from "@/lib/auth";
import { getPedidos } from "@/lib/data";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  await auth();
  const { id } = await params;
  const pedido = (await getPedidos()).find((item) => item.id === id);
  return NextResponse.json(pedido ?? null, { status: pedido ? 200 : 404 });
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  await auth();
  const { id } = await params;
  await updatePedidoAction(id, await request.json());
  return NextResponse.json({ success: true });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  await auth();
  const { id } = await params;
  await deletePedidoAction(id);
  return NextResponse.json({ success: true });
}
