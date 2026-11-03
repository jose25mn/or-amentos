import * as React from "react";

import { cn } from "@/lib/utils";

export const fieldClasses =
  "w-full rounded-md border border-[var(--border-strong)] bg-[var(--card)] text-sm text-[var(--foreground)] outline-none transition placeholder:text-[var(--muted-foreground)]/70 focus:border-[var(--primary)] focus:ring-2 focus:ring-[var(--primary)]/20 disabled:opacity-60 aria-[invalid=true]:border-[var(--destructive)]";

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => <input ref={ref} className={cn(fieldClasses, "h-10 px-3", className)} {...props} />,
);

Input.displayName = "Input";
