import { NextResponse } from "next/server";

import { executarAlertas } from "@/lib/alertas";
import { auth } from "@/lib/auth";

export async function GET(request: Request) {
  const authorization = request.headers.get("authorization");
  const expected = `Bearer ${process.env.CRON_SECRET}`;
  const session = await auth();

  if (authorization !== expected && !session?.user) {
    return NextResponse.json({ error: "Nao autorizado" }, { status: 401 });
  }

  return NextResponse.json(await executarAlertas());
}
