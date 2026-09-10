import { EyeOff } from "lucide-react";

import { PedidoStatusBadge } from "@/components/pedidos/PedidoStatusBadge";
import { formatDateTime } from "@/lib/utils";
import type { PedidoEventoView } from "@/types";

type Evento = Pick<PedidoEventoView, "id" | "statusPara" | "descricao" | "comentario" | "criadoEm"> &
  Partial<Pick<PedidoEventoView, "publico" | "autorNome">>;

export function PedidoTimeline({ eventos, mostrarVisibilidade = false }: { eventos: Evento[]; mostrarVisibilidade?: boolean }) {
  if (!eventos.length) {
    return <p className="text-sm text-[var(--muted-foreground)]">Nenhum registro ainda.</p>;
  }

  return (
    <ol className="relative space-y-4 border-l border-[var(--border)] pl-5">
      {[...eventos].reverse().map((evento) => (
        <li key={evento.id} className="relative">
          <span className="absolute -left-[1.62rem] top-1.5 h-2.5 w-2.5 rounded-full bg-teal-600 ring-4 ring-[var(--card)] dark:bg-teal-400" />
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-medium">{evento.descricao}</p>
            {evento.statusPara ? <PedidoStatusBadge status={evento.statusPara} /> : null}
            {mostrarVisibilidade && evento.publico === false ? (
              <span className="inline-flex items-center gap-1 text-xs text-[var(--muted-foreground)]" title="Não aparece para o solicitante">
                <EyeOff className="h-3 w-3" />
                interno
              </span>
            ) : null}
          </div>
          <p className="text-xs text-[var(--muted-foreground)]">
            {formatDateTime(evento.criadoEm)}
            {evento.autorNome ? ` · ${evento.autorNome}` : ""}
          </p>
          {evento.comentario ? (
            <p className="mt-1.5 whitespace-pre-line rounded-2xl bg-slate-100/80 px-3 py-2 text-sm dark:bg-white/5">{evento.comentario}</p>
          ) : null}
        </li>
      ))}
    </ol>
  );
}
