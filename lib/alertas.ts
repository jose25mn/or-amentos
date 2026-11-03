import { FormaPagamento, Role, StatusCompra } from "@prisma/client";
import { addDays, format, startOfDay } from "date-fns";

import { resend } from "./email/resend";
import { BoletoVencendoEmail } from "./email/templates/boletoVencendo";
import { EntregaAtrasadaEmail } from "./email/templates/entregaAtrasada";
import { GarantiaExpirandoEmail } from "./email/templates/garantiaExpirando";
import { prisma } from "./prisma";
import { decimalToNumber, formatCurrency } from "./utils";

export type AlertasResumo = {
  empresas: number;
  boletosAlertados: number;
  entregasAtrasadas: number;
  garantiasExpirando: number;
};

const remetente = () => process.env.EMAIL_FROM || "sistema@localhost";

/** Roda os alertas diários para cada empresa, mandando e-mail só para a equipe dela. */
export async function executarAlertas(): Promise<AlertasResumo> {
  const hoje = startOfDay(new Date());
  const tresDias = addDays(hoje, 3);
  const trintaDias = addDays(hoje, 30);
  const resumo: AlertasResumo = { empresas: 0, boletosAlertados: 0, entregasAtrasadas: 0, garantiasExpirando: 0 };

  const empresas = await prisma.empresa.findMany({ select: { id: true, nome: true } });

  for (const empresa of empresas) {
    const [usuarios, compras, orcamentos] = await Promise.all([
      prisma.usuario.findMany({
        where: { empresaId: empresa.id, ativo: true, role: { in: [Role.ADMIN, Role.COMPRADOR] } },
        select: { email: true },
      }),
      prisma.compra.findMany({
        where: {
          empresaId: empresa.id,
          status: { not: StatusCompra.CANCELADO },
          OR: [
            { formaPagamento: FormaPagamento.BOLETO, pagoEm: null, vencimentoBoleto: { lte: tresDias } },
            { prazoEntrega: { lt: hoje }, status: StatusCompra.PENDENTE },
          ],
        },
        include: { fornecedor: true },
      }),
      prisma.orcamento.findMany({
        where: { empresaId: empresa.id, temGarantia: true, dataAprovacao: { not: null }, prazoGarantiaDias: { not: null } },
        include: { cliente: true },
      }),
    ]);

    const boletos = compras.filter(
      (item) => item.formaPagamento === FormaPagamento.BOLETO && !item.pagoEm && item.vencimentoBoleto && item.vencimentoBoleto <= tresDias,
    );
    const entregas = compras.filter((item) => item.prazoEntrega && item.prazoEntrega < hoje && item.status === StatusCompra.PENDENTE);
    const garantias = orcamentos.filter((item) => {
      const expiracao = addDays(item.dataAprovacao!, item.prazoGarantiaDias!);
      return expiracao >= hoje && expiracao <= trintaDias;
    });

    resumo.empresas += 1;
    resumo.boletosAlertados += boletos.length;
    resumo.entregasAtrasadas += entregas.length;
    resumo.garantiasExpirando += garantias.length;

    const para = usuarios.map((user) => user.email);
    if (!para.length || !resend) continue;

    if (boletos.length) {
      await resend.emails.send({
        from: remetente(),
        to: para,
        subject: `${empresa.nome}: boletos vencendo`,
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
        from: remetente(),
        to: para,
        subject: `${empresa.nome}: entregas atrasadas`,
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
        from: remetente(),
        to: para,
        subject: `${empresa.nome}: garantias expirando`,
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

  return resumo;
}

/** Avisa a equipe quando o cliente responde um orçamento pelo link. */
export async function avisarRespostaCliente(params: {
  empresaId: string;
  numero: string;
  titulo: string;
  cliente: string;
  aprovado: boolean;
  nome: string;
  comentario?: string | null;
  link: string;
}) {
  if (!resend) return;
  const usuarios = await prisma.usuario.findMany({
    where: { empresaId: params.empresaId, ativo: true, role: { in: [Role.ADMIN, Role.VENDEDOR] } },
    select: { email: true },
  });
  if (!usuarios.length) return;

  const verbo = params.aprovado ? "aprovou" : "recusou";
  await resend.emails.send({
    from: remetente(),
    to: usuarios.map((user) => user.email),
    subject: `${params.cliente} ${verbo} o orçamento nº ${params.numero}`,
    html: `<div style="font-family:Arial,sans-serif;color:#1a2233">
      <p><strong>${escapar(params.nome)}</strong> (${escapar(params.cliente)}) ${verbo} o orçamento nº ${params.numero} — ${escapar(params.titulo)}.</p>
      ${params.comentario ? `<p>Comentário: “${escapar(params.comentario)}”</p>` : ""}
      <p><a href="${params.link}">Abrir orçamento</a></p>
    </div>`,
  });
}

function escapar(texto: string) {
  return texto.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}
