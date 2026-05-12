import { AlertCircle, CheckCircle, Clock, DollarSign } from "lucide-react";

import { AlertasPanel } from "@/components/dashboard/AlertasPanel";
import { GraficoComprasMes } from "@/components/dashboard/GraficoComprasMes";
import { GraficoOrcamentosStatus } from "@/components/dashboard/GraficoOrcamentosStatus";
import { KPICard } from "@/components/dashboard/KPICard";
import { getDashboardData } from "@/lib/data";
import { formatCurrency } from "@/lib/utils";

export default async function DashboardPage() {
  const { kpis, alertas, comprasMensais, orcamentosPorStatus } = await getDashboardData();

  return (
    <div className="space-y-6">
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <KPICard
          title="Total gasto no mês"
          value={formatCurrency(kpis.totalGastoMes)}
          helper="Compras registradas no mês atual"
          icon={DollarSign}
          color="blue"
        />
        <KPICard
          title="Orçamentos aprovados"
          value={formatCurrency(kpis.totalOrcamentosAprovadosMes)}
          helper="Volume aprovado no mês atual"
          icon={CheckCircle}
          color="green"
        />
        <KPICard
          title="Entregas pendentes"
          value={String(kpis.comprasEntregaPendente)}
          helper="Compras com prazo já vencido"
          icon={Clock}
          color="amber"
        />
        <KPICard
          title="Boletos próximos"
          value={String(kpis.boletosSeteDias)}
          helper="Vencendo nos próximos 7 dias"
          icon={AlertCircle}
          color="violet"
        />
      </section>
      <AlertasPanel boletos={alertas.boletos} entregas={alertas.entregas} garantias={alertas.garantias} />
      <section className="grid gap-6 xl:grid-cols-2">
        <GraficoComprasMes data={comprasMensais} />
        <GraficoOrcamentosStatus data={orcamentosPorStatus} />
      </section>
    </div>
  );
}
