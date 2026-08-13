import Link from "next/link";
import { Activity, Gauge, Plus, Wrench } from "lucide-react";

import { ManutencaoTable } from "@/components/manutencoes/ManutencaoTable";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getManutencoes } from "@/lib/data";

export default async function ManutencoesPage() {
  const manutencoes = await getManutencoes();
  const abertas = manutencoes.filter((item) => item.status !== "CONCLUIDA" && item.status !== "CANCELADA").length;
  const criticas = manutencoes.filter((item) => item.prioridade === "CRITICA").length;

  return (
    <div className="space-y-5">
      <section className="grid gap-5 xl:grid-cols-[1.25fr_0.75fr]">
        <Card className="overflow-hidden">
          <CardContent className="relative p-7 md:p-8">
            <div className="absolute right-0 top-0 h-40 w-40 rounded-full bg-amber-500/10 blur-3xl" />
            <div className="relative">
              <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[var(--muted-foreground)]">Area dedicada</p>
              <h1 className="mt-3 text-3xl font-semibold tracking-tight md:text-4xl">Monitoramento exclusivo de manutencoes.</h1>
              <p className="mt-4 max-w-2xl text-sm leading-6 text-[var(--muted-foreground)] md:text-base">
                Esta tela fica separada das compras e dos orcamentos para funcionar como quadro tecnico: equipamento, prioridade, prazo e responsavel em um fluxo proprio.
              </p>
              <div className="mt-6">
                <Link href="/manutencoes/nova">
                  <Button className="rounded-2xl">
                    <Plus className="mr-2 h-4 w-4" />
                    Nova manutencao
                  </Button>
                </Link>
              </div>
            </div>
          </CardContent>
        </Card>
        <div className="grid gap-4">
          <MiniCard icon={Wrench} label="Ordens ativas" value={abertas} />
          <MiniCard icon={Gauge} label="Prioridade critica" value={criticas} />
          <MiniCard icon={Activity} label="Total no painel" value={manutencoes.length} />
        </div>
      </section>

      <ManutencaoTable manutencoes={manutencoes} />
    </div>
  );
}

function MiniCard({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: number;
}) {
  return (
    <Card>
      <CardContent className="flex items-center justify-between p-5">
        <div>
          <p className="text-sm text-[var(--muted-foreground)]">{label}</p>
          <p className="mt-2 text-3xl font-semibold">{value}</p>
        </div>
        <div className="rounded-2xl bg-[var(--muted)]/75 p-3">
          <Icon className="h-5 w-5" />
        </div>
      </CardContent>
    </Card>
  );
}
