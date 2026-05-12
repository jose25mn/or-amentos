import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";

const colorMap = {
  blue: {
    bar: "from-blue-500 to-indigo-500",
    iconBg: "bg-blue-500/10 dark:bg-blue-500/15",
    iconColor: "text-blue-600 dark:text-blue-400",
  },
  green: {
    bar: "from-emerald-500 to-teal-500",
    iconBg: "bg-emerald-500/10 dark:bg-emerald-500/15",
    iconColor: "text-emerald-600 dark:text-emerald-400",
  },
  amber: {
    bar: "from-amber-500 to-orange-500",
    iconBg: "bg-amber-500/10 dark:bg-amber-500/15",
    iconColor: "text-amber-600 dark:text-amber-400",
  },
  violet: {
    bar: "from-violet-500 to-purple-500",
    iconBg: "bg-violet-500/10 dark:bg-violet-500/15",
    iconColor: "text-violet-600 dark:text-violet-400",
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
    <Card className="relative overflow-hidden">
      <div className={cn("absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r", scheme.bar)} />
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">{title}</p>
            <p className="text-2xl font-bold tracking-tight">{value}</p>
            <p className="text-xs text-[var(--muted-foreground)]">{helper}</p>
          </div>
          {Icon && (
            <div className={cn("shrink-0 rounded-xl p-2.5", scheme.iconBg)}>
              <Icon className={cn("h-5 w-5", scheme.iconColor)} />
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
