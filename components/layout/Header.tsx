"use client";

import { LogOut, Menu, ShieldCheck, User2 } from "lucide-react";
import { signOut } from "next-auth/react";

import { Avatar } from "@/components/ui/avatar";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { Dropdown } from "@/components/ui/dropdown";
import { ThemeToggle } from "@/components/ui/theme-toggle";

export function Header({
  title,
  breadcrumb,
  userName,
  onOpenNav,
}: {
  title: string;
  breadcrumb: string[];
  userName: string;
  onOpenNav: () => void;
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border)]/70 bg-[color:color-mix(in_srgb,var(--background)_84%,white_16%)]/82 backdrop-blur-xl">
      <div className="flex items-center justify-between gap-4 px-4 py-4 md:px-6">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="icon" className="rounded-2xl md:hidden" onClick={onOpenNav}>
            <Menu className="h-4 w-4" />
          </Button>
          <div className="space-y-0.5">
            <Breadcrumb items={breadcrumb} />
            <div className="flex items-center gap-2.5">
              <h2 className="text-lg font-semibold tracking-tight md:text-2xl">{title}</h2>
              <span className="hidden items-center gap-1 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-700 sm:inline-flex dark:text-emerald-300">
                <ShieldCheck className="h-3.5 w-3.5" />
                ambiente ativo
              </span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Dropdown
            trigger={
              <div className="flex cursor-pointer items-center gap-2.5 rounded-2xl border border-[var(--border)] bg-[var(--card)]/92 px-2.5 py-1.5 shadow-sm transition hover:border-[var(--primary)]/40 hover:shadow-md">
                <Avatar name={userName} />
                <div className="hidden text-left md:block">
                  <p className="text-sm font-medium">{userName}</p>
                  <p className="text-xs uppercase tracking-[0.18em] text-[var(--muted-foreground)]">Operador</p>
                </div>
              </div>
            }
          >
            <button type="button" className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-[var(--muted)]">
              <User2 className="h-4 w-4" />
              Perfil
            </button>
            <button
              type="button"
              onClick={() => signOut({ callbackUrl: "/login" })}
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
            >
              <LogOut className="h-4 w-4" />
              Logout
            </button>
          </Dropdown>
        </div>
      </div>
    </header>
  );
}
