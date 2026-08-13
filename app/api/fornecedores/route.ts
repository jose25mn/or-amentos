import { NextResponse } from "next/server";

import { createFornecedorAction } from "@/lib/actions/fornecedores";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  await auth();
  return NextResponse.json(await prisma.fornecedor.findMany({ include: { _count: { select: { compras: true } } }, orderBy: { nome: "asc" } }));
}

export async function POST(request: Request) {
  const id = await createFornecedorAction(await request.json());
  return NextResponse.json({ success: true, id });
}
