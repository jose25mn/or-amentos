import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { OrcamentoDocumento } from "@/components/orcamentos/OrcamentoDocumento";
import { RespostaCliente } from "@/components/orcamentos/RespostaCliente";
import { getOrcamentoDocumento } from "@/lib/data";
import { numeroDoc } from "@/lib/labels";
import { prisma } from "@/lib/prisma";
import { aconteceuHaPouco } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Orçamento",
  robots: { index: false, follow: false },
};

export default async function OrcamentoPublicoPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const resultado = await getOrcamentoDocumento({ tokenPublico: token });
  if (!resultado) notFound();
  const { orcamento, documento } = resultado;

  if (!orcamento.visualizadoEm) {
    await prisma.orcamento.updateMany({ where: { id: orcamento.id, visualizadoEm: null }, data: { visualizadoEm: new Date() } });
  }

  const aberto = orcamento.status === "EM_ANALISE" || orcamento.status === "AGUARDANDO_RETORNO";
  const vencido = !!orcamento.validoAte && orcamento.validoAte < new Date();

  return (
    <main className="min-h-screen px-3 pb-40 pt-6 sm:px-6 sm:pt-10">
      <OrcamentoDocumento doc={documento} animarCarimbo={aconteceuHaPouco(orcamento.respostaEm)} />
      <RespostaCliente
        token={token}
        numero={numeroDoc(orcamento.numero)}
        empresa={documento.empresa.nome}
        telefoneEmpresa={documento.empresa.telefone}
        estado={aberto ? (vencido ? "vencido" : "aberto") : orcamento.respostaEm ? "respondido" : "fechado"}
      />
    </main>
  );
}
