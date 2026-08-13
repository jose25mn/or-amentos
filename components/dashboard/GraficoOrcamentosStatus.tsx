"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { orcamentoStatusLabels } from "@/lib/data";

const COLORS = ["#d97706", "#0f766e", "#dc2626", "#2563eb", "#8b5cf6", "#475569", "#7c2d12"];

export function GraficoOrcamentosStatus({
  data,
}: {
  data: { status: keyof typeof orcamentoStatusLabels; quantidade: number }[];
}) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--muted-foreground)]">Distribuicao</p>
            <CardTitle className="mt-2">Orcamentos por status</CardTitle>
          </div>
          <p className="text-sm text-[var(--muted-foreground)]">Carteira operacional</p>
        </div>
      </CardHeader>
      <CardContent className="grid h-auto gap-4 md:gap-6 md:grid-cols-[1.2fr_0.8fr]">
        <div className="h-52 md:h-72">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={data} dataKey="quantidade" nameKey="status" innerRadius={68} outerRadius={116} paddingAngle={3}>
                {data.map((entry, index) => (
                  <Cell key={entry.status} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                formatter={(value, _name, payload) => [`${Number(value ?? 0)}`, orcamentoStatusLabels[payload.payload.status as keyof typeof orcamentoStatusLabels]]}
                contentStyle={{
                  borderRadius: 18,
                  border: "1px solid rgba(114,92,66,0.16)",
                  background: "rgba(255,250,242,0.96)",
                  boxShadow: "0 18px 40px -22px rgba(23,20,17,0.35)",
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="space-y-2 self-center">
          {data.map((item, index) => (
            <div key={item.status} className="flex items-center justify-between rounded-2xl border border-white/35 bg-white/35 px-3.5 py-3 dark:border-white/7 dark:bg-white/4">
              <div className="flex items-center gap-3">
                <span className="h-3 w-3 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                <span className="text-sm font-medium">{orcamentoStatusLabels[item.status]}</span>
              </div>
              <span className="text-sm text-[var(--muted-foreground)]">{item.quantidade}</span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
