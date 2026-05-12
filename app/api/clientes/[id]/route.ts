import { NextResponse } from "next/server";

import { deleteClienteAction, updateClienteAction } from "@/lib/actions/clientes";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  await auth();
  const { id } = await params;
  const cliente = await prisma.cliente.findUnique({ where: { id } });
  return NextResponse.json(cliente ?? null, { status: cliente ? 200 : 404 });
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await updateClienteAction(id, await request.json());
  return NextResponse.json({ success: true });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await deleteClienteAction(id);
  return NextResponse.json({ success: true });
}
