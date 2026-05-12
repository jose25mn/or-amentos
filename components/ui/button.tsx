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
        "inline-flex items-center justify-center rounded-xl border text-sm font-medium transition-all disabled:cursor-not-allowed disabled:opacity-50",
        variant === "default" &&
          "border-transparent bg-gradient-to-br from-indigo-500 to-violet-600 px-4 py-2 text-white shadow-sm hover:opacity-90 hover:shadow-md hover:shadow-indigo-500/20",
        variant === "outline" && "bg-transparent px-4 py-2 hover:bg-[var(--muted)]",
        variant === "ghost" && "border-transparent px-4 py-2 hover:bg-[var(--muted)]",
        variant === "destructive" &&
          "border-transparent bg-gradient-to-br from-rose-500 to-red-600 px-4 py-2 text-white shadow-sm hover:opacity-90",
        variant === "secondary" && "border-transparent bg-[var(--muted)] px-4 py-2 hover:opacity-80",
        size === "sm" && "px-3 py-1.5 text-xs",
        size === "lg" && "px-5 py-3",
        size === "icon" && "h-10 w-10",
        className,
      )}
      {...props}
    />
  );
}
