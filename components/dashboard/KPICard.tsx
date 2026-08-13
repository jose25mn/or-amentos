import type { LucideIcon } from "lucide-react";
import { ArrowUpRight } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const colorMap = {
  blue: {
    line: "from-sky-500 via-cyan-500 to-teal-500",
    glow: "shadow-sky-500/15",
    iconBg: "bg-sky-100 text-sky-800 dark:bg-sky-950/55 dark:text-sky-200",
  },
  green: {
    line: "from-teal-500 via-emerald-500 to-cyan-400",
    glow: "shadow-emerald-500/15",
    iconBg: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/55 dark:text-emerald-200",
  },
  amber: {
    line: "from-amber-500 via-orange-400 to-amber-300",
    glow: "shadow-amber-500/15",
    iconBg: "bg-amber-100 text-amber-800 dark:bg-amber-950/55 dark:text-amber-200",
  },
  violet: {
    line: "from-cyan-500 via-sky-500 to-blue-500",
    glow: "shadow-fuchsia-500/15",
    iconBg: "bg-cyan-100 text-cyan-800 dark:bg-cyan-950/55 dark:text-cyan-200",
  },
} as const;

type Color = keyof typeof colorMap;

export function KPICard({
  title,
  value,
  helper,
  icon: Icon,
  color = "blue",
}: {
  title: string;
  value: string;
  helper: string;
  icon?: LucideIcon;
  color?: Color;
}) {
  const scheme = colorMap[color];

  return (
    <Card className={cn("relative overflow-hidden border-white/30", scheme.glow)}>
      <div className={cn("absolute inset-x-0 top-0 h-1 bg-gradient-to-r", scheme.line)} />
      <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-white/30 blur-2xl dark:bg-white/5" />
      <CardContent className="relative p-4 md:p-6">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 space-y-2 md:space-y-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[var(--muted-foreground)] md:text-[11px]">{title}</p>
            <p className="truncate text-2xl font-semibold tracking-tight md:text-3xl">{value}</p>
            <div className="hidden items-center gap-1 text-xs text-[var(--muted-foreground)] sm:inline-flex">
              <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{helper}</span>
            </div>
          </div>
          {Icon ? (
            <div className={cn("shrink-0 rounded-2xl p-2.5 shadow-inner md:p-3", scheme.iconBg)}>
              <Icon className="h-4 w-4 md:h-5 md:w-5" />
            </div>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}
