"use server";

import { revalidatePath } from "next/cache";
import { FormaPagamento, Prisma, StatusCompra, StatusManutencao, StatusOrcamento, TipoOrcamento } from "@prisma/client";

import { requireRole, ROLES_ORCAMENTOS } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import { orcamentoSchema, orcamentoStatusUpdateSchema } from "@/lib/validations/orcamento";

function isApprovedStatus(status: StatusOrcamento) {
  return status === StatusOrcamento.APROVADO || status === StatusOrcamento.EM_EXECUCAO || status === StatusOrcamento.CONCLUIDO;
}

function compraTotal(input: ReturnType<typeof orcamentoSchema.parse>) {
  if (input.tipo !== TipoOrcamento.COMPRA) {
    return new Prisma.Decimal(input.valor || 0);
  }

  const itensTotal = input.itens.reduce((total, item) => {
    const valorUnitario = new Prisma.Decimal(item.valorUnitario || 0);
    return total.add(valorUnitario.mul(item.quantidade || 0));
  }, new Prisma.Decimal(0));

  return itensTotal.add(new Prisma.Decimal(input.frete || 0));
}

function orcamentoItensData(input: ReturnType<typeof orcamentoSchema.parse>) {
  return input.itens.map((item) => {
    const valorUnitario = new Prisma.Decimal(item.valorUnitario || 0);
    const quantidade = item.quantidade || 0;
    return {
      produto: item.produto ?? "",
      fabricante: item.fabricante || null,
      quantidade,
      valorUnitario,
      valorTotal: valorUnitario.mul(quantidade),
    };
  });
}

function compraItensFromOrcamentoData(input: ReturnType<typeof orcamentoSchema.parse>) {
  return orcamentoItensData(input);
}

function orcamentoData(input: ReturnType<typeof orcamentoSchema.parse>) {
  const needsApproval =
    input.status === StatusOrcamento.APROVADO ||
    input.status === StatusOrcamento.EM_EXECUCAO ||
    input.status === StatusOrcamento.CONCLUIDO;
  return {
    nome: input.nome,
    tipo: input.tipo,
    valor: compraTotal(input),
    frete: input.tipo === TipoOrcamento.COMPRA ? new Prisma.Decimal(input.frete || 0) : new Prisma.Decimal(0),
    formaPagamento: input.formaPagamento,
    temGarantia: input.temGarantia,
    prazoGarantiaDias: input.temGarantia ? input.prazoGarantiaDias ?? null : null,
    prazoIniciarDias: input.prazoIniciarDias ?? null,
    prazoEntregarDias: input.prazoEntregarDias ?? null,
    oQueEstaIncluso: input.oQueEstaIncluso || null,
    status: input.status,
    aprovadoPorId: needsApproval ? input.aprovadoPorId || null : null,
    observacoes: input.observacoes || null,
  };
}

function statusCompraData(input: ReturnType<typeof orcamentoStatusUpdateSchema.parse>, fallback: { nome: string; valor: Prisma.Decimal; formaPagamento: FormaPagamento }) {
  return {
    nome: input.compraNome || fallback.nome,
    fornecedorId: input.compraFornecedorId!,
    dataCompra: new Date(input.compraDataCompra || new Date()),
    prazoEntrega: input.compraPrazoEntrega ? new Date(input.compraPrazoEntrega) : null,
    status: input.compraStatus ?? StatusCompra.PENDENTE,
    formaPagamento: input.compraFormaPagamento ?? fallback.formaPagamento,
    vencimentoBoleto:
      (input.compraFormaPagamento ?? fallback.formaPagamento) === FormaPagamento.BOLETO && input.compraVencimentoBoleto
        ? new Date(input.compraVencimentoBoleto)
        : null,
    valor: new Prisma.Decimal(input.compraValor || fallback.valor),
    observacoes: null,
  };
}

function statusManutencaoData(input: ReturnType<typeof orcamentoStatusUpdateSchema.parse>, fallback: { nome: string; oQueEstaIncluso: string | null; observacoes: string | null }) {
  return {
    titulo: input.manutencaoTitulo || fallback.nome,
    equipamento: input.manutencaoEquipamento!,
    local: input.manutencaoLocal || null,
    responsavel: input.manutencaoResponsavel || null,
    status: input.manutencaoStatus ?? StatusManutencao.ABERTA,
    prioridade: input.manutencaoPrioridade!,
    dataAbertura: new Date(),
    previsaoConclusao: input.manutencaoPrevisaoConclusao ? new Date(input.manutencaoPrevisaoConclusao) : null,
    descricao: input.manutencaoDescricao || fallback.oQueEstaIncluso || null,
    observacoes: fallback.observacoes,
  };
}

