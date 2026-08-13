import { FormaPagamento, Role, StatusCompra } from "@prisma/client";
import { addDays, format, isAfter } from "date-fns";

import { resend } from "./email/resend";
import { BoletoVencendoEmail } from "./email/templates/boletoVencendo";
import { EntregaAtrasadaEmail } from "./email/templates/entregaAtrasada";
import { GarantiaExpirandoEmail } from "./email/templates/garantiaExpirando";
import { prisma } from "./prisma";
import { proximoVencimentoRecorrente } from "./recorrencia";
import { decimalToNumber, formatCurrency } from "./utils";

export type AlertasResumo = {
  boletosAlertados: number;
  entregasAtrasadas: number;
  garantiasExpirando: number;
};

export async function executarAlertas(): Promise<AlertasResumo> {
  const today = new Date();
  const thirtyDays = addDays(today, 30);

  const [usuarios, compras, orcamentos] = await Promise.all([
    prisma.usuario.findMany({
      where: {
        ativo: true,
        role: { in: [Role.ADMIN, Role.COMPRADOR] },
      },
      select: { email: true },
    }),
    prisma.compra.findMany({
      where: {
        status: StatusCompra.PENDENTE,
        OR: [
          {
            formaPagamento: FormaPagamento.BOLETO,
            vencimentoBoleto: { not: null },
          },
          {
            prazoEntrega: { lt: today },
            status: StatusCompra.PENDENTE,
          },
        ],
      },
      include: { fornecedor: true },
    }),
    prisma.orcamento.findMany({
      where: {
        temGarantia: true,
        dataAprovacao: { not: null },
        prazoGarantiaDias: { not: null },
      },
    }),
  ]);

  const boletos = compras
    .filter((item) => {
      if (item.formaPagamento !== FormaPagamento.BOLETO || !item.vencimentoBoleto) return false;
      const due = item.recorrente ? proximoVencimentoRecorrente(item.vencimentoBoleto, item.frequenciaRecorrencia, today) : item.vencimentoBoleto;
      if (item.ultimoVencimentoNotificado && item.ultimoVencimentoNotificado.getTime() === due.getTime()) return false;
      return !isAfter(due, addDays(today, item.avisoDiasAntes));
    })
    .map((item) => ({
      ...item,
      proximoVencimento: item.recorrente ? proximoVencimentoRecorrente(item.vencimentoBoleto!, item.frequenciaRecorrencia, today) : item.vencimentoBoleto!,
    }));
  const entregas = compras.filter((item) => item.prazoEntrega && item.prazoEntrega < today && item.status === StatusCompra.PENDENTE);
  const garantias = orcamentos.filter((item) => {
    if (!item.dataAprovacao || !item.prazoGarantiaDias) return false;
    const expiration = addDays(item.dataAprovacao, item.prazoGarantiaDias);
    return expiration >= today && expiration <= thirtyDays;
  });

  const recipients = usuarios.map((user) => user.email);
  const from = process.env.EMAIL_FROM || process.env.EMAIL_ADMIN || "sistema@localhost";

  if (recipients.length && resend) {
    const boletosEmail = boletos.filter((item) => item.notificarEmail);
    if (boletosEmail.length) {
      await resend.emails.send({
        from,
        to: recipients,
        subject: "Boletos vencendo",
        react: BoletoVencendoEmail({
          items: boletosEmail.map((item) => ({
            fornecedor: item.fornecedor.nome,
            vencimento: format(item.proximoVencimento, "dd/MM/yyyy"),
            valor: formatCurrency(decimalToNumber(item.valor)),
          })),
        }),
      });
      await marcarBoletosNotificados(boletosEmail);
    }

    if (entregas.length) {
      await resend.emails.send({
        from,
        to: recipients,
        subject: "Entregas atrasadas",
        react: EntregaAtrasadaEmail({
          items: entregas.map((item) => ({
            fornecedor: item.fornecedor.nome,
            prazoEntrega: format(item.prazoEntrega!, "dd/MM/yyyy"),
            valor: formatCurrency(decimalToNumber(item.valor)),
          })),
        }),
      });
    }

    if (garantias.length) {
      await resend.emails.send({
        from,
        to: recipients,
        subject: "Garantias expirando",
        react: GarantiaExpirandoEmail({
          items: garantias.map((item) => ({
            cliente: item.nome,
            expiracao: format(addDays(item.dataAprovacao!, item.prazoGarantiaDias!), "dd/MM/yyyy"),
            valor: formatCurrency(decimalToNumber(item.valor)),
          })),
        }),
      });
    }
  }

  await enviarAlertasWhatsapp(boletos.filter((item) => item.notificarWhatsapp && item.whatsappDestino));

  return {
    boletosAlertados: boletos.length,
    entregasAtrasadas: entregas.length,
    garantiasExpirando: garantias.length,
  };
}

async function marcarBoletosNotificados(items: Array<{ id: string; proximoVencimento: Date }>) {
  await Promise.all(
    items.map((item) =>
      prisma.compra.update({
        where: { id: item.id },
        data: { ultimoVencimentoNotificado: item.proximoVencimento },
      }),
    ),
  );
}

async function enviarAlertasWhatsapp(items: Array<{ id: string; nome: string; fornecedor: { nome: string }; whatsappDestino: string | null; proximoVencimento: Date; valor: { toString(): string } | number | string }>) {
  const webhookUrl = process.env.WHATSAPP_WEBHOOK_URL;
  if (!webhookUrl || !items.length) return;

  const sent: Array<{ id: string; proximoVencimento: Date }> = [];
  for (const item of items) {
    const response = await fetch(webhookUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(process.env.WHATSAPP_WEBHOOK_TOKEN ? { Authorization: `Bearer ${process.env.WHATSAPP_WEBHOOK_TOKEN}` } : {}),
      },
      body: JSON.stringify({
        to: item.whatsappDestino,
        type: "boleto_vencendo",
        message: `Boleto perto do vencimento: ${item.nome} (${item.fornecedor.nome}) vence em ${format(item.proximoVencimento, "dd/MM/yyyy")} no valor de ${formatCurrency(decimalToNumber(item.valor))}.`,
        compraId: item.id,
        vencimento: item.proximoVencimento.toISOString(),
      }),
    });

    if (response.ok) {
      sent.push({ id: item.id, proximoVencimento: item.proximoVencimento });
    }
  }

  if (sent.length) {
    await marcarBoletosNotificados(sent);
  }
}
