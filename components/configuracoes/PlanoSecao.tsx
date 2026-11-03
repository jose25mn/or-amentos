import type { Plano } from "@prisma/client";
import { Check } from "lucide-react";

import { buttonClasses } from "@/components/ui/button";
import { CONTATO_VENDAS, PLANOS } from "@/lib/brand";
import { planoLabels } from "@/lib/labels";
import { cn, formatDate } from "@/lib/utils";

export const recursosPlano: Record<"ESSENCIAL" | "EQUIPE", string[]> = {
  ESSENCIAL: ["Orçamentos e compras ilimitados", "Link de aprovação e PDF com sua logo", "Alertas de boleto por e-mail", "Até 3 pessoas"],
  EQUIPE: ["Tudo do Essencial", "Pessoas ilimitadas", "Papéis por função (compras, vendas, leitura)", "Suporte por WhatsApp"],
};

export function PlanoSecao({ plano, testeAte, empresaNome }: { plano: Plano; testeAte: Date; empresaNome: string }) {
  return (
    <div className="space-y-6">
      <section className="rounded-[10px] border bg-[var(--card)] p-5">
        <h2 className="text-base font-semibold">Plano atual: {planoLabels[plano]}</h2>
        <p className="text-sm text-[var(--muted-foreground)]">
          {plano === "TESTE" ? `Teste grátis até ${formatDate(testeAte)}.` : "Assinatura ativa."}
        </p>
      </section>
      <div className="grid gap-4 md:grid-cols-2">
        {(["ESSENCIAL", "EQUIPE"] as const).map((chave) => {
          const atual = plano === chave;
          const mensagem = encodeURIComponent(`Olá! Quero assinar o plano ${PLANOS[chave].nome} para a empresa ${empresaNome}.`);
          return (
            <section key={chave} className={cn("flex flex-col rounded-[10px] border bg-[var(--card)] p-5", chave === "EQUIPE" && "border-[var(--foreground)]")}>
              <h3 className="text-lg font-bold">{PLANOS[chave].nome}</h3>
              <p className="mt-1">
                <span className="font-display text-3xl font-extrabold tabular">R$ {PLANOS[chave].preco}</span>
                <span className="text-sm text-[var(--muted-foreground)]"> por mês</span>
              </p>
              <ul className="mt-4 flex-1 space-y-2 text-sm">
                {recursosPlano[chave].map((recurso) => (
                  <li key={recurso} className="flex gap-2">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--success)]" /> {recurso}
                  </li>
                ))}
              </ul>
              {atual ? (
                <p className="mt-5 text-sm font-semibold text-[var(--success)]">Seu plano atual</p>
              ) : (
                <a
                  href={`https://wa.me/${CONTATO_VENDAS.whatsapp}?text=${mensagem}`}
                  target="_blank"
                  rel="noreferrer"
                  className={buttonClasses({ variant: chave === "EQUIPE" ? "default" : "outline", className: "mt-5" })}
                >
                  Assinar {PLANOS[chave].nome}
                </a>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
