import { NextResponse } from "next/server";

import { deleteManutencaoAction, updateManutencaoAction } from "@/lib/actions/manutencoes";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  await auth();
  const { id } = await params;
  const manutencao = await prisma.manutencao.findUnique({ where: { id } });
  return NextResponse.json(manutencao ?? null, { status: manutencao ? 200 : 404 });
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await updateManutencaoAction(id, await request.json());
  return NextResponse.json({ success: true });
}

export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await deleteManutencaoAction(id);
  return NextResponse.json({ success: true });
}
