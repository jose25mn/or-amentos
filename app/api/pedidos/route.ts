import { NextResponse } from "next/server";

import { createPedidoPublicAction } from "@/lib/actions/pedidos";
import { auth } from "@/lib/auth";
import { getPedidos } from "@/lib/data";

export async function GET() {
  await auth();
  return NextResponse.json(await getPedidos());
}

export async function POST(request: Request) {
  await createPedidoPublicAction(await request.json());
  return NextResponse.json({ success: true });
}
