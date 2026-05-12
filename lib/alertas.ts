import { FormaPagamento, Role, StatusCompra } from "@prisma/client";
import { addDays, format } from "date-fns";

import { resend } from "./email/resend";
import { BoletoVencendoEmail } from "./email/templates/boletoVencendo";
import { EntregaAtrasadaEmail } from "./email/templates/entregaAtrasada";
import { GarantiaExpirandoEmail } from "./email/templates/garantiaExpirando";
import { prisma } from "./prisma";
import { decimalToNumber, formatCurrency } from "./utils";

export type AlertasResumo = {
  boletosAlertados: number;
  entregasAtrasadas: number;
  garantiasExpirando: number;
};

export async function executarAlertas(): Promise<AlertasResumo> {
  const today = new Date();
  const threeDays = addDays(today, 3);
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
        status: { not: StatusCompra.CANCELADO },
        OR: [
          {
            formaPagamento: FormaPagamento.BOLETO,
            vencimentoBoleto: { gte: today, lte: threeDays },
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
      include: { cliente: true },
    }),
  ]);

  const boletos = compras.filter((item) => item.formaPagamento === FormaPagamento.BOLETO && item.vencimentoBoleto && item.vencimentoBoleto <= threeDays);
  const entregas = compras.filter((item) => item.prazoEntrega && item.prazoEntrega < today && item.status === StatusCompra.PENDENTE);
  const garantias = orcamentos.filter((item) => {
    if (!item.dataAprovacao || !item.prazoGarantiaDias) return false;
    const expiration = addDays(item.dataAprovacao, item.prazoGarantiaDias);
    return expiration >= today && expiration <= thirtyDays;
  });

  const recipients = usuarios.map((user) => user.email);
  const from = process.env.EMAIL_FROM || process.env.EMAIL_ADMIN || "sistema@localhost";

  if (recipients.length && resend) {
    if (boletos.length) {
      await resend.emails.send({
        from,
        to: recipients,
        subject: "Boletos vencendo",
        react: BoletoVencendoEmail({
          items: boletos.map((item) => ({
            fornecedor: item.fornecedor.nome,
            vencimento: format(item.vencimentoBoleto!, "dd/MM/yyyy"),
            valor: formatCurrency(decimalToNumber(item.valor)),
          })),
        }),
      });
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
            cliente: item.cliente.nome,
            expiracao: format(addDays(item.dataAprovacao!, item.prazoGarantiaDias!), "dd/MM/yyyy"),
            valor: formatCurrency(decimalToNumber(item.valor)),
          })),
        }),
      });
    }
  }

  return {
    boletosAlertados: boletos.length,
    entregasAtrasadas: entregas.length,
    garantiasExpirando: garantias.length,
  };
}
