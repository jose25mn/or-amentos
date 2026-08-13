import { StatusPedido } from "@prisma/client";
import { z } from "zod";

export const pedidoSchema = z.object({
  nome: z.string().trim().min(2, "Informe o nome").max(120, "Use no maximo 120 caracteres"),
  produto: z.string().trim().min(2, "Informe o produto").max(160, "Use no maximo 160 caracteres"),
  dataPedido: z.string().min(1, "Informe a data do pedido"),
  motivo: z.string().trim().min(5, "Informe o motivo").max(1500, "Use no maximo 1500 caracteres"),
  status: z.nativeEnum(StatusPedido).default(StatusPedido.SOLICITADO),
  observacoes: z.string().optional().or(z.literal("")),
});

export const pedidoPublicSchema = pedidoSchema.pick({
  nome: true,
  produto: true,
  dataPedido: true,
  motivo: true,
});

export type PedidoInput = z.infer<typeof pedidoSchema>;
export type PedidoPublicInput = z.infer<typeof pedidoPublicSchema>;
