"use client";

import { Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import { DataTable } from "@/components/shared/DataTable";
import { EmptyState } from "@/components/shared/EmptyState";
import { ExportButton } from "@/components/shared/ExportButton";
import { SearchInput } from "@/components/shared/SearchInput";
import { buttonClasses } from "@/components/ui/button";
import { formatCurrency } from "@/lib/utils";

export type ClienteItem = {
  id: string;
  nome: string;
  cnpj: string | null;
  telefone: string | null;
  email: string | null;
  ativo: boolean;
  orcamentos: number;
  aprovado: number;
};

export function ClientesLista({ clientes, podeEditar }: { clientes: ClienteItem[]; podeEditar: boolean }) {
  const router = useRouter();
  const [busca, setBusca] = useState("");
  const filtrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return clientes.filter((c) => !termo || `${c.nome} ${c.cnpj ?? ""} ${c.telefone ?? ""} ${c.email ?? ""}`.toLowerCase().includes(termo));
  }, [busca, clientes]);

  if (!clientes.length) {
    return (
      <EmptyState
        title="Nenhum cliente cadastrado"
        description="Cadastre aqui ou direto na hora de montar um orçamento."
        action={
          podeEditar ? (
            <Link href="/clientes/novo" className={buttonClasses()}>
              <Plus /> Cadastrar cliente
            </Link>
          ) : null
        }
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex gap-2 lg:max-w-md">
        <SearchInput value={busca} onChange={setBusca} placeholder="Buscar nome, documento ou contato" />
        <ExportButton
          label="CSV"
          filename="clientes.csv"
          rows={filtrados.map((c) => ({ Nome: c.nome, Documento: c.cnpj ?? "", Telefone: c.telefone ?? "", Email: c.email ?? "", Orcamentos: c.orcamentos }))}
        />
      </div>
      <DataTable
        rows={filtrados}
        onRowClick={(row) => router.push(`/clientes/${row.id}`)}
        defaultSort={{ key: "nome", direction: "asc" }}
        empty={<EmptyState title="Nenhum cliente encontrado" />}
        columns={[
          {
            key: "nome",
            title: "Cliente",
            sortable: true,
            sortValue: (row) => row.nome,
            render: (row) => (
              <span className="block">
                <span className="font-medium">{row.nome}</span>
                {!row.ativo ? <span className="ml-2 text-xs text-[var(--muted-foreground)]">(inativo)</span> : null}
                {row.cnpj ? <span className="block text-[var(--muted-foreground)]">{row.cnpj}</span> : null}
              </span>
            ),
          },
          {
            key: "contato",
            title: "Contato",
            render: (row) => (
              <span className="block text-[var(--muted-foreground)]">
                <span className="block">{row.telefone ?? "—"}</span>
                {row.email ? <span className="block">{row.email}</span> : null}
              </span>
            ),
          },
          { key: "orcamentos", title: "Orçamentos", sortable: true, align: "right", sortValue: (row) => row.orcamentos, render: (row) => row.orcamentos },
          {
            key: "aprovado",
            title: "Total aprovado",
            sortable: true,
            align: "right",
            sortValue: (row) => row.aprovado,
            render: (row) => <span className="font-semibold">{formatCurrency(row.aprovado)}</span>,
          },
        ]}
        mobileCard={(row) => (
          <Link href={`/clientes/${row.id}`} className="flex items-center justify-between gap-3 px-4 py-3">
            <span className="min-w-0">
              <span className="block truncate font-medium">{row.nome}</span>
              <span className="block truncate text-sm text-[var(--muted-foreground)]">{row.telefone ?? row.email ?? "—"}</span>
            </span>
            <span className="text-right text-sm">
              <span className="block font-semibold tabular">{formatCurrency(row.aprovado)}</span>
              <span className="text-[var(--muted-foreground)]">{row.orcamentos} orç.</span>
            </span>
          </Link>
        )}
      />
    </div>
  );
}
