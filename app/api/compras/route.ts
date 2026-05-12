import { NextResponse } from "next/server";

import { auth } from "@/lib/auth";
import { getCompras } from "@/lib/data";
import { createCompraAction } from "@/lib/actions/compras";

export async function GET() {
  await auth();
  const compras = await getCompras();
  return NextResponse.json(compras);
}

export async function POST(request: Request) {
  await createCompraAction(await request.json());
  return NextResponse.json({ success: true });
}
