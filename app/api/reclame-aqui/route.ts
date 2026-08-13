import { NextResponse } from "next/server";

import { auth } from "@/lib/auth";
import { cnpjValido } from "@/lib/reclameaqui";
import { consultarReclameAqui } from "@/lib/reclameaqui-consulta";

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const cnpj = new URL(request.url).searchParams.get("cnpj") ?? "";
  if (!cnpjValido(cnpj)) {
    return NextResponse.json({ error: "Informe um CNPJ com 14 dígitos." }, { status: 400 });
  }

  return NextResponse.json(await consultarReclameAqui(cnpj));
}
