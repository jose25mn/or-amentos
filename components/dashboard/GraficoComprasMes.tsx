"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";

export function GraficoComprasMes({ data }: { data: { mes: string; total: number }[] }) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--muted-foreground)]">Fluxo</p>
            <CardTitle className="mt-2">Compras por mes</CardTitle>
          </div>
          <p className="text-sm text-[var(--muted-foreground)]">Ultimos 6 ciclos</p>
        </div>
      </CardHeader>
      <CardContent className="h-56 md:h-80">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} barCategoryGap={18}>
            <defs>
              <linearGradient id="comprasGradient" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="#f59e0b" />
                <stop offset="100%" stopColor="#0f766e" />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="rgba(111,98,85,0.14)" vertical={false} strokeDasharray="4 6" />
            <XAxis dataKey="mes" axisLine={false} tickLine={false} />
            <YAxis axisLine={false} tickLine={false} tickFormatter={(value) => `R$ ${Math.round(value / 1000)}k`} />
            <Tooltip
              cursor={{ fill: "rgba(180,83,9,0.06)" }}
              formatter={(value) => formatCurrency(Number(value ?? 0))}
              contentStyle={{
                borderRadius: 18,
                border: "1px solid rgba(114,92,66,0.16)",
                background: "rgba(255,250,242,0.96)",
                boxShadow: "0 18px 40px -22px rgba(23,20,17,0.35)",
              }}
            />
            <Bar dataKey="total" fill="url(#comprasGradient)" radius={[14, 14, 4, 4]} />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
