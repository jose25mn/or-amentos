import { StatusOrcamento } from "@prisma/client";
import { z } from "zod";

import { NaoEncontrado, responder } from "@/lib/api";
import { getOrcamentos } from "@/lib/data";
import {
  atualizarOrcamento,
  duplicarOrcamento,
  excluirOrcamento,
  marcarEnviado,
  mudarStatusOrcamento,
} from "@/lib/services/orcamentos";
import { exigirContexto } from "@/lib/tenant";

type Params = { params: Promise<{ id: string }> };

const acaoSchema = z.discriminatedUnion("acao", [
  z.object({ acao: z.literal("status"), status: z.nativeEnum(StatusOrcamento) }),
  z.object({ acao: z.literal("enviado") }),
  z.object({ acao: z.literal("duplicar") }),
]);

export async function GET(_request: Request, { params }: Params) {
  return responder(async () => {
    const ctx = await exigirContexto("orcamentos");
    const { id } = await params;
    const [orcamento] = await getOrcamentos(ctx.empresaId, { id });
    if (!orcamento) throw new NaoEncontrado("Orçamento não encontrado.");
    return orcamento;
  });
}

export async function PUT(request: Request, { params }: Params) {
  return responder(async () => {
    const ctx = await exigirContexto("orcamentos", "escrever");
    const { id } = await params;
    return atualizarOrcamento(ctx, id, await request.json());
  });
}

export async function PATCH(request: Request, { params }: Params) {
  return responder(async () => {
    const ctx = await exigirContexto("orcamentos", "escrever");
    const { id } = await params;
    const body = acaoSchema.parse(await request.json());
    if (body.acao === "status") return mudarStatusOrcamento(ctx, id, body.status);
    if (body.acao === "enviado") return marcarEnviado(ctx, id);
    return duplicarOrcamento(ctx, id);
  });
}

export async function DELETE(_request: Request, { params }: Params) {
  return responder(async () => {
    const ctx = await exigirContexto("orcamentos", "escrever");
    const { id } = await params;
    await excluirOrcamento(ctx, id);
  });
}
