import { AlertCircle, CheckCircle, Clock, DollarSign, Wrench } from "lucide-react";
import Link from "next/link";

import { AlertasPanel } from "@/components/dashboard/AlertasPanel";
import { GraficoComprasMes } from "@/components/dashboard/GraficoComprasMes";
import { GraficoOrcamentosStatus } from "@/components/dashboard/GraficoOrcamentosStatus";
import { KPICard } from "@/components/dashboard/KPICard";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getDashboardData, getManutencoes } from "@/lib/data";
import { formatCurrency } from "@/lib/utils";

export default async function DashboardPage() {
  const [{ kpis, alertas, comprasMensais, orcamentosPorStatus }, manutencoes] = await Promise.all([getDashboardData(), getManutencoes()]);
  const abertas = manutencoes.filter((item) => item.status !== "CONCLUIDA" && item.status !== "CANCELADA").length;

  return (
    <div className="space-y-6">
      <section className="grid gap-4 xl:grid-cols-[1.3fr_0.7fr]">
        <Card className="overflow-hidden border-white/35">
          <CardContent className="relative p-5 md:p-8">
            <div className="absolute -right-12 top-0 h-36 w-36 rounded-full bg-sky-500/14 blur-3xl" />
            <div className="absolute bottom-0 right-16 h-24 w-24 rounded-full bg-teal-500/12 blur-3xl" />
            <div className="relative max-w-2xl">
              <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[var(--muted-foreground)]">Central operacional</p>
              <h1 className="mt-2 text-xl font-semibold tracking-tight md:mt-3 md:text-2xl">Visao consolidada de compras, contratos e manutencoes.</h1>
              <p className="mt-3 hidden max-w-xl text-sm leading-6 text-[var(--muted-foreground)] sm:block md:mt-4 md:text-base">
                O painel agora funciona como radar de operacao. Custos, riscos de prazo e a nova area de manutencoes ficam acessiveis sem misturar fluxos.
              </p>
              <div className="mt-4 flex flex-wrap gap-3 md:mt-6">
                <Link href="/manutencoes">
                  <Button className="rounded-2xl bg-[#2d7a71] text-white hover:bg-[#276a62]">
                    <Wrench className="mr-2 h-4 w-4" />
                    Manutencoes
                  </Button>
                </Link>
                <Link href="/compras">
                  <Button variant="outline" className="rounded-2xl border-slate-200/70 bg-white/20 text-slate-700 hover:bg-white/45 dark:text-slate-100">
                    Ver compras
                  </Button>
                </Link>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="overflow-hidden">
          <CardContent className="flex h-full flex-col justify-between p-5 md:p-7">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[var(--muted-foreground)]">Manutencoes</p>
              <p className="mt-2 text-4xl font-semibold tracking-tight md:mt-3 md:text-5xl">{abertas}</p>
              <p className="mt-1 text-sm text-[var(--muted-foreground)]">ordens ativas na fila operacional</p>
            </div>
            <div className="mt-4 space-y-2 md:mt-6 md:space-y-3">
              {manutencoes.slice(0, 3).map((item) => (
                <div key={item.id} className="rounded-2xl border border-white/35 bg-white/35 px-3 py-2.5 dark:border-white/8 dark:bg-white/4 md:px-4 md:py-3">
                  <p className="truncate font-medium">{item.titulo}</p>
                  <p className="mt-0.5 truncate text-sm text-[var(--muted-foreground)]">{item.equipamento}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </section>

      <section className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
        <KPICard title="Total gasto no mes" value={formatCurrency(kpis.totalGastoMes)} helper="Compras registradas no ciclo atual" icon={DollarSign} color="blue" />
        <KPICard title="Orcamentos aprovados" value={formatCurrency(kpis.totalOrcamentosAprovadosMes)} helper="Volume convertido no mes atual" icon={CheckCircle} color="green" />
        <KPICard title="Entregas pendentes" value={String(kpis.comprasEntregaPendente)} helper="Itens com prazo ja vencido" icon={Clock} color="amber" />
        <KPICard title="Boletos proximos" value={String(kpis.boletosSeteDias)} helper="Vencendo nos proximos 7 dias" icon={AlertCircle} color="violet" />
      </section>

      <AlertasPanel boletos={alertas.boletos} entregas={alertas.entregas} garantias={alertas.garantias} />

      <section className="grid gap-6 xl:grid-cols-2">
        <GraficoComprasMes data={comprasMensais} />
        <GraficoOrcamentosStatus data={orcamentosPorStatus} />
      </section>
    </div>
  );
}
