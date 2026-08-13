import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { NextResponse } from "next/server";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const BLOCKED_EXTENSIONS = new Set([
  ".exe", ".rar", ".bat", ".cmd", ".msi", ".msp",
  ".sh", ".ps1", ".vbs", ".vbe", ".scr", ".com", ".pif",
]);

const MAX_SIZE = 20 * 1024 * 1024; // 20MB

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  await auth();
  const { id } = await params;
  const anexos = await prisma.fornecedorAnexo.findMany({
    where: { fornecedorId: id },
    orderBy: { criadoEm: "desc" },
  });
  return NextResponse.json(anexos);
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  await auth();
  const { id } = await params;

  const formData = await request.formData();
  const arquivo = formData.get("arquivo") as File | null;
  const nome = (formData.get("nome") as string | null)?.trim();

  if (!arquivo || !nome) {
    return NextResponse.json({ error: "Arquivo e nome são obrigatorios" }, { status: 400 });
  }

  if (arquivo.size > MAX_SIZE) {
    return NextResponse.json({ error: "Arquivo muito grande (maximo 20MB)" }, { status: 400 });
  }

  const ext = path.extname(arquivo.name).toLowerCase();
  if (BLOCKED_EXTENSIONS.has(ext)) {
    return NextResponse.json({ error: "Tipo de arquivo nao permitido" }, { status: 400 });
  }

  const uploadDir = path.join(process.cwd(), "uploads", "fornecedores", id);
  await mkdir(uploadDir, { recursive: true });

  const uniqueName = `${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`;
  const filePath = path.join(uploadDir, uniqueName);
  const buffer = Buffer.from(await arquivo.arrayBuffer());
  await writeFile(filePath, buffer);

  const caminho = path.join("fornecedores", id, uniqueName);

  const anexo = await prisma.fornecedorAnexo.create({
    data: {
      fornecedorId: id,
      nome,
      nomeArquivo: arquivo.name,
      mimeType: arquivo.type || "application/octet-stream",
      tamanho: arquivo.size,
      caminho,
    },
  });

  return NextResponse.json(anexo, { status: 201 });
}
