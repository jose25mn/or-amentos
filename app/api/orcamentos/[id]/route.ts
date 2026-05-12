import { NextResponse } from "next/server";

import { deleteOrcamentoAction, updateOrcamentoAction } from "@/lib/actions/orcamentos";
import { auth } from "@/lib/auth";
import { getOrcamentos } from "@/lib/data";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  await auth();
  const { id } = await params;
  const item = (await getOrcamentos()).find((orcamento) => orcamento.id === id);
  return NextResponse.json(item ?? null, { status: item ? 200 : 404 });
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await updateOrcamentoAction(id, await request.json());
  return NextResponse.json({ success: true });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await deleteOrcamentoAction(id);
  return NextResponse.json({ success: true });
}
