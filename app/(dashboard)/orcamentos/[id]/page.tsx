import { notFound } from "next/navigation";

import { OrcamentoAcoes } from "@/components/orcamentos/OrcamentoAcoes";
import { OrcamentoDocumento } from "@/components/orcamentos/OrcamentoDocumento";
import { OrcamentoLinhaDoTempo } from "@/components/orcamentos/OrcamentoLinhaDoTempo";
import { OrcamentoStatusBadge } from "@/components/orcamentos/OrcamentoStatusBadge";
import { VoltarLink } from "@/components/shared/VoltarLink";
import { getOrcamentoDocumento } from "@/lib/data";
import { numeroDoc, STATUS_APROVADOS } from "@/lib/labels";
import { contextoDaPagina, pode } from "@/lib/tenant";
import { formatCurrency } from "@/lib/utils";

export const metadata = { title: "Orçamento" };

export default async function OrcamentoPage({ params }: { params: Promise<{ id: string }> }) {
  const ctx = await contextoDaPagina("orcamentos");
  const { id } = await params;
  const resultado = await getOrcamentoDocumento({ id, empresaId: ctx.empresaId });
  if (!resultado) notFound();
  const { orcamento, documento } = resultado;

  const respondido = !!orcamento.respostaEm;
  const decidido = STATUS_APROVADOS.includes(orcamento.status) || orcamento.status === "REPROVADO";

  return (
    <div className="pt-2">
      <div className="no-print mb-6 flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <div className="min-w-0">
          <VoltarLink href="/orcamentos">Orçamentos</VoltarLink>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-[28px] font-bold leading-tight md:text-[32px]">Nº {numeroDoc(orcamento.numero)}</h1>
            <OrcamentoStatusBadge status={orcamento.status} />
          </div>
          <p className="mt-1 text-[15px] text-[var(--muted-foreground)]">
            {documento.cliente.nome} — {formatCurrency(documento.valor)}
          </p>
        </div>
        <OrcamentoAcoes
          id={orcamento.id}
          token={orcamento.tokenPublico}
          numero={numeroDoc(orcamento.numero)}
          titulo={orcamento.titulo}
          valor={formatCurrency(documento.valor)}
          status={orcamento.status}
          empresaNome={documento.empresa.nome}
          cliente={{ nome: documento.cliente.nome, telefone: documento.cliente.telefone, email: documento.cliente.email }}
          podeEditar={pode(ctx.role, "orcamentos", "escrever")}
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_280px]">
        <div className="min-w-0 bg-[var(--background)]">
          <OrcamentoDocumento doc={documento} />
        </div>
        <aside className="no-print space-y-6">
          <section className="rounded-[10px] border bg-[var(--card)] p-5">
            <h2 className="mb-4 text-base font-semibold">Andamento</h2>
            <OrcamentoLinhaDoTempo
              eventos={[
                { texto: "Criado", quando: orcamento.criadoEm.toISOString(), feito: true },
                {
                  texto: orcamento.status === "EM_ANALISE" ? "Ainda não enviado" : "Enviado ao cliente",
                  quando: null,
                  feito: orcamento.status !== "EM_ANALISE",
                },
                {
                  texto: orcamento.visualizadoEm ? "Cliente abriu o link" : "Cliente ainda não abriu",
                  quando: orcamento.visualizadoEm?.toISOString() ?? null,
                  feito: !!orcamento.visualizadoEm,
                },
                {
                  texto: respondido
                    ? `${orcamento.respostaNome} ${orcamento.status === "REPROVADO" ? "recusou" : "aprovou"} pelo link`
                    : decidido
                      ? orcamento.status === "REPROVADO"
                        ? "Recusado"
                        : "Aprovado"
                      : "Aguardando resposta",
                  quando: orcamento.respostaEm?.toISOString() ?? orcamento.dataAprovacao?.toISOString() ?? null,
                  feito: respondido || decidido,
                },
              ]}
            />
          </section>
          {orcamento.observacoes ? (
            <section className="rounded-[10px] border bg-[var(--via-soft)] p-5">
              <h2 className="mb-1 text-sm font-semibold">Anotações internas</h2>
              <p className="whitespace-pre-line text-sm text-[var(--foreground)]/80">{orcamento.observacoes}</p>
            </section>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
