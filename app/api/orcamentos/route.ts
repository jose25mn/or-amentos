import { NextResponse } from "next/server";

import { createOrcamentoAction } from "@/lib/actions/orcamentos";
import { auth } from "@/lib/auth";
import { getOrcamentos } from "@/lib/data";

export async function GET() {
  await auth();
  return NextResponse.json(await getOrcamentos());
}

export async function POST(request: Request) {
  await createOrcamentoAction(await request.json());
  return NextResponse.json({ success: true });
}
