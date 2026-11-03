import { differenceInCalendarDays } from "date-fns";

import { DashboardShell } from "@/components/layout/Shell";
import { prisma } from "@/lib/prisma";
import { contextoDaPagina } from "@/lib/tenant";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const ctx = await contextoDaPagina();
  const usuario = await prisma.usuario.findUniqueOrThrow({
    where: { id: ctx.userId },
    select: { nome: true, email: true, role: true, empresa: { select: { nome: true, plano: true, testeAte: true } } },
  });

  return (
    <DashboardShell
      user={{
        nome: usuario.nome,
        email: usuario.email,
        role: usuario.role,
        empresaNome: usuario.empresa.nome,
        plano: usuario.empresa.plano,
        diasTeste: Math.max(0, differenceInCalendarDays(usuario.empresa.testeAte, new Date())),
      }}
    >
      {children}
    </DashboardShell>
  );
}
