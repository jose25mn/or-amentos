"use client";

import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { formatCurrency } from "@/lib/utils";

const compacto = (value: number) =>
  value >= 1000 ? `${(value / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mil` : String(Math.round(value));

export function GraficoMeses({ data, mostrarCompras, mostrarAprovados }: { data: { mes: string; compras: number; aprovados: number }[]; mostrarCompras: boolean; mostrarAprovados: boolean }) {
  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} barGap={4} margin={{ top: 8, right: 4, left: -8, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis dataKey="mes" tickLine={false} axisLine={false} tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} />
          <YAxis tickLine={false} axisLine={false} width={56} tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} tickFormatter={compacto} />
          <Tooltip
            cursor={{ fill: "var(--muted)" }}
            formatter={(value) => formatCurrency(Number(value ?? 0))}
            contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 13 }}
          />
          <Legend iconType="square" wrapperStyle={{ fontSize: 13, paddingTop: 8 }} formatter={(value) => <span style={{ color: "var(--foreground)" }}>{value}</span>} />
          {mostrarAprovados ? <Bar dataKey="aprovados" name="Orçamentos aprovados" fill="var(--primary)" radius={[3, 3, 0, 0]} maxBarSize={28} isAnimationActive={false} /> : null}
          {mostrarCompras ? <Bar dataKey="compras" name="Compras" fill="var(--via)" stroke="#C9A62A" radius={[3, 3, 0, 0]} maxBarSize={28} isAnimationActive={false} /> : null}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
