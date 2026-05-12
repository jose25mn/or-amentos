"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { navItems } from "@/components/layout/Sidebar";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export function MobileNav({
  open,
  onClose,
  role,
}: {
  open: boolean;
  onClose: () => void;
  role: string;
}) {
  return (
    <Dialog open={open} onClose={onClose} title="Navegação">
      <nav className="space-y-2">
        {navItems
          .filter((item) => !item.roles || item.roles.includes(role))
          .map((item) => (
            <MobileLink key={item.href} href={item.href} label={item.label} icon={<item.icon className="h-4 w-4" />} onClose={onClose} />
          ))}
      </nav>
      <div className="mt-4 flex justify-end">
        <Button variant="outline" onClick={onClose}>
          Fechar
        </Button>
      </div>
    </Dialog>
  );
}

function MobileLink({
  href,
  label,
  icon,
  onClose,
}: {
  href: string;
  label: string;
  icon: React.ReactNode;
  onClose: () => void;
}) {
  const pathname = usePathname();
  return (
    <Link
      href={href}
      className={cn("flex items-center gap-3 rounded-xl px-3 py-2", pathname === href ? "bg-[var(--primary)] text-white" : "hover:bg-[var(--muted)]")}
      onClick={onClose}
    >
      {icon}
      {label}
    </Link>
  );
}
