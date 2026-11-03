import { cn } from "@/lib/utils";

export function PageHeader({
  title,
  description,
  actions,
  back,
  className,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  back?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mb-6 flex flex-col gap-4 pt-2 sm:flex-row sm:items-end sm:justify-between", className)}>
      <div className="min-w-0">
        {back}
        <h1 className="text-[28px] font-bold leading-tight md:text-[32px]">{title}</h1>
        {description ? <p className="mt-1 max-w-[65ch] text-[15px] text-[var(--muted-foreground)]">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}
