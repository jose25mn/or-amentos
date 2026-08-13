import * as React from "react";

import { cn } from "@/lib/utils";

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "default" | "outline" | "ghost" | "destructive" | "secondary";
  size?: "default" | "sm" | "lg" | "icon";
};

export function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center rounded-[999px] border text-sm font-medium transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-50",
        variant === "default" &&
          "border-transparent bg-[color:color-mix(in_srgb,var(--primary)_82%,white_18%)] px-4 py-2 text-[var(--primary-foreground)] shadow-[0_12px_30px_-18px_rgba(15,118,110,0.7)] hover:-translate-y-0.5 hover:bg-[color:color-mix(in_srgb,var(--primary)_88%,white_12%)]",
        variant === "outline" && "border-[var(--border)] bg-white/28 px-4 py-2 backdrop-blur-sm hover:bg-white/45 dark:bg-white/4 dark:hover:bg-white/7",
        variant === "ghost" && "border-transparent px-4 py-2 hover:bg-white/35 dark:hover:bg-white/6",
        variant === "destructive" &&
          "border-transparent bg-[color:color-mix(in_srgb,var(--destructive)_88%,white_12%)] px-4 py-2 text-white shadow-[0_12px_30px_-18px_rgba(220,38,38,0.65)] hover:-translate-y-0.5",
        variant === "secondary" && "border-transparent bg-white/34 px-4 py-2 backdrop-blur-sm hover:bg-white/50 dark:bg-white/6 dark:hover:bg-white/10",
        size === "sm" && "px-3 py-1.5 text-xs",
        size === "lg" && "px-5 py-3",
        size === "icon" && "h-10 w-10 rounded-2xl",
        className,
      )}
      {...props}
    />
  );
}
