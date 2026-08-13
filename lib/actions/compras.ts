"use server";

import { revalidatePath } from "next/cache";
import { Prisma, StatusCompra } from "@prisma/client";
import { z } from "zod";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { compraSchema } from "@/lib/validations/compra";

const compraStatusSchema = z
  .object({
    status: z.nativeEnum(StatusCompra),
    recebidoPor: z.string().trim().optional().or(z.literal("")),
    recebidoEm: z.string().optional().or(z.literal("")),
    recebimentoOk: z.boolean().optional(),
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

  return itensTotal.add(new Prisma.Decimal(input.frete || 0));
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
    recebidoPor: input.recebidoPor || null,
    recebidoEm: input.recebidoEm ? new Date(input.recebidoEm) : null,
    recebimentoOk: typeof input.recebimentoOk === "boolean" ? input.recebimentoOk : null,
    observacoes: input.observacoes || null,
  };
}

export async function createCompraAction(payload: unknown) {
  const session = await auth();
  const parsed = compraSchema.parse(payload);
  await prisma.$transaction(async (tx) => {
    const compra = await tx.compra.create({ data: { ...compraData(parsed), criadoPorId: session!.user.id } });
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
  const parsed = compraSchema.parse(payload);
  await prisma.$transaction(async (tx) => {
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
  });
  revalidatePath("/");
  revalidatePath("/compras");
  revalidatePath(`/compras/${id}`);
}

export async function updateCompraStatusAction(id: string, payload: unknown) {
  const parsed = compraStatusSchema.parse(payload);
  await prisma.compra.update({
    where: { id },
    data: {
      status: parsed.status,
      ...(parsed.status === StatusCompra.CHEGOU
        ? {
            recebidoPor: parsed.recebidoPor || null,
            recebidoEm: parsed.recebidoEm ? new Date(parsed.recebidoEm) : null,
            recebimentoOk: typeof parsed.recebimentoOk === "boolean" ? parsed.recebimentoOk : null,
          }
        : {}),
    },
  });
  revalidatePath("/");
  revalidatePath("/compras");
  revalidatePath(`/compras/${id}`);
}

export async function deleteCompraAction(id: string) {
  await prisma.compra.delete({ where: { id } });
  revalidatePath("/");
  revalidatePath("/compras");
}
