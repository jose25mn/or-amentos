import { cn } from "@/lib/utils";

export type Tom = "neutro" | "carbono" | "via" | "verde" | "vermelho" | "alerta";

const tons: Record<Tom, string> = {
  neutro: "bg-[var(--muted)] text-[var(--muted-foreground)]",
  carbono: "bg-[var(--primary-soft)] text-[var(--primary)]",
  via: "bg-[var(--via-soft)] text-[var(--via-ink)]",
  verde: "bg-[var(--success-soft)] text-[var(--success)]",
  vermelho: "bg-[var(--destructive-soft)] text-[var(--destructive)]",
  alerta: "bg-[var(--warning-soft)] text-[var(--warning)]",
};

export function Badge({ className, tom = "neutro", children }: { className?: string; tom?: Tom; children: React.ReactNode }) {
  return (
    <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded px-2 py-0.5 text-xs font-semibold", tons[tom], className)}>
      {children}
    </span>
  );
}
