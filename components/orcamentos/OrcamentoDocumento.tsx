import { addDays } from "date-fns";

import { APP_NAME } from "@/lib/brand";
import { formaPagamentoLabels, numeroDoc, STATUS_APROVADOS } from "@/lib/labels";
import { cn, formatCurrency, formatDate, formatQuantidade } from "@/lib/utils";
import type { OrcamentoDocumento as Doc } from "@/types";

/*
  A folha do talão. Sempre em "papel claro", mesmo no tema escuro,
  porque é o que o cliente recebe e o que sai na impressão.
*/
const tinta = "#1A2233";
const tintaSuave = "#5B6474";

export function OrcamentoDocumento({
  doc,
  animarCarimbo = false,
  className,
}: {
  doc: Doc;
  animarCarimbo?: boolean;
  className?: string;
}) {
  const aprovado = STATUS_APROVADOS.includes(doc.status);
  const recusado = doc.status === "REPROVADO";
  const cancelado = doc.status === "CANCELADO";
  const garantiaAte =
    doc.temGarantia && doc.prazoGarantiaDias ? `${doc.prazoGarantiaDias} dias` : doc.temGarantia ? "Sim" : "Sem garantia";

  return (
    <article
      className={cn("documento relative mx-auto w-full max-w-[820px] overflow-hidden rounded-[4px] bg-[var(--paper)]", className)}
      style={{ color: tinta, boxShadow: "var(--shadow-paper)" }}
    >
      {/* Canhoto */}
      <header className="flex flex-col gap-6 px-6 pb-6 pt-7 sm:flex-row sm:items-start sm:justify-between sm:px-10">
        <div className="flex min-w-0 items-start gap-4">
          {doc.empresa.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={doc.empresa.logoUrl} alt="" className="h-14 w-14 shrink-0 rounded object-contain" />
          ) : (
            <span
              aria-hidden
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded bg-[#2F48C4] font-display text-xl font-bold text-white"
            >
              {doc.empresa.nome.slice(0, 1).toUpperCase()}
            </span>
          )}
          <div className="min-w-0 text-sm leading-relaxed" style={{ color: tintaSuave }}>
            <p className="font-display text-lg font-bold leading-tight" style={{ color: tinta }}>
              {doc.empresa.nome}
            </p>
            {doc.empresa.cnpj ? <p>CNPJ {doc.empresa.cnpj}</p> : null}
            {[doc.empresa.endereco, doc.empresa.cidade].filter(Boolean).length ? (
              <p>{[doc.empresa.endereco, doc.empresa.cidade].filter(Boolean).join(", ")}</p>
            ) : null}
            {[doc.empresa.telefone, doc.empresa.email].filter(Boolean).length ? (
              <p>{[doc.empresa.telefone, doc.empresa.email].filter(Boolean).join("  ·  ")}</p>
            ) : null}
          </div>
        </div>
        <div className="shrink-0 sm:text-right">
          <p className="text-sm font-medium" style={{ color: tintaSuave }}>
            Orçamento
          </p>
          <p className="font-display text-[40px] font-extrabold leading-none tabular" style={{ color: "#2F48C4" }}>
            <span className="mr-1 text-2xl font-bold">Nº</span>
            {numeroDoc(doc.numero)}
          </p>
          <dl className="mt-3 grid grid-cols-[auto_auto] gap-x-3 gap-y-0.5 text-sm sm:justify-end">
            <dt style={{ color: tintaSuave }}>Emitido em</dt>
            <dd className="tabular font-medium">{formatDate(doc.dataOrcamento)}</dd>
            {doc.validoAte ? (
              <>
                <dt style={{ color: tintaSuave }}>Válido até</dt>
                <dd className="tabular font-medium">{formatDate(doc.validoAte)}</dd>
              </>
            ) : null}
          </dl>
        </div>
      </header>

      <div className="serrilha" style={{ ["--serrilha-bg" as string]: "var(--background)" }} />

      <div className="relative px-6 pb-8 pt-7 sm:px-10">
        {aprovado || recusado || cancelado ? (
          <div className="pointer-events-none mb-5 flex justify-end pr-2 sm:absolute sm:right-12 sm:top-6 sm:mb-0 sm:pr-0">
            <span
              className={cn("carimbo text-2xl", animarCarimbo && "carimbo-anima")}
              style={{ color: aprovado ? "#1E7A4C" : recusado ? "#C23B2E" : "#5B6474" }}
            >
              {aprovado ? "Aprovado" : recusado ? "Recusado" : "Cancelado"}
              {doc.respostaEm ? <small>{formatDate(doc.respostaEm)}</small> : null}
            </span>
          </div>
        ) : null}

        <div className="mb-6 text-sm sm:max-w-[65%]">
          <p style={{ color: tintaSuave }}>Para</p>
          <p className="text-base font-semibold">{doc.cliente.nome}</p>
          <p style={{ color: tintaSuave }}>
            {[doc.cliente.cnpj, doc.cliente.telefone, doc.cliente.email].filter(Boolean).join("  ·  ")}
          </p>
          {doc.cliente.endereco ? <p style={{ color: tintaSuave }}>{doc.cliente.endereco}</p> : null}
        </div>

        <h2 className="mb-4 text-xl font-bold sm:text-2xl">{doc.titulo}</h2>

        {/* Itens */}
        <ul className="divide-y border-y-2 text-sm sm:hidden print:hidden" style={{ borderColor: tinta }}>
          {doc.itens.map((item) => (
            <li key={item.id} className="py-2.5" style={{ borderColor: "#E4E7EC" }}>
              <p>{item.descricao}</p>
              <p className="mt-0.5 flex justify-between gap-3 tabular">
                <span style={{ color: tintaSuave }}>
                  {formatQuantidade(item.quantidade)}
                  {item.unidade ? ` ${item.unidade}` : ""} × {formatCurrency(item.valorUnitario)}
                </span>
                <span className="font-medium">{formatCurrency(item.quantidade * item.valorUnitario)}</span>
              </p>
            </li>
          ))}
        </ul>
        <div className="hidden sm:block print:block">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b-2 text-left" style={{ borderColor: tinta, color: tintaSuave }}>
                <th scope="col" className="py-2 pr-3 font-medium">
                  Descrição
                </th>
                <th scope="col" className="w-20 py-2 pr-3 text-right font-medium">
                  Qtd.
                </th>
                <th scope="col" className="w-28 py-2 pr-3 text-right font-medium">
                  Unitário
                </th>
                <th scope="col" className="w-32 py-2 text-right font-medium">
                  Total
                </th>
              </tr>
            </thead>
            <tbody>
              {doc.itens.map((item) => (
                <tr key={item.id} className="border-b" style={{ borderColor: "#E4E7EC" }}>
                  <td className="py-2.5 pr-3 align-top">{item.descricao}</td>
                  <td className="py-2.5 pr-3 text-right align-top tabular">
                    {formatQuantidade(item.quantidade)}
                    {item.unidade ? <span style={{ color: tintaSuave }}> {item.unidade}</span> : null}
                  </td>
                  <td className="py-2.5 pr-3 text-right align-top tabular">{formatCurrency(item.valorUnitario)}</td>
                  <td className="py-2.5 text-right align-top font-medium tabular">
                    {formatCurrency(item.quantidade * item.valorUnitario)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-4 flex justify-end">
          <dl className="grid w-full max-w-xs grid-cols-[1fr_auto] gap-y-1 text-sm">
            {doc.desconto > 0 ? (
              <>
                <dt style={{ color: tintaSuave }}>Subtotal</dt>
                <dd className="text-right tabular">{formatCurrency(doc.subtotal)}</dd>
                <dt style={{ color: tintaSuave }}>Desconto</dt>
                <dd className="text-right tabular">− {formatCurrency(doc.desconto)}</dd>
              </>
            ) : null}
            <dt className="mt-2 self-end pb-1 font-semibold">Total</dt>
            <dd className="mt-2 rounded px-2 py-1 text-right font-display text-2xl font-extrabold tabular" style={{ background: "#FDF3C4" }}>
              {formatCurrency(doc.valor)}
            </dd>
          </dl>
        </div>

        {/* Condições */}
        <dl className="mt-8 grid grid-cols-2 gap-x-6 gap-y-4 border-t pt-6 text-sm sm:grid-cols-4" style={{ borderColor: "#E4E7EC" }}>
          <Condicao rotulo="Pagamento" valor={formaPagamentoLabels[doc.formaPagamento]} />
          <Condicao rotulo="Início" valor={doc.prazoIniciarDias !== null ? prazo(doc.prazoIniciarDias, "após aprovação") : "A combinar"} />
          <Condicao rotulo="Entrega" valor={doc.prazoEntregarDias !== null ? prazo(doc.prazoEntregarDias, "após início") : "A combinar"} />
          <Condicao rotulo="Garantia" valor={garantiaAte} />
        </dl>

        {doc.oQueEstaIncluso ? (
          <section className="mt-6 text-sm">
            <h3 className="mb-1 font-sans text-sm font-semibold">O que está incluso</h3>
            <p className="whitespace-pre-line leading-relaxed" style={{ color: tintaSuave }}>
              {doc.oQueEstaIncluso}
            </p>
          </section>
        ) : null}

        {doc.condicoes ? (
          <section className="mt-5 text-sm">
            <h3 className="mb-1 font-sans text-sm font-semibold">Condições</h3>
            <p className="whitespace-pre-line leading-relaxed" style={{ color: tintaSuave }}>
              {doc.condicoes}
            </p>
          </section>
        ) : null}

        {doc.respostaEm && doc.respostaNome ? (
          <section className="mt-6 rounded border-l-4 px-4 py-3 text-sm" style={{ borderColor: recusado ? "#C23B2E" : "#1E7A4C", background: "#F6F7F9" }}>
            <p>
              <strong>{doc.respostaNome}</strong> {recusado ? "recusou" : "aprovou"} este orçamento em {formatDate(doc.respostaEm)}.
            </p>
            {doc.respostaCliente ? <p className="mt-1 italic" style={{ color: tintaSuave }}>“{doc.respostaCliente}”</p> : null}
          </section>
        ) : null}
      </div>

      <footer className="flex items-center justify-between border-t px-6 py-3 text-xs sm:px-10" style={{ borderColor: "#E4E7EC", color: tintaSuave }}>
        <span>
          {doc.empresa.nome} · Orçamento nº {numeroDoc(doc.numero)}
        </span>
        <span>Emitido com {APP_NAME}</span>
      </footer>
    </article>
  );
}

function Condicao({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <div>
      <dt style={{ color: tintaSuave }}>{rotulo}</dt>
      <dd className="mt-0.5 font-semibold">{valor}</dd>
    </div>
  );
}

function prazo(dias: number, sufixo: string) {
  if (dias === 0) return "Imediato";
  return `${dias} ${dias === 1 ? "dia" : "dias"} ${sufixo}`;
}

/** Documento de exemplo para a página inicial. */
export function documentoExemplo(): Doc {
  const hoje = new Date();
  return {
    numero: 128,
    titulo: "Manutenção preventiva — 3 aparelhos de ar-condicionado",
    status: "APROVADO",
    dataOrcamento: hoje.toISOString(),
    validoAte: addDays(hoje, 15).toISOString(),
    subtotal: 1180,
    desconto: 80,
    valor: 1100,
    formaPagamento: "PIX",
    temGarantia: true,
    prazoGarantiaDias: 90,
    prazoIniciarDias: 2,
    prazoEntregarDias: 1,
    oQueEstaIncluso: "Limpeza de filtros e serpentinas, verificação de gás e teste elétrico.",
    condicoes: null,
    respostaNome: "Marina Souza",
    respostaCliente: null,
    respostaEm: hoje.toISOString(),
    itens: [
      { id: "1", descricao: "Higienização completa split 12.000 BTUs", unidade: "un", quantidade: 3, valorUnitario: 260 },
      { id: "2", descricao: "Recarga de gás R-410A", unidade: "kg", quantidade: 1.5, valorUnitario: 160 },
      { id: "3", descricao: "Deslocamento", unidade: null, quantidade: 1, valorUnitario: 160 },
    ],
    cliente: { nome: "Clínica Bem Viver", cnpj: null, telefone: "(48) 99812-4410", email: null, endereco: null },
    empresa: {
      nome: "Frio Certo Climatização",
      cnpj: "12.345.678/0001-90",
      telefone: "(48) 3524-0000",
      email: null,
      endereco: null,
      cidade: "Criciúma, SC",
      logoUrl: null,
    },
  };
}
