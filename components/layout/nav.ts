import { BarChart3, Building2, FileText, Home, Settings, ShoppingCart, Users } from "lucide-react";
import type { Role } from "@prisma/client";

const todos: Role[] = ["ADMIN", "COMPRADOR", "VENDEDOR", "VIEWER"];

export const navGrupos = [
  {
    titulo: null,
    itens: [{ href: "/painel", label: "Painel", icon: Home, roles: todos }],
  },
  {
    titulo: "Vendas",
    itens: [
      { href: "/orcamentos", label: "Orçamentos", icon: FileText, roles: ["ADMIN", "VENDEDOR", "VIEWER"] as Role[] },
      { href: "/clientes", label: "Clientes", icon: Users, roles: ["ADMIN", "VENDEDOR", "VIEWER"] as Role[] },
    ],
  },
  {
    titulo: "Compras",
    itens: [
      { href: "/compras", label: "Compras e boletos", icon: ShoppingCart, roles: ["ADMIN", "COMPRADOR", "VIEWER"] as Role[] },
      { href: "/fornecedores", label: "Fornecedores", icon: Building2, roles: ["ADMIN", "COMPRADOR", "VIEWER"] as Role[] },
    ],
  },
  {
    titulo: "Análise",
    itens: [{ href: "/relatorios", label: "Relatórios", icon: BarChart3, roles: todos }],
  },
];

export const navConfig = { href: "/configuracoes", label: "Configurações", icon: Settings, roles: ["ADMIN"] as Role[] };

export function ativo(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}
