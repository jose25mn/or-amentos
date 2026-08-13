import { notFound } from "next/navigation";

import { ManutencaoForm } from "@/components/manutencoes/ManutencaoForm";
import { DeleteButton } from "@/components/shared/DeleteButton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { prisma } from "@/lib/prisma";

export default async function ManutencaoDetalhePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [manutencao, anexos] = await Promise.all([
    prisma.manutencao.findUnique({ where: { id } }),
    prisma.manutencaoAnexo.findMany({
      where: { manutencaoId: id },
      orderBy: { criadoEm: "desc" },
    }),
  ]);

  if (!manutencao) notFound();

  return (
    <div className="space-y-4">
      <ManutencaoForm
        manutencao={{
          id: manutencao.id,
          titulo: manutencao.titulo,
          equipamento: manutencao.equipamento,
          local: manutencao.local ?? "",
          responsavel: manutencao.responsavel ?? "",
          status: manutencao.status,
          prioridade: manutencao.prioridade,
          dataAbertura: manutencao.dataAbertura.toISOString(),
          previsaoConclusao: manutencao.previsaoConclusao?.toISOString() ?? "",
          dataConclusao: manutencao.dataConclusao?.toISOString() ?? "",
          descricao: manutencao.descricao ?? "",
          observacoes: manutencao.observacoes ?? "",
        }}
        initialAnexos={anexos.map((anexo) => ({
          id: anexo.id,
          nome: anexo.nome,
          nomeArquivo: anexo.nomeArquivo,
          mimeType: anexo.mimeType,
          tamanho: anexo.tamanho,
          criadoEm: anexo.criadoEm.toISOString(),
        }))}
      />
      <Card>
        <CardHeader>
          <CardTitle>Remocao</CardTitle>
        </CardHeader>
        <CardContent className="flex justify-end">
          <DeleteButton endpoint={`/api/manutencoes/${manutencao.id}`} label="Manutencao" redirectTo="/manutencoes" />
        </CardContent>
      </Card>
    </div>
  );
}
