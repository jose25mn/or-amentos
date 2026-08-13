import { NextResponse } from "next/server";

import { deleteCompraAction, updateCompraAction, updateCompraStatusAction } from "@/lib/actions/compras";
import { auth } from "@/lib/auth";
import { getCompras } from "@/lib/data";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  await auth();
  const { id } = await params;
  const compras = await getCompras();
  const compra = compras.find((item) => item.id === id);
  return NextResponse.json(compra ?? null, { status: compra ? 200 : 404 });
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await updateCompraAction(id, await request.json());
  return NextResponse.json({ success: true });
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await updateCompraStatusAction(id, await request.json());
  return NextResponse.json({ success: true });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await deleteCompraAction(id);
  return NextResponse.json({ success: true });
}
