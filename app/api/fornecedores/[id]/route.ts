import { NextResponse } from "next/server";

import { deleteFornecedorAction, updateFornecedorAction } from "@/lib/actions/fornecedores";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  await auth();
  const { id } = await params;
  const fornecedor = await prisma.fornecedor.findUnique({ where: { id } });
  return NextResponse.json(fornecedor ?? null, { status: fornecedor ? 200 : 404 });
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await updateFornecedorAction(id, await request.json());
  return NextResponse.json({ success: true });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await deleteFornecedorAction(id);
  return NextResponse.json({ success: true });
}