function compraData(input: ReturnType<typeof orcamentoSchema.parse>) {
  const total = compraTotal(input);
  return {
    nome: input.compraNome || input.nome,
    fornecedorId: input.compraFornecedorId!,
    dataCompra: new Date(input.compraDataCompra!),
    prazoEntrega: input.compraPrazoEntrega ? new Date(input.compraPrazoEntrega) : null,
    status: input.compraStatus ?? StatusCompra.PENDENTE,
    formaPagamento: input.compraFormaPagamento ?? input.formaPagamento,
    vencimentoBoleto:
      (input.compraFormaPagamento ?? input.formaPagamento) === FormaPagamento.BOLETO && input.compraVencimentoBoleto
        ? new Date(input.compraVencimentoBoleto)
        : null,
    valor: new Prisma.Decimal(input.compraValor || total.toString()),
    frete: input.tipo === TipoOrcamento.COMPRA ? new Prisma.Decimal(input.frete || 0) : new Prisma.Decimal(0),
    observacoes: input.observacoes || null,
  };
}

export async function createOrcamentoAction(payload: unknown) {
  const user = await requireRole(ROLES_ORCAMENTOS);
  const parsed = orcamentoSchema.parse(payload);
  await prisma.$transaction(async (tx) => {
    const orcamento = await tx.orcamento.create({
      data: {
        ...orcamentoData(parsed),
        dataAprovacao: isApprovedStatus(parsed.status) ? new Date() : null,
        criadoPorId: user.id,
      },
    });
    if (parsed.tipo === TipoOrcamento.COMPRA) {
      const itens = orcamentoItensData(parsed);
      if (itens.length) {
        await tx.orcamentoItem.createMany({
          data: itens.map((item) => ({ ...item, orcamentoId: orcamento.id })),
        });
      }
    }

    if (isApprovedStatus(parsed.status) && parsed.tipo === TipoOrcamento.COMPRA) {
      const compra = await tx.compra.create({
        data: {
          ...compraData(parsed),
          criadoPorId: user.id,
        },
      });
      const compraItens = compraItensFromOrcamentoData(parsed);
      if (compraItens.length) {
        await tx.compraItem.createMany({
          data: compraItens.map((item) => ({ ...item, compraId: compra.id })),
        });
      }
      await tx.orcamento.update({
        where: { id: orcamento.id },
        data: { compraGeradaId: compra.id },
      });
    }
  });
  revalidatePath("/");
  revalidatePath("/orcamentos");
  revalidatePath("/orcamentos/compras");
  revalidatePath("/orcamentos/manutencoes");
  revalidatePath("/compras");
}

export async function updateOrcamentoAction(id: string, payload: unknown) {
  await requireRole(ROLES_ORCAMENTOS);
  const parsed = orcamentoSchema.parse(payload);
  const current = await prisma.orcamento.findUnique({ where: { id }, select: { status: true, dataAprovacao: true, compraGeradaId: true, criadoPorId: true } });
  const nextApproved = isApprovedStatus(parsed.status);
  const previousApproved = current ? isApprovedStatus(current.status) : false;
  await prisma.$transaction(async (tx) => {
    const updated = await tx.orcamento.update({
      where: { id },
      data: {
        ...orcamentoData(parsed),
        dataAprovacao: nextApproved ? (previousApproved ? current?.dataAprovacao ?? new Date() : new Date()) : null,
      },
    });
    await tx.orcamentoItem.deleteMany({ where: { orcamentoId: id } });
    if (parsed.tipo === TipoOrcamento.COMPRA) {
      const itens = orcamentoItensData(parsed);
      if (itens.length) {
        await tx.orcamentoItem.createMany({
          data: itens.map((item) => ({ ...item, orcamentoId: id })),
        });
      }
    }

    if (nextApproved && parsed.tipo === TipoOrcamento.COMPRA) {
      if (updated.compraGeradaId) {
        await tx.compra.update({
          where: { id: updated.compraGeradaId },
          data: compraData(parsed),
        });
        await tx.compraItem.deleteMany({ where: { compraId: updated.compraGeradaId } });
        const compraItens = compraItensFromOrcamentoData(parsed);
        if (compraItens.length) {
          await tx.compraItem.createMany({
            data: compraItens.map((item) => ({ ...item, compraId: updated.compraGeradaId! })),
          });
        }
      } else {
        const compra = await tx.compra.create({
          data: {
            ...compraData(parsed),
            criadoPorId: current?.criadoPorId ?? updated.criadoPorId,
          },
        });
        const compraItens = compraItensFromOrcamentoData(parsed);
        if (compraItens.length) {
          await tx.compraItem.createMany({
            data: compraItens.map((item) => ({ ...item, compraId: compra.id })),
          });
        }
        await tx.orcamento.update({
          where: { id },
          data: { compraGeradaId: compra.id },
        });
      }
    }
  });
  revalidatePath("/");
  revalidatePath("/orcamentos");
  revalidatePath("/orcamentos/compras");
  revalidatePath("/orcamentos/manutencoes");
  revalidatePath("/compras");
  revalidatePath(`/orcamentos/${id}`);
}

