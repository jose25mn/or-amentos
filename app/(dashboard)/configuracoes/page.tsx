import Link from "next/link";

import { EmpresaForm } from "@/components/configuracoes/EmpresaForm";
import { PlanoSecao } from "@/components/configuracoes/PlanoSecao";
import { UsuariosManager } from "@/components/configuracoes/UsuariosManager";
import { PageHeader } from "@/components/layout/PageHeader";
import { PLANOS } from "@/lib/brand";
import { prisma } from "@/lib/prisma";
import { contextoDaPagina } from "@/lib/tenant";
import { cn } from "@/lib/utils";

export const metadata = { title: "Configurações" };

const abas = [
  { id: "empresa", label: "Empresa" },
  { id: "equipe", label: "Equipe" },
  { id: "plano", label: "Plano" },
] as const;

export default async function ConfiguracoesPage({ searchParams }: { searchParams: Promise<{ aba?: string }> }) {
  const ctx = await contextoDaPagina("config", "escrever");
  const { aba: abaParam } = await searchParams;
  const aba = abas.some((a) => a.id === abaParam) ? abaParam : "empresa";

  const empresa = await prisma.empresa.findUniqueOrThrow({ where: { id: ctx.empresaId } });
  const usuarios =
    aba === "equipe"
      ? await prisma.usuario.findMany({
          where: { empresaId: ctx.empresaId },
          select: { id: true, nome: true, email: true, role: true, ativo: true, criadoEm: true },
          orderBy: [{ ativo: "desc" }, { nome: "asc" }],
        })
      : [];

  return (
    <>
      <PageHeader title="Configurações" />
      <nav className="mb-6 flex gap-1 border-b" aria-label="Seções">
        {abas.map((item) => (
          <Link
            key={item.id}
            href={`/configuracoes?aba=${item.id}`}
            aria-current={aba === item.id ? "page" : undefined}
            className={cn(
              "-mb-px border-b-2 px-3 py-2 text-sm font-medium",
              aba === item.id ? "border-[var(--foreground)] text-[var(--foreground)]" : "border-transparent text-[var(--muted-foreground)] hover:text-[var(--foreground)]",
            )}
          >
            {item.label}
          </Link>
        ))}
      </nav>

      {aba === "empresa" ? (
        <EmpresaForm
          empresa={{
            nome: empresa.nome,
            cnpj: empresa.cnpj ?? "",
            telefone: empresa.telefone ?? "",
            email: empresa.email ?? "",
            endereco: empresa.endereco ?? "",
            cidade: empresa.cidade ?? "",
            logoUrl: empresa.logoUrl ?? "",
            validadeOrcamentoDias: empresa.validadeOrcamentoDias,
            termosOrcamento: empresa.termosOrcamento ?? "",
          }}
        />
      ) : null}
      {aba === "equipe" ? <UsuariosManager usuarios={usuarios} currentUserId={ctx.userId} limite={PLANOS[empresa.plano].maxUsuarios} /> : null}
      {aba === "plano" ? <PlanoSecao plano={empresa.plano} testeAte={empresa.testeAte} empresaNome={empresa.nome} /> : null}
    </>
  );
}
