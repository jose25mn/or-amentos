import { cn } from "@/lib/utils";

export function Label({
  className,
  required,
  children,
  htmlFor,
}: {
  className?: string;
  required?: boolean;
  children: React.ReactNode;
  htmlFor?: string;
}) {
  return (
    <label htmlFor={htmlFor} className={cn("mb-1.5 block text-sm font-medium text-[var(--foreground)]", className)}>
      {children}
      {required ? <span className="ml-0.5 text-[var(--destructive)]" aria-hidden>*</span> : null}
    </label>
  );
}

export function FieldError({ message }: { message?: string }) {
  return message ? <p className="mt-1 text-xs text-[var(--destructive)]">{message}</p> : null;
}

export function FieldHint({ children }: { children: React.ReactNode }) {
  return <p className="mt-1 text-xs text-[var(--muted-foreground)]">{children}</p>;
}
