import * as React from "react";

import { cn } from "@/lib/utils";

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => (
    <textarea
      ref={ref}
      className={cn(
        "min-h-32 w-full rounded-[24px] border border-white/40 bg-white/34 px-4 py-3 text-sm shadow-[inset_0_1px_0_rgba(255,255,255,0.35)] backdrop-blur-sm outline-none placeholder:text-[var(--muted-foreground)] dark:border-white/8 dark:bg-white/4",
        className,
      )}
      {...props}
    />
  ),
);

Textarea.displayName = "Textarea";
