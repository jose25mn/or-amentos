import { APP_NAME } from "@/lib/brand";
import { cn } from "@/lib/utils";

/** Marca: uma folha de talão com a serrilha de destaque. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={cn("h-8 w-8", className)}>
      <rect x="5" y="3" width="22" height="26" rx="3" fill="var(--via)" />
      <rect x="5" y="3" width="22" height="9" rx="3" fill="var(--primary)" />
      <rect x="5" y="9" width="22" height="3" fill="var(--primary)" />
      <circle cx="5" cy="12" r="2.2" fill="var(--logo-bg, var(--sidebar))" />
      <circle cx="27" cy="12" r="2.2" fill="var(--logo-bg, var(--sidebar))" />
      <path d="M8.5 12h15" stroke="var(--logo-bg, var(--sidebar))" strokeWidth="1.4" strokeDasharray="2 1.6" />
      <path d="M10 17.5h12M10 21.5h8" stroke="#3d3205" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ className, subtitle }: { className?: string; subtitle?: string }) {
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <LogoMark />
      <span className="flex flex-col leading-none">
        <span className="font-display text-[19px] font-bold tracking-tight">{APP_NAME}</span>
        {subtitle ? <span className="mt-1 max-w-[150px] truncate text-xs text-[var(--muted-foreground)]">{subtitle}</span> : null}
      </span>
    </span>
  );
}
