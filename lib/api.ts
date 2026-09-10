import { NextResponse } from "next/server";
import { ZodError } from "zod";

import { AuthorizationError } from "@/lib/auth-guard";

// Erro de regra de negocio com mensagem que pode ser mostrada ao usuario.
export class RegraNegocioError extends Error {
  constructor(
    message: string,
    public status: 400 | 404 | 409 | 410 | 429 = 409,
  ) {
    super(message);
    this.name = "RegraNegocioError";
  }
}

export function apiError(error: unknown) {
  if (error instanceof AuthorizationError || error instanceof RegraNegocioError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        error: error.issues[0]?.message ?? "Dados invalidos",
        issues: error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })),
      },
      { status: 400 },
    );
  }
  console.error(error);
  return NextResponse.json({ error: "Erro interno" }, { status: 500 });
}

export async function withApi<T>(handler: () => Promise<T>, status = 200) {
  try {
    const result = await handler();
    return NextResponse.json(result ?? { success: true }, { status });
  } catch (error) {
    return apiError(error);
  }
}

export async function readJson(request: Request) {
  try {
    return await request.json();
  } catch {
    throw new RegraNegocioError("Corpo da requisicao invalido", 400);
  }
}
