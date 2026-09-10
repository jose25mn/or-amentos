import { StatusPedido } from "@prisma/client";

import { withApi } from "@/lib/api";
import { requireRole } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";

// Contador usado no menu lateral: pedidos novos aguardando alguem pegar.
export async function GET() {
  return withApi(async () => {
    await requireRole();
    const novos = await prisma.pedido.count({ where: { status: StatusPedido.SOLICITADO } });
    return { novos };
  });
}
