import { cn } from "@/lib/utils";

export function Select({
  className,
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        "h-12 w-full rounded-[22px] border border-white/40 bg-white/34 px-4 text-sm shadow-[inset_0_1px_0_rgba(255,255,255,0.35)] backdrop-blur-sm outline-none dark:border-white/8 dark:bg-white/4",
        className,
      )}
      {...props}
    >
      {children}
    </select>
  );
}
