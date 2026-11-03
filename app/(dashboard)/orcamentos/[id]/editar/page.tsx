import { differenceInCalendarDays } from "date-fns";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/layout/PageHeader";
import { OrcamentoForm } from "@/components/orcamentos/OrcamentoForm";
import { VoltarLink } from "@/components/shared/VoltarLink";
import { getEmpresa, getLookups } from "@/lib/data";
import { numeroDoc } from "@/lib/labels";
import { prisma } from "@/lib/prisma";
import { contextoDaPagina } from "@/lib/tenant";
import { decimalToNumber } from "@/lib/utils";

export const metadata = { title: "Editar orçamento" };

const texto = (value: number | null) => (value === null ? "" : String(value));
const dinheiro = (value: number) => (value ? value.toFixed(2).replace(".", ",") : "");

export default async function EditarOrcamentoPage({ params }: { params: Promise<{ id: string }> }) {
  const ctx = await contextoDaPagina("orcamentos", "escrever");
  const { id } = await params;
  const [orcamento, lookups, empresa] = await Promise.all([
    prisma.orcamento.findFirst({ where: { id, empresaId: ctx.empresaId }, include: { itens: { orderBy: { ordem: "asc" } } } }),
    getLookups(ctx.empresaId),
    getEmpresa(ctx.empresaId),
  ]);
  if (!orcamento) notFound();

  return (
    <>
      <PageHeader
        back={<VoltarLink href={`/orcamentos/${orcamento.id}`}>Orçamento nº {numeroDoc(orcamento.numero)}</VoltarLink>}
        title={`Editar orçamento nº ${numeroDoc(orcamento.numero)}`}
      />
      <OrcamentoForm
        clientes={lookups.clientes}
        usuarios={lookups.usuarios}
        padroes={{ validadeDias: empresa.validadeOrcamentoDias, condicoes: empresa.termosOrcamento ?? "" }}
        orcamento={{
          id: orcamento.id,
          values: {
            titulo: orcamento.titulo,
            clienteId: orcamento.clienteId,
            itens: orcamento.itens.map((item) => ({
              descricao: item.descricao,
              unidade: item.unidade ?? "",
              quantidade: String(decimalToNumber(item.quantidade)).replace(".", ","),
              valorUnitario: dinheiro(decimalToNumber(item.valorUnitario)),
            })),
            desconto: dinheiro(decimalToNumber(orcamento.desconto)),
            formaPagamento: orcamento.formaPagamento,
            validadeDias: orcamento.validoAte
              ? String(Math.max(1, differenceInCalendarDays(orcamento.validoAte, orcamento.dataOrcamento)))
              : "",
            temGarantia: orcamento.temGarantia,
            prazoGarantiaDias: texto(orcamento.prazoGarantiaDias),
            prazoIniciarDias: texto(orcamento.prazoIniciarDias),
            prazoEntregarDias: texto(orcamento.prazoEntregarDias),
            oQueEstaIncluso: orcamento.oQueEstaIncluso ?? "",
            condicoes: orcamento.condicoes ?? "",
            status: orcamento.status,
            aprovadoPorId: orcamento.aprovadoPorId ?? "",
            observacoes: orcamento.observacoes ?? "",
          },
        }}
      />
    </>
  );
}
