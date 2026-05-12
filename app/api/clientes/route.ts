import { NextResponse } from "next/server";

import { createClienteAction } from "@/lib/actions/clientes";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  await auth();
  return NextResponse.json(await prisma.cliente.findMany({ include: { _count: { select: { orcamentos: true } } }, orderBy: { nome: "asc" } }));
}

export async function POST(request: Request) {
  await createClienteAction(await request.json());
  return NextResponse.json({ success: true });
}
