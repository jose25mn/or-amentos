import { cn } from "@/lib/utils";

export function Label({
  className,
  required,
  children,
}: {
  className?: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className={cn("mb-1.5 block text-sm font-medium", className)}>
      {children}
      {required ? <span className="ml-1 text-red-500">*</span> : null}
    </label>
  );
}
