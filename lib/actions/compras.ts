"use server";

import { revalidatePath } from "next/cache";
import { Prisma, StatusCompra } from "@prisma/client";
import { z } from "zod";

import { requireRole, ROLES_COMPRAS } from "@/lib/auth-guard";
import { notificarSincronizacao, sincronizarPedidoComRecebimento } from "@/lib/pedidos/sincronizacao";
import { prisma } from "@/lib/prisma";
import { compraSchema } from "@/lib/validations/compra";

const compraStatusSchema = z
  .object({
    status: z.nativeEnum(StatusCompra),
    recebidoPor: z.string().trim().optional().or(z.literal("")),
    recebidoEm: z.string().optional().or(z.literal("")),
    recebimentoOk: z.boolean().optional(),
    notaFiscal: z.string().trim().max(60, "Use no maximo 60 caracteres").optional().or(z.literal("")),
    numeroRnc: z.string().trim().max(60, "Use no maximo 60 caracteres").optional().or(z.literal("")),
  })
  .superRefine((data, ctx) => {
    if (data.status !== StatusCompra.CHEGOU) return;
    if (!data.recebidoPor) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["recebidoPor"], message: "Informe quem recebeu" });
    }
    if (!data.recebidoEm) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["recebidoEm"], message: "Informe data e hora do recebimento" });
    }
    if (typeof data.recebimentoOk !== "boolean") {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["recebimentoOk"], message: "Informe se estava tudo ok" });
    }
  });
function compraTotal(input: ReturnType<typeof compraSchema.parse>) {
  if (!input.itens.length) {
    return new Prisma.Decimal(input.valor || 0);
  }

  const itensTotal = input.itens.reduce((total, item) => {
    const valorUnitario = new Prisma.Decimal(item.valorUnitario || 0);
    return total.add(valorUnitario.mul(item.quantidade || 0));
  }, new Prisma.Decimal(0));

  return itensTotal.add(new Prisma.Decimal(input.frete || 0)).sub(new Prisma.Decimal(input.desconto || 0));
}

function compraItensData(input: ReturnType<typeof compraSchema.parse>) {
  return input.itens.map((item) => {
    const valorUnitario = new Prisma.Decimal(item.valorUnitario || 0);
    const quantidade = item.quantidade || 0;
    return {
      produto: item.produto,
      fabricante: item.fabricante || null,
      quantidade,
      valorUnitario,
      valorTotal: valorUnitario.mul(quantidade),
    };
  });
}

function compraData(input: ReturnType<typeof compraSchema.parse>) {
  return {
    nome: input.nome,
    fornecedorId: input.fornecedorId,
    dataCompra: new Date(input.dataCompra),
    prazoEntrega: input.prazoEntrega ? new Date(input.prazoEntrega) : null,
    status: input.status,
    formaPagamento: input.formaPagamento,
    vencimentoBoleto: input.vencimentoBoleto ? new Date(input.vencimentoBoleto) : null,
    recorrente: input.recorrente,
    frequenciaRecorrencia: input.frequenciaRecorrencia,
    avisoDiasAntes: input.avisoDiasAntes,
    notificarEmail: input.notificarEmail,
    notificarWhatsapp: input.notificarWhatsapp,
    whatsappDestino: input.notificarWhatsapp ? input.whatsappDestino || null : null,
    valor: compraTotal(input),
    frete: new Prisma.Decimal(input.frete || 0),
    desconto: new Prisma.Decimal(input.desconto || 0),
    recebidoPor: input.recebidoPor || null,
    recebidoEm: input.recebidoEm ? new Date(input.recebidoEm) : null,
    recebimentoOk: typeof input.recebimentoOk === "boolean" ? input.recebimentoOk : null,
    notaFiscal: input.notaFiscal || null,
    numeroRnc: input.numeroRnc || null,
    observacoes: input.observacoes || null,
  };
}

export async function createCompraAction(payload: unknown) {
  const user = await requireRole(ROLES_COMPRAS);
  const parsed = compraSchema.parse(payload);
  await prisma.$transaction(async (tx) => {
    const compra = await tx.compra.create({ data: { ...compraData(parsed), criadoPorId: user.id } });
    const itens = compraItensData(parsed);
    if (itens.length) {
      await tx.compraItem.createMany({
        data: itens.map((item) => ({ ...item, compraId: compra.id })),
      });
    }
  });
  revalidatePath("/");
  revalidatePath("/compras");
}

export async function updateCompraAction(id: string, payload: unknown) {
  await requireRole(ROLES_COMPRAS);
  const parsed = compraSchema.parse(payload);
  const anterior = await prisma.compra.findUnique({ where: { id }, select: { status: true, recebimentoOk: true } });
  const sincronizacao = await prisma.$transaction(async (tx) => {
    await tx.compra.update({
      where: { id },
      data: compraData(parsed),
    });
    await tx.compraItem.deleteMany({ where: { compraId: id } });
    const itens = compraItensData(parsed);
    if (itens.length) {
      await tx.compraItem.createMany({
        data: itens.map((item) => ({ ...item, compraId: id })),
      });
    }
    return sincronizarPedidoComRecebimento(tx, id, anterior);
  });
  await notificarSincronizacao(sincronizacao);
  revalidatePath("/");
  revalidatePath("/compras");
  revalidatePath(`/compras/${id}`);
  revalidatePath("/pedidos");
}

export async function updateCompraStatusAction(id: string, payload: unknown) {
  await requireRole(ROLES_COMPRAS);
  const parsed = compraStatusSchema.parse(payload);
  const anterior = await prisma.compra.findUnique({ where: { id }, select: { status: true, recebimentoOk: true } });
  const sincronizacao = await prisma.$transaction(async (tx) => {
    await tx.compra.update({
      where: { id },
      data: {
        status: parsed.status,
        ...(parsed.status === StatusCompra.CHEGOU
          ? {
              recebidoPor: parsed.recebidoPor || null,
              recebidoEm: parsed.recebidoEm ? new Date(parsed.recebidoEm) : null,
              recebimentoOk: typeof parsed.recebimentoOk === "boolean" ? parsed.recebimentoOk : null,
              notaFiscal: parsed.notaFiscal || null,
              numeroRnc: parsed.recebimentoOk === false ? parsed.numeroRnc || null : null,
            }
          : {}),
      },
    });
    return sincronizarPedidoComRecebimento(tx, id, anterior);
  });
  await notificarSincronizacao(sincronizacao);
  revalidatePath("/");
  revalidatePath("/compras");
  revalidatePath(`/compras/${id}`);
  revalidatePath("/pedidos");
}

export async function deleteCompraAction(id: string) {
  await requireRole(ROLES_COMPRAS);
  await prisma.compra.delete({ where: { id } });
  revalidatePath("/");
  revalidatePath("/compras");
}
