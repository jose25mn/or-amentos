"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";

import { Header } from "@/components/layout/Header";
import { MobileNav } from "@/components/layout/MobileNav";
import { RouteFeedback } from "@/components/layout/RouteFeedback";
import { Sidebar } from "@/components/layout/Sidebar";
import { BoletoUrgenteOverlay } from "@/components/compras/BoletoUrgenteOverlay";

const titles: Record<string, string> = {
  "/": "Dashboard",
  "/compras": "Compras",
  "/pedidos": "Pedidos de compra",
  "/pedidos/links": "Links de pedido",
  "/orcamentos": "Orçamentos",
  "/fornecedores": "Fornecedores",
  "/clientes": "Clientes",
  "/manutencoes": "Manutenções",
  "/relatorios": "Relatórios",
  "/configuracoes": "Configurações",
};

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { data } = useSession();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [pedidosNovos, setPedidosNovos] = useState(0);

  // Atualiza o contador de pedidos novos a cada navegacao.
  useEffect(() => {
    let ativo = true;
    fetch("/api/pedidos/resumo")
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (ativo && data) setPedidosNovos(Number(data.novos) || 0);
      })
      .catch(() => undefined);
    return () => {
      ativo = false;
    };
  }, [pathname]);

  const title = useMemo(() => {
    const match = Object.keys(titles)
      .sort((a, b) => b.length - a.length)
      .find((key) => pathname === key || pathname.startsWith(`${key}/`));
    return match ? titles[match] : "Painel";
  }, [pathname]);

  const breadcrumb = ["Inicio", title];
  const role = data?.user?.role ?? "VIEWER";
  const name = data?.user?.name ?? "Usuario";
  const badges = { "/pedidos": pedidosNovos };

  return (
    <div className="flex min-h-screen">
      <RouteFeedback />
      <BoletoUrgenteOverlay />
      <Sidebar pathname={pathname} role={role} badges={badges} />
      <MobileNav open={mobileOpen} onClose={() => setMobileOpen(false)} role={role} badges={badges} />
      <div className="min-w-0 flex-1">
        <Header title={title} breadcrumb={breadcrumb} userName={name} onOpenNav={() => setMobileOpen(true)} />
        <main className="p-4 pb-8 md:p-6">{children}</main>
      </div>
    </div>
  );
}
