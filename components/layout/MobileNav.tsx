"use client";

import Link from "next/link";
import type { Role } from "@prisma/client";
import { Settings, X } from "lucide-react";
import { useEffect } from "react";

import { Logo } from "@/components/layout/Logo";
import { NavLinks } from "@/components/layout/Sidebar";

export function MobileNav({
  open,
  onClose,
  role,
  pathname,
  empresaNome,
}: {
  open: boolean;
  onClose: () => void;
  role: Role;
  pathname: string;
  empresaNome: string;
}) {
  useEffect(() => {
    if (!open) return;
    const esc = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Menu">
      <div className="absolute inset-0 bg-[#1a2233]/45" onClick={onClose} />
      <div className="absolute inset-y-0 left-0 flex w-72 flex-col bg-[var(--sidebar)] shadow-xl">
        <div className="flex items-center justify-between px-5 pb-6 pt-5">
          <Logo subtitle={empresaNome} />
          <button type="button" onClick={onClose} aria-label="Fechar menu" className="rounded p-1.5 hover:bg-[var(--muted)]">
            <X className="h-5 w-5" />
          </button>
        </div>
        <nav className="flex-1 overflow-y-auto px-3">
          <NavLinks pathname={pathname} role={role} onNavigate={onClose} />
        </nav>
        {role === "ADMIN" ? (
          <Link href="/configuracoes" onClick={onClose} className="flex items-center gap-3 border-t px-6 py-4 text-sm font-medium">
            <Settings className="h-[18px] w-[18px]" /> Configurações
          </Link>
        ) : null}
      </div>
    </div>
  );
}
