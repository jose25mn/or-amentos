import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { Building2, ClipboardList, FileText, LayoutDashboard, PackagePlus, ShoppingCart, Wrench, Zap } from "lucide-react";

import { cn } from "@/lib/utils";

type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  hideFor?: string[];
  roles?: string[];
};

const baseNavItems: NavItem[] = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/orcamentos/compras", label: "Orçamentos de compras", icon: FileText, hideFor: ["COMPRADOR"] },
  { href: "/orcamentos/manutencoes", label: "Orçamentos de manutenções", icon: ClipboardList, hideFor: ["COMPRADOR"] },
  { href: "/compras", label: "Compras", icon: ShoppingCart, hideFor: ["VENDEDOR"] },
  { href: "/pedidos", label: "Pedidos de compra", icon: PackagePlus },
  { href: "/fornecedores", label: "Fornecedores", icon: Building2, hideFor: ["VENDEDOR"] },
  { href: "/manutencoes", label: "Manutenções", icon: Wrench },
];

export const navItems = baseNavItems.map((item) => ({
  ...item,
  roles: item.roles ?? ["ADMIN", "COMPRADOR", "VENDEDOR", "VIEWER"].filter((role) => !item.hideFor?.includes(role)),
}));

export function Sidebar({ pathname, role, badges = {} }: { pathname: string; role: string; badges?: Record<string, number> }) {
  const mainItems = navItems.filter((item) => item.roles.includes(role));

  return (
    <aside className="hidden w-72 shrink-0 flex-col border-r border-slate-200/60 bg-white/42 backdrop-blur-2xl md:flex dark:border-white/8 dark:bg-white/4">
      <div className="px-4 py-4">
        <div className="rounded-[30px] border border-white/50 bg-white/45 p-4 shadow-[0_18px_40px_-28px_rgba(15,23,32,0.35)] dark:border-white/8 dark:bg-white/4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-[20px] bg-teal-600/12 shadow-inner dark:bg-teal-400/12">
              <Zap className="h-5 w-5 text-teal-700 dark:text-teal-300" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">orçamento</p>
              <p className="text-[11px] uppercase tracking-[0.2em] text-slate-500 dark:text-white/45">painel interno</p>
            </div>
          </div>
        </div>
      </div>

      <nav className="flex-1 px-4 py-2">
        <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[0.24em] text-slate-400 dark:text-white/30">Menu</p>
        <div className="space-y-1.5">
          {mainItems.map((item) => {
            const active = pathname === item.href || (item.href !== "/" && pathname.startsWith(`${item.href}/`));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "group flex items-center gap-3 rounded-[22px] px-3.5 py-3 text-sm font-medium transition-all",
                  active
                    ? "bg-teal-600/10 text-slate-950 shadow-[0_14px_28px_-24px_rgba(15,118,110,0.35)] dark:bg-teal-400/10 dark:text-white"
                    : "text-slate-500 hover:bg-white/55 hover:text-slate-900 dark:text-white/52 dark:hover:bg-white/6 dark:hover:text-white",
                )}
              >
                <div
                  className={cn(
                    "flex h-9 w-9 items-center justify-center rounded-2xl transition-all",
                    active
                      ? "bg-teal-600/12 dark:bg-teal-400/12"
                      : "bg-transparent group-hover:bg-slate-100 dark:group-hover:bg-white/7",
                  )}
                >
                  <item.icon
                    className={cn(
                      "h-4.5 w-4.5",
                      active
                        ? "text-teal-700 dark:text-teal-300"
                        : "text-slate-400 group-hover:text-slate-800 dark:text-white/58 dark:group-hover:text-white",
                    )}
                  />
                </div>
                <span className="flex-1">{item.label}</span>
                {badges[item.href] ? <NavBadge value={badges[item.href]} /> : null}
                {active ? <div className="h-2 w-2 rounded-full bg-teal-600 dark:bg-teal-300" /> : null}
              </Link>
            );
          })}
        </div>
      </nav>
    </aside>
  );
}

export function NavBadge({ value }: { value: number }) {
  return (
    <span className="min-w-5 rounded-full bg-amber-500 px-1.5 py-0.5 text-center text-[11px] font-semibold text-white" title={`${value} novo(s)`}>
      {value > 99 ? "99+" : value}
    </span>
  );
}
