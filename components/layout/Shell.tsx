"use client";

import { useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";

import { Header } from "@/components/layout/Header";
import { MobileNav } from "@/components/layout/MobileNav";
import { RouteFeedback } from "@/components/layout/RouteFeedback";
import { Sidebar } from "@/components/layout/Sidebar";

const titles: Record<string, string> = {
  "/": "Dashboard",
  "/compras": "Compras",
  "/orcamentos": "Orçamentos",
  "/fornecedores": "Fornecedores",
  "/clientes": "Clientes",
  "/relatorios": "Relatórios",
  "/configuracoes": "Configurações",
};

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { data } = useSession();
  const [mobileOpen, setMobileOpen] = useState(false);

  const title = useMemo(() => {
    const match = Object.keys(titles)
      .sort((a, b) => b.length - a.length)
      .find((key) => pathname === key || pathname.startsWith(`${key}/`));
    return match ? titles[match] : "Painel";
  }, [pathname]);

  const breadcrumb = ["Início", title];
  const role = data?.user?.role ?? "VIEWER";
  const name = data?.user?.name ?? "Usuário";

  return (
    <div className="flex min-h-screen">
      <RouteFeedback />
      <Sidebar pathname={pathname} role={role} />
      <MobileNav open={mobileOpen} onClose={() => setMobileOpen(false)} role={role} />
      <div className="min-w-0 flex-1">
        <Header title={title} breadcrumb={breadcrumb} userName={name} onOpenNav={() => setMobileOpen(true)} />
        <main className="p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}
