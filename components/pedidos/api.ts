import { toast } from "sonner";

// Chamada as rotas internas de pedidos mostrando a mensagem de erro do servidor.
export async function chamarApiPedido(url: string, method: string, body?: unknown) {
  const response = await fetch(url, {
    method,
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    toast.error(data?.error ?? "Nao foi possivel concluir a operacao.");
    return null;
  }
  return (await response.json().catch(() => ({}))) as Record<string, unknown>;
}
