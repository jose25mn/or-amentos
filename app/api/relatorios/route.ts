import { NextResponse } from "next/server";

import { auth } from "@/lib/auth";
import { getCompras, getOrcamentos } from "@/lib/data";

export async function GET() {
  await auth();
  const [compras, orcamentos] = await Promise.all([getCompras(), getOrcamentos()]);
  return NextResponse.json({ compras, orcamentos });
}
