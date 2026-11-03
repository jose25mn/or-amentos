import { formatDate } from "@/lib/utils";

type Evento = { quando: string | null; texto: string; feito: boolean };

export function OrcamentoLinhaDoTempo({ eventos }: { eventos: Evento[] }) {
  return (
    <ol className="space-y-0">
      {eventos.map((evento, index) => (
        <li key={evento.texto} className="relative flex gap-3 pb-4 last:pb-0">
          {index < eventos.length - 1 ? (
            <span aria-hidden className="absolute left-[5px] top-4 h-[calc(100%-8px)] w-px bg-[var(--border-strong)]" />
          ) : null}
          <span
            aria-hidden
            className={`mt-1.5 h-[11px] w-[11px] shrink-0 rounded-full border-2 ${
              evento.feito ? "border-[var(--primary)] bg-[var(--primary)]" : "border-[var(--border-strong)] bg-[var(--card)]"
            }`}
          />
          <div className="text-sm">
            <p className={evento.feito ? "font-medium" : "text-[var(--muted-foreground)]"}>{evento.texto}</p>
            {evento.quando ? <p className="text-xs text-[var(--muted-foreground)] tabular">{formatDate(evento.quando)}</p> : null}
          </div>
        </li>
      ))}
    </ol>
  );
}
