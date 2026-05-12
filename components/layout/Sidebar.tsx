import Link from "next/link";
import { BarChart3, Building2, FileText, LayoutDashboard, Settings, ShoppingCart, Users, Zap } from "lucide-react";

import { cn } from "@/lib/utils";

export const navItems = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/compras", label: "Compras", icon: ShoppingCart, hideFor: ["VENDEDOR"] },
  { href: "/orcamentos", label: "Orçamentos", icon: FileText, hideFor: ["COMPRADOR"] },
  { href: "/fornecedores", label: "Fornecedores", icon: Building2, hideFor: ["VENDEDOR"] },
  { href: "/clientes", label: "Clientes", icon: Users, hideFor: ["COMPRADOR"] },
  { href: "/relatorios", label: "Relatórios", icon: BarChart3 },
  { href: "/configuracoes", label: "Configurações", icon: Settings, roles: ["ADMIN"] },
].map((item) => ({
  ...item,
  roles: item.roles ?? ["ADMIN", "COMPRADOR", "VENDEDOR", "VIEWER"].filter((role) => !item.hideFor?.includes(role)),
}));

export function Sidebar({ pathname, role }: { pathname: string; role: string }) {
  const mainItems = navItems.filter((item) => item.roles.includes(role) && item.href !== "/configuracoes");
  const settingsItem = navItems.find((item) => item.href === "/configuracoes" && item.roles.includes(role));

  return (
    <aside
      className="hidden w-64 shrink-0 flex-col md:flex"
      style={{ background: "linear-gradient(180deg, #0f0a1e 0%, #130e28 60%, #0f0a1e 100%)" }}
    >
      {/* Logo */}
      <div className="flex items-center gap-3 border-b border-white/8 px-5 py-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/20 ring-1 ring-indigo-400/20">
          <Zap className="h-5 w-5 text-indigo-300" />
        </div>
        <div>
          <p className="text-sm font-semibold text-white">OrçamentP</p>
          <p className="text-[10px] text-indigo-400/60">Operações internas</p>
        </div>
      </div>

      {/* Nav principal */}
      <nav className="flex-1 px-3 py-4">
        <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-widest text-indigo-400/40">Menu</p>
        <div className="space-y-0.5">
          {mainItems.map((item) => {
            const active = pathname === item.href || (item.href !== "/" && pathname.startsWith(`${item.href}/`));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all",
                  active
                    ? "bg-indigo-500/20 text-white"
                    : "text-indigo-200/50 hover:bg-white/5 hover:text-indigo-100",
                )}
              >
                <div
                  className={cn(
                    "flex h-7 w-7 items-center justify-center rounded-lg transition-all",
                    active ? "bg-indigo-500/30" : "group-hover:bg-white/8",
                  )}
                >
                  <item.icon
                    className={cn("h-4 w-4", active ? "text-indigo-300" : "text-indigo-300/50 group-hover:text-indigo-200")}
                  />
                </div>
                <span className="flex-1">{item.label}</span>
                {active && <div className="h-1.5 w-1.5 rounded-full bg-indigo-400" />}
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Configurações no rodapé */}
      {settingsItem && (
        <div className="border-t border-white/8 px-3 py-3">
          <Link
            href={settingsItem.href}
            className={cn(
              "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all",
              pathname === settingsItem.href
                ? "bg-indigo-500/20 text-white"
                : "text-indigo-200/50 hover:bg-white/5 hover:text-indigo-100",
            )}
          >
            <div
              className={cn(
                "flex h-7 w-7 items-center justify-center rounded-lg transition-all",
                pathname === settingsItem.href ? "bg-indigo-500/30" : "group-hover:bg-white/8",
              )}
            >
              <settingsItem.icon
                className={cn(
                  "h-4 w-4",
                  pathname === settingsItem.href ? "text-indigo-300" : "text-indigo-300/50 group-hover:text-indigo-200",
                )}
              />
            </div>
            {settingsItem.label}
          </Link>
        </div>
      )}
    </aside>
  );
}
