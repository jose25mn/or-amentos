import { FormaPagamento, StatusCompra } from "@prisma/client";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { BotaoImprimir } from "@/components/pedidos/BotaoImprimir";
import { getPedidoDetalhe } from "@/lib/data";
import { formaPagamentoLabels } from "@/lib/labels";
import { calcularTotaisPedido, FORMAS_A_VISTA } from "@/lib/pedidos/regras";
import { formatCurrency, formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Pedido de compra" };

const LINHAS_MINIMAS = 10;

// Mesmo layout da planilha "REG xx Pedido de Compra - MODELO", para imprimir ou salvar em PDF.
export default async function ImprimirPedidoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const pedido = await getPedidoDetalhe(id);
  if (!pedido) notFound();

  const totais = calcularTotaisPedido({
    itens: pedido.itens.map((item) => ({ quantidade: item.quantidade, valorUnitario: item.valorUnitario })),
    frete: pedido.frete,
    descontoValor: pedido.descontoValor,
  });
  const linhasVazias = Math.max(0, LINHAS_MINIMAS - pedido.itens.length);
  const compra = pedido.compraGerada;
  const inspecionado = compra?.status === StatusCompra.CHEGOU;
  const forma = pedido.formaPagamento;
  const outraForma = forma && !FORMAS_A_VISTA.includes(forma) && forma !== FormaPagamento.BOLETO && forma !== FormaPagamento.FATURADO;

  const celula = "border border-black px-2 py-1 align-top";
  const rotulo = "border border-black px-2 py-1 font-semibold whitespace-nowrap";

  return (
    <main className="min-h-screen bg-white px-4 py-6 text-black print:p-0">
      <style>{`@page { size: A4; margin: 12mm; } @media print { body { background: white !important; } } .folha td, .folha th { border-color: #000; }`}</style>
      <div className="mx-auto mb-4 flex max-w-[190mm] justify-end gap-2 print:hidden">
        <BotaoImprimir />
      </div>

      <div className="folha mx-auto max-w-[190mm] text-[12px] leading-tight">
        <table className="w-full border-collapse">
          <tbody>
            <tr>
              <td className={`${celula} text-center text-lg font-bold`} colSpan={6}>
                PEDIDO DE COMPRA
              </td>
              <td className={`${celula} text-center font-bold`}>Nº: {pedido.codigo}</td>
            </tr>
            <tr>
              <td className={rotulo} colSpan={1}>
                Nome do Fornecedor:
              </td>
              <td className={celula} colSpan={6}>
                {pedido.fornecedorNome ?? pedido.fornecedorSugerido ?? ""}
              </td>
            </tr>
            <tr>
              <td className={rotulo}>Data:</td>
              <td className={celula} colSpan={2}>
                {formatDate(pedido.dataPedido)}
              </td>
              <td className={rotulo}>Responsável:</td>
              <td className={celula} colSpan={3}>
                {pedido.responsavelNome ?? ""}
              </td>
            </tr>
            <tr>
              <td className={rotulo}>Solicitante:</td>
              <td className={celula} colSpan={6}>
                {pedido.solicitanteNome}
                {pedido.setor ? ` · ${pedido.setor}` : ""}
              </td>
            </tr>
          </tbody>
        </table>

        <table className="mt-2 w-full border-collapse">
          <thead>
            <tr className="bg-gray-100">
              <th className={`${celula} w-10`}>Item</th>
              <th className={`${celula} w-14`}>Qtde.</th>
              <th className={`${celula} w-12`}>Uni.</th>
              <th className={celula}>Descrição do Produto</th>
              <th className={`${celula} w-24`}>Valor Unitário</th>
              <th className={`${celula} w-24`}>Total</th>
            </tr>
          </thead>
          <tbody>
            {pedido.itens.map((item, index) => (
              <tr key={item.id}>
                <td className={`${celula} text-center`}>{index + 1}</td>
                <td className={`${celula} text-center`}>{item.quantidade}</td>
                <td className={`${celula} text-center`}>{item.unidade}</td>
                <td className={celula}>{item.descricao}</td>
                <td className={`${celula} text-right`}>{item.valorUnitario === null ? "" : formatCurrency(item.valorUnitario)}</td>
                <td className={`${celula} text-right`}>{item.valorUnitario === null ? "" : formatCurrency(item.valorUnitario * item.quantidade)}</td>
              </tr>
            ))}
            {Array.from({ length: linhasVazias }).map((_, index) => (
              <tr key={`vazio-${index}`}>
                <td className={`${celula} text-center`}>{pedido.itens.length + index + 1}</td>
                <td className={celula}>&nbsp;</td>
                <td className={celula} />
                <td className={celula} />
                <td className={celula} />
                <td className={celula} />
              </tr>
            ))}
          </tbody>
        </table>

        <table className="mt-2 w-full border-collapse">
          <tbody>
            <tr>
              <td className={rotulo} rowSpan={4}>
                Forma de Pagamento:
              </td>
              <td className={celula}>
                <Marcador marcado={!!forma && FORMAS_A_VISTA.includes(forma)} /> À Vista
                {forma && FORMAS_A_VISTA.includes(forma) ? ` (${formaPagamentoLabels[forma]})` : ""}
              </td>
              <td className={rotulo}>Valor Total BRUTO:</td>
              <td className={`${celula} w-28 text-right`}>{formatCurrency(totais.bruto)}</td>
            </tr>
            <tr>
              <td className={celula}>
                <Marcador marcado={forma === FormaPagamento.BOLETO} /> Boleto Bancário
                {forma === FormaPagamento.BOLETO && pedido.vencimentoBoleto ? ` (venc. ${formatDate(pedido.vencimentoBoleto)})` : ""}
              </td>
              <td className={rotulo}>(%) Porcentagem de Desconto:</td>
              <td className={`${celula} text-right`}>{totais.descontoPercentual.toLocaleString("pt-BR")}%</td>
            </tr>
            <tr>
              <td className={celula}>
                <Marcador marcado={forma === FormaPagamento.FATURADO} /> Faturado para: {pedido.faturadoPara ?? ""}
                {outraForma ? (
                  <span className="block">
                    <Marcador marcado /> {formaPagamentoLabels[forma!]}
                  </span>
                ) : null}
              </td>
              <td className={rotulo}>Valor do Desconto:</td>
              <td className={`${celula} text-right`}>{formatCurrency(totais.desconto)}</td>
            </tr>
            <tr>
              <td className={celula}>{totais.frete ? `Frete: ${formatCurrency(totais.frete)}` : ""}</td>
              <td className={rotulo}>Valor Total LÍQUIDO:</td>
              <td className={`${celula} text-right font-bold`}>{formatCurrency(totais.liquido)}</td>
            </tr>
          </tbody>
        </table>

        <table className="mt-2 w-full border-collapse">
          <tbody>
            <tr>
              <td className={rotulo}>Prazo p/ Retirada / Entrega:</td>
              <td className={celula}>{formatDate(pedido.prazoEntrega)}</td>
              <td className={rotulo} rowSpan={2}>
                Inspeção:
              </td>
              <td className={celula}>
                <Marcador marcado={inspecionado && compra?.recebimentoOk === true} /> Aprovado?
              </td>
            </tr>
            <tr>
              <td className={rotulo}>Data da Retirada / Recebimento:</td>
              <td className={celula}>{compra?.recebidoEm ? formatDate(compra.recebidoEm) : ""}</td>
              <td className={celula}>
                <Marcador marcado={inspecionado && compra?.recebimentoOk === false} /> Reprovado?
              </td>
            </tr>
            <tr>
              <td className={rotulo}>NF:</td>
              <td className={celula}>{compra?.notaFiscal ?? ""}</td>
              <td className={rotulo}>Inspecionado Por:</td>
              <td className={celula}>{compra?.recebidoPor ?? ""}</td>
            </tr>
            <tr>
              <td className={celula} colSpan={2} />
              <td className={rotulo}>Nº RNC:</td>
              <td className={celula}>{compra?.numeroRnc ?? ""}</td>
            </tr>
          </tbody>
        </table>

        <table className="mt-2 w-full border-collapse">
          <tbody>
            <tr>
              <td className={`${celula} h-24`}>
                <span className="font-semibold">Observações:</span>
                <p className="mt-1 whitespace-pre-line">{[`Motivo: ${pedido.motivo}`, pedido.observacoesSolicitante].filter(Boolean).join("\n")}</p>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </main>
  );
}

function Marcador({ marcado }: { marcado: boolean }) {
  return <span className="inline-block w-4 text-center font-bold">{marcado ? "☒" : "☐"}</span>;
}
