import { cn } from "@/lib/utils";

export function EmptyState({
  title,
  description,
  action,
  className,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("rounded-[10px] border border-dashed border-[var(--border-strong)] px-6 py-12 text-center", className)}>
      <p className="font-display text-lg font-semibold">{title}</p>
      {description ? <p className="mx-auto mt-1 max-w-[52ch] text-sm text-[var(--muted-foreground)]">{description}</p> : null}
      {action ? <div className="mt-5 flex justify-center">{action}</div> : null}
    </div>
  );
}
