import { notFound } from "next/navigation";

import { FornecedorDetailPage } from "@/components/fornecedores/FornecedorDetailPage";
import { prisma } from "@/lib/prisma";

export default async function FornecedorDetalhePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const [fornecedor, anexos] = await Promise.all([
    prisma.fornecedor.findUnique({ where: { id } }),
    prisma.fornecedorAnexo.findMany({
      where: { fornecedorId: id },
      orderBy: { criadoEm: "desc" },
    }),
  ]);

  if (!fornecedor) notFound();

  return (
    <FornecedorDetailPage
      fornecedor={{
        id: fornecedor.id,
        nome: fornecedor.nome,
        cnpj: fornecedor.cnpj ?? "",
        telefone: fornecedor.telefone ?? "",
        email: fornecedor.email ?? "",
        categoria: fornecedor.categoria ?? "",
        prazoMedioDias: fornecedor.prazoMedioDias,
        avaliacao: fornecedor.avaliacao,
        observacoes: fornecedor.observacoes ?? "",
        ativo: fornecedor.ativo,
      }}
      initialAnexos={anexos.map((a) => ({
        id: a.id,
        nome: a.nome,
        nomeArquivo: a.nomeArquivo,
        mimeType: a.mimeType,
        tamanho: a.tamanho,
        criadoEm: a.criadoEm.toISOString(),
      }))}
    />
  );
}