export async function updateOrcamentoStatusAction(id: string, payload: unknown) {
  const user = await requireRole(ROLES_ORCAMENTOS);
  const parsed = orcamentoStatusUpdateSchema.parse(payload);
  const current = await prisma.orcamento.findUnique({
    where: { id },
    select: {
      id: true,
      nome: true,
      tipo: true,
      valor: true,
      formaPagamento: true,
      status: true,
      dataAprovacao: true,
      compraGeradaId: true,
      manutencaoGeradaId: true,
      criadoPorId: true,
      oQueEstaIncluso: true,
      observacoes: true,
    },
  });

  if (!current) throw new Error("Orcamento nao encontrado");

  const nextApproved = isApprovedStatus(parsed.status);
  const previousApproved = isApprovedStatus(current.status);

  await prisma.$transaction(async (tx) => {
    const updated = await tx.orcamento.update({
      where: { id },
      data: {
        status: parsed.status,
        aprovadoPorId: nextApproved ? parsed.aprovadoPorId || user.id || null : null,
        dataAprovacao: nextApproved ? (previousApproved ? current.dataAprovacao ?? new Date() : new Date()) : null,
      },
    });

    if (nextApproved && current.tipo === TipoOrcamento.COMPRA) {
      const needsCompraFields = !updated.compraGeradaId;
      if (needsCompraFields && (!parsed.compraFornecedorId || !parsed.compraValor)) {
        throw new Error("Dados da compra incompletos");
      }

      if (updated.compraGeradaId) {
        await tx.compra.update({
          where: { id: updated.compraGeradaId },
          data: statusCompraData(parsed, current),
        });
      } else {
        const compra = await tx.compra.create({
          data: {
            ...statusCompraData(parsed, current),
            criadoPorId: user.id ?? current.criadoPorId,
          },
        });
        await tx.orcamento.update({
          where: { id },
          data: { compraGeradaId: compra.id },
        });
      }
    }

    if (nextApproved && current.tipo === TipoOrcamento.MANUTENCAO) {
      const needsManutencaoFields = !updated.manutencaoGeradaId;
      if (needsManutencaoFields && (!parsed.manutencaoEquipamento || !parsed.manutencaoPrioridade)) {
        throw new Error("Dados da manutencao incompletos");
      }

      if (updated.manutencaoGeradaId) {
        await tx.manutencao.update({
          where: { id: updated.manutencaoGeradaId },
          data: statusManutencaoData(parsed, current),
        });
      } else {
        const manutencao = await tx.manutencao.create({
          data: {
            ...statusManutencaoData(parsed, current),
            criadoPorId: user.id ?? current.criadoPorId,
          },
        });
        await tx.orcamento.update({
          where: { id },
          data: { manutencaoGeradaId: manutencao.id },
        });
      }
    }
  });

  revalidatePath("/");
  revalidatePath("/orcamentos");
  revalidatePath("/orcamentos/compras");
  revalidatePath("/orcamentos/manutencoes");
  revalidatePath("/compras");
  revalidatePath("/manutencoes");
  revalidatePath(`/orcamentos/${id}`);
}

export async function deleteOrcamentoAction(id: string) {
  await requireRole(ROLES_ORCAMENTOS);
  await prisma.orcamento.delete({ where: { id } });
  revalidatePath("/");
  revalidatePath("/orcamentos");
  revalidatePath("/orcamentos/compras");
  revalidatePath("/orcamentos/manutencoes");
}
