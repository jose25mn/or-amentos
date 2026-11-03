import { ChevronLeft } from "lucide-react";
import Link from "next/link";

export function VoltarLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="no-print mb-2 inline-flex items-center gap-1 text-sm text-[var(--muted-foreground)] hover:text-[var(--foreground)]">
      <ChevronLeft className="h-4 w-4" />
      {children}
    </Link>
  );
}
