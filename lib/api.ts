import "server-only";

import { NextResponse } from "next/server";
import { ZodError } from "zod";

import { AcessoNegado } from "@/lib/tenant";

export class NaoEncontrado extends Error {}

/** Envolve um handler de API e traduz erros conhecidos em respostas HTTP. */
export async function responder<T>(fn: () => Promise<T>) {
  try {
    const data = await fn();
    return NextResponse.json(data ?? { success: true });
  } catch (error) {
    if (error instanceof AcessoNegado) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    if (error instanceof NaoEncontrado) {
      return NextResponse.json({ error: error.message || "Não encontrado." }, { status: 404 });
    }
    if (error instanceof ZodError) {
      return NextResponse.json({ error: error.issues[0]?.message ?? "Dados inválidos." }, { status: 400 });
    }
    if (error instanceof Error && error.name === "RegraNegocio") {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    console.error(error);
    return NextResponse.json({ error: "Erro inesperado. Tente de novo." }, { status: 500 });
  }
}

export function regra(message: string) {
  const error = new Error(message);
  error.name = "RegraNegocio";
  return error;
}
