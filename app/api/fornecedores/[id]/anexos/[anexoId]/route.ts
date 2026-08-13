import { unlink } from "fs/promises";
import path from "path";
import { NextResponse } from "next/server";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string; anexoId: string }> },
) {
  await auth();
  const { anexoId } = await params;

  const anexo = await prisma.fornecedorAnexo.findUnique({ where: { id: anexoId } });
  if (!anexo) {
    return NextResponse.json({ error: "Anexo nao encontrado" }, { status: 404 });
  }

  try {
    const filePath = path.join(process.cwd(), "uploads", anexo.caminho);
    await unlink(filePath);
  } catch {
    // arquivo já removido do disco, ignora
  }

  await prisma.fornecedorAnexo.delete({ where: { id: anexoId } });
  return NextResponse.json({ success: true });
}
