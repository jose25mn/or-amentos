import { readFile } from "fs/promises";
import path from "path";
import { NextResponse } from "next/server";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string; anexoId: string }> },
) {
  await auth();
  const { anexoId } = await params;

  const anexo = await prisma.fornecedorAnexo.findUnique({ where: { id: anexoId } });
  if (!anexo) {
    return new NextResponse("Nao encontrado", { status: 404 });
  }

  try {
    const filePath = path.join(process.cwd(), "uploads", anexo.caminho);
    const buffer = await readFile(filePath);

    const safeFilename = encodeURIComponent(anexo.nomeArquivo);

    return new NextResponse(buffer, {
      headers: {
        "Content-Type": anexo.mimeType || "application/octet-stream",
        "Content-Disposition": `inline; filename*=UTF-8''${safeFilename}`,
        "Content-Length": buffer.length.toString(),
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return new NextResponse("Arquivo nao encontrado no servidor", { status: 404 });
  }
}
