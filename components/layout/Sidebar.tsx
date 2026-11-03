"use client";

import Link from "next/link";
import type { Role } from "@prisma/client";

import { Logo } from "@/components/layout/Logo";
import { ativo, navConfig, navGrupos } from "@/components/layout/nav";
import { cn } from "@/lib/utils";

export function NavLinks({ pathname, role, onNavigate }: { pathname: string; role: Role; onNavigate?: () => void }) {
  return (
    <>
      {navGrupos.map((grupo) => {
        const itens = grupo.itens.filter((item) => item.roles.includes(role));
        if (!itens.length) return null;
        return (
          <div key={grupo.titulo ?? "inicio"} className="mb-4">
            {grupo.titulo ? <p className="mb-1 px-3 text-xs font-medium text-[var(--muted-foreground)]">{grupo.titulo}</p> : null}
            <div className="space-y-0.5">
              {itens.map((item) => (
                <NavItem key={item.href} {...item} active={ativo(pathname, item.href)} onNavigate={onNavigate} />
              ))}
            </div>
          </div>
        );
      })}
    </>
  );
}

function NavItem({
  href,
  label,
  icon: Icon,
  active,
  onNavigate,
}: {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  active: boolean;
  onNavigate?: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
        active
          ? "bg-[var(--via)] text-[#3d3205]"
          : "text-[var(--muted-foreground)] hover:bg-[var(--muted)] hover:text-[var(--foreground)]",
      )}
    >
      <Icon className="h-[18px] w-[18px]" />
      {label}
    </Link>
  );
}

export function Sidebar({ pathname, role, empresaNome }: { pathname: string; role: Role; empresaNome: string }) {
  const config = navConfig.roles.includes(role) ? navConfig : null;
  return (
    <aside className="no-print hidden w-60 shrink-0 border-r bg-[var(--sidebar)] md:block">
      <div className="sticky top-0 flex h-screen flex-col">
      <Link href="/painel" className="px-5 pb-6 pt-5">
        <Logo subtitle={empresaNome} />
      </Link>
      <nav className="flex-1 overflow-y-auto px-3" aria-label="Principal">
        <NavLinks pathname={pathname} role={role} />
      </nav>
      {config ? (
        <div className="border-t px-3 py-3">
          <NavItem {...config} active={ativo(pathname, config.href)} />
        </div>
      ) : null}
      </div>
    </aside>
  );
}
