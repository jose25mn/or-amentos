"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertTriangle, BellRing, Clock } from "lucide-react";

import { Button } from "@/components/ui/button";
import { formatCurrency, formatDate } from "@/lib/utils";

type BoletoUrgente = {
  id: string;
  nome: string;
  fornecedorNome: string;
  vencimento: string;
  valor: number;
  recorrente: boolean;
};

const SNOOZE_KEY = "orcamentp:boletos-urgentes:snooze-until";
const TWO_HOURS = 2 * 60 * 60 * 1000;

export function BoletoUrgenteOverlay() {
  const [boletos, setBoletos] = useState<BoletoUrgente[]>([]);
  const [open, setOpen] = useState(false);

  const snoozed = useCallback(() => {
    const value = window.localStorage.getItem(SNOOZE_KEY);
    return value ? Number(value) > Date.now() : false;
  }, []);

  const load = useCallback(async () => {
    const response = await fetch("/api/boletos-urgentes", { cache: "no-store" });
    if (!response.ok) return;

    const data = (await response.json()) as { boletos?: BoletoUrgente[] };
    const items = data.boletos ?? [];
    setBoletos(items);
    setOpen(items.length > 0 && !snoozed());
  }, [snoozed]);

  useEffect(() => {
    const immediate = window.setTimeout(() => void load(), 0);
    const interval = window.setInterval(() => void load(), 5 * 60 * 1000);
    return () => {
      window.clearTimeout(immediate);
      window.clearInterval(interval);
    };
  }, [load]);

  const total = useMemo(() => boletos.reduce((acc, boleto) => acc + boleto.valor, 0), [boletos]);

  if (!open || boletos.length === 0) return null;

  function remindLater() {
    window.localStorage.setItem(SNOOZE_KEY, String(Date.now() + TWO_HOURS));
    setOpen(false);
  }

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/78 p-4 backdrop-blur-sm">
      <div className="christmas-alert w-full max-w-2xl overflow-hidden rounded-[28px] border-4 border-red-500 bg-white text-slate-950 shadow-[0_0_70px_rgba(220,38,38,0.75)] dark:bg-slate-950 dark:text-white">
        <div className="flex items-center gap-3 bg-red-600 px-5 py-4 text-white">
          <div className="rounded-2xl bg-white/20 p-2">
            <BellRing className="h-6 w-6" />
          </div>
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.22em]">Boletos vencendo</p>
            <h2 className="text-2xl font-bold">Atenção: pagamento em até 2 dias</h2>
          </div>
        </div>

        <div className="space-y-4 p-5">
          <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-amber-950 dark:border-amber-400/25 dark:bg-amber-500/12 dark:text-amber-100">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
              <p className="text-sm">
                Este aviso volta a aparecer a cada 2 horas enquanto houver boleto pendente vencendo em 2 dias ou menos.
              </p>
            </div>
          </div>

          <div className="max-h-[42vh] space-y-2 overflow-auto pr-1">
            {boletos.map((boleto) => (
              <Link
                key={boleto.id}
                href={`/compras/${boleto.id}`}
                className="block rounded-2xl border border-slate-200 bg-slate-50 p-4 transition hover:border-red-400 hover:bg-red-50 dark:border-white/10 dark:bg-white/5 dark:hover:bg-red-500/10"
              >
                <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                  <div>
                    <p className="font-semibold">{boleto.nome}</p>
                    <p className="text-sm text-[var(--muted-foreground)]">{boleto.fornecedorNome}</p>
                  </div>
                  <div className="text-left md:text-right">
                    <p className="font-semibold text-red-600 dark:text-red-300">{formatCurrency(boleto.valor)}</p>
                    <p className="inline-flex items-center gap-1.5 text-sm text-[var(--muted-foreground)]">
                      <Clock className="h-3.5 w-3.5" />
                      {formatDate(boleto.vencimento)}
                    </p>
                  </div>
                </div>
                {boleto.recorrente ? <p className="mt-2 text-xs text-[var(--muted-foreground)]">Compra recorrente</p> : null}
              </Link>
            ))}
          </div>

          <div className="flex flex-col gap-2 border-t border-slate-200 pt-4 md:flex-row md:items-center md:justify-between dark:border-white/10">
            <p className="font-semibold">Total em risco: {formatCurrency(total)}</p>
            <div className="flex gap-2">
              <Button variant="outline" onClick={remindLater}>
                Lembrar em 2 horas
              </Button>
              <Link href="/compras">
                <Button onClick={remindLater}>Ver compras</Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
