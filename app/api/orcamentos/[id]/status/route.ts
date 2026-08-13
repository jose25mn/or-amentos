import { NextResponse } from "next/server";

import { updateOrcamentoStatusAction } from "@/lib/actions/orcamentos";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await updateOrcamentoStatusAction(id, await request.json());
  return NextResponse.json({ success: true });
}
