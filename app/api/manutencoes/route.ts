import { NextResponse } from "next/server";

import { createManutencaoAction } from "@/lib/actions/manutencoes";
import { auth } from "@/lib/auth";
import { getManutencoes } from "@/lib/data";

export async function GET() {
  await auth();
  return NextResponse.json(await getManutencoes());
}

export async function POST(request: Request) {
  const id = await createManutencaoAction(await request.json());
  return NextResponse.json({ id, success: true });
}
