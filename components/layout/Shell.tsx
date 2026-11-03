"use client";

import type { Plano, Role } from "@prisma/client";
import { LogOut, Menu, Settings } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import { useState } from "react";

import { Logo } from "@/components/layout/Logo";
import { MobileNav } from "@/components/layout/MobileNav";
import { RouteFeedback } from "@/components/layout/RouteFeedback";
import { Sidebar } from "@/components/layout/Sidebar";
import { Avatar } from "@/components/ui/avatar";
import { Dropdown, DropdownItem } from "@/components/ui/dropdown";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { roleLabels } from "@/lib/labels";

export type ShellUser = {
  nome: string;
  email: string;
  role: Role;
  empresaNome: string;
  plano: Plano;
  diasTeste: number;
};

export function DashboardShell({ user, children }: { user: ShellUser; children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex min-h-screen">
      <RouteFeedback />
      <Sidebar pathname={pathname} role={user.role} empresaNome={user.empresaNome} />
      <MobileNav
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        role={user.role}
        pathname={pathname}
        empresaNome={user.empresaNome}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        {user.plano === "TESTE" ? <AvisoTeste dias={user.diasTeste} admin={user.role === "ADMIN"} /> : null}
        <header className="no-print flex items-center justify-between gap-3 px-4 py-3 md:justify-end md:px-8">
          <div className="flex items-center gap-2 md:hidden">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Abrir menu"
              className="flex h-9 w-9 items-center justify-center rounded-md hover:bg-[var(--muted)]"
            >
              <Menu className="h-5 w-5" />
            </button>
            <Link href="/painel" style={{ ["--logo-bg" as string]: "var(--background)" }}>
              <Logo />
            </Link>
          </div>
          <div className="flex items-center gap-1">
            <ThemeToggle />
            <Dropdown
              label="Menu da conta"
              trigger={
                <span className="flex items-center gap-2 rounded-md py-1 pl-1 pr-2 hover:bg-[var(--muted)]">
                  <Avatar name={user.nome} />
                  <span className="hidden text-left text-sm leading-tight lg:block">
                    <span className="block font-medium">{user.nome}</span>
                    <span className="block text-xs text-[var(--muted-foreground)]">{roleLabels[user.role]}</span>
                  </span>
                </span>
              }
            >
              <div className="border-b px-2.5 pb-2 pt-1 text-xs text-[var(--muted-foreground)]">{user.email}</div>
              {user.role === "ADMIN" ? (
                <DropdownItem onClick={() => router.push("/configuracoes")}>
                  <Settings /> Configurações
                </DropdownItem>
              ) : null}
              <DropdownItem tone="danger" onClick={() => signOut({ callbackUrl: "/login" })}>
                <LogOut /> Sair
              </DropdownItem>
            </Dropdown>
          </div>
        </header>
        <main className="w-full max-w-[1280px] flex-1 px-4 pb-16 md:px-8">{children}</main>
      </div>
    </div>
  );
}

function AvisoTeste({ dias, admin }: { dias: number; admin: boolean }) {
  const texto =
    dias > 1 ? `Faltam ${dias} dias de teste grátis.` : dias === 1 ? "Último dia de teste grátis." : "Seu teste grátis terminou.";
  return (
    <div className="no-print flex flex-wrap items-center justify-center gap-x-3 gap-y-1 bg-[var(--via)] px-4 py-2 text-center text-sm text-[#3d3205]">
      <span>{texto}</span>
      {admin ? (
        <Link href="/configuracoes?aba=plano" className="font-semibold underline underline-offset-4">
          Escolher um plano
        </Link>
      ) : null}
    </div>
  );
}
