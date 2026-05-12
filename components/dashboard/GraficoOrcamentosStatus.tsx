"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { orcamentoStatusLabels } from "@/lib/data";

const COLORS = ["#2563EB", "#16A34A", "#DC2626", "#F59E0B", "#7C3AED", "#334155", "#7F1D1D"];

export function GraficoOrcamentosStatus({
  data,
}: {
  data: { status: keyof typeof orcamentoStatusLabels; quantidade: number }[];
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Orçamentos por status</CardTitle>
      </CardHeader>
      <CardContent className="h-80">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="quantidade" nameKey="status" outerRadius={110}>
              {data.map((entry, index) => (
                <Cell key={entry.status} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip formatter={(value, _name, payload) => [`${Number(value ?? 0)}`, orcamentoStatusLabels[payload.payload.status as keyof typeof orcamentoStatusLabels]]} />
          </PieChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
