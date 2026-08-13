import { NextResponse } from "next/server";
import { addDays, isAfter } from "date-fns";
import { FormaPagamento, StatusCompra } from "@prisma/client";

import { auth } from "@/lib/auth";
import { getCompras } from "@/lib/data";

export async function GET() {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Nao autorizado" }, { status: 401 });
  }

  const now = new Date();
  const limit = addDays(now, 2);
  const compras = await getCompras();

  const boletos = compras
    .filter((compra) => {
      if (compra.formaPagamento !== FormaPagamento.BOLETO) return false;
      if (compra.status !== StatusCompra.PENDENTE) return false;
      if (!compra.proximoVencimentoBoleto) return false;
      return !isAfter(new Date(compra.proximoVencimentoBoleto), limit);
    })
    .map((compra) => ({
      id: compra.id,
      nome: compra.nome,
      fornecedorNome: compra.fornecedorNome,
      vencimento: compra.proximoVencimentoBoleto,
      valor: compra.valor,
      recorrente: compra.recorrente,
    }));

  return NextResponse.json({ boletos });
}
