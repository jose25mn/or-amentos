import * as React from "react";

import { cn } from "@/lib/utils";

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "default" | "outline" | "ghost" | "destructive" | "secondary" | "link" | "success" | "dark";
  size?: "default" | "sm" | "lg" | "icon";
};

export function buttonClasses({
  variant = "default",
  size = "default",
  className,
}: Pick<ButtonProps, "variant" | "size" | "className"> = {}) {
  return cn(
    "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md border text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
    variant === "default" &&
      "border-transparent bg-[var(--primary)] text-[var(--primary-foreground)] hover:bg-[var(--primary-hover)]",
    variant === "outline" &&
      "border-[var(--border-strong)] bg-[var(--card)] text-[var(--foreground)] hover:bg-[var(--muted)]",
    variant === "ghost" && "border-transparent text-[var(--foreground)] hover:bg-[var(--muted)]",
    variant === "destructive" &&
      "border-transparent bg-[var(--destructive)] text-white hover:opacity-90",
    variant === "success" && "border-transparent bg-[#1E7A4C] text-white hover:bg-[#186640]",
    variant === "dark" && "border-transparent bg-[#1A2233] text-white hover:bg-[#2A3448]",
    variant === "secondary" && "border-transparent bg-[var(--muted)] text-[var(--foreground)] hover:bg-[var(--border)]",
    variant === "link" && "border-0 px-0 text-[var(--primary)] underline-offset-4 hover:underline",
    variant !== "link" && size === "default" && "h-10 px-4",
    variant !== "link" && size === "sm" && "h-8 px-3 text-xs",
    variant !== "link" && size === "lg" && "h-12 px-6 text-base",
    variant !== "link" && size === "icon" && "h-9 w-9",
    className,
  );
}

export function Button({ className, variant, size, type = "button", ...props }: ButtonProps) {
  return <button type={type} className={buttonClasses({ variant, size, className })} {...props} />;
}
