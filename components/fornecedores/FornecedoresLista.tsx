"use client";

import { Plus, Star } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import { categoriasFornecedor } from "@/components/fornecedores/FornecedorForm";
import { DataTable } from "@/components/shared/DataTable";
import { EmptyState } from "@/components/shared/EmptyState";
import { ExportButton } from "@/components/shared/ExportButton";
import { SearchInput } from "@/components/shared/SearchInput";
import { Segmented } from "@/components/shared/Segmented";
import { buttonClasses } from "@/components/ui/button";
import { formatCurrency } from "@/lib/utils";

export type FornecedorItem = {
  id: string;
  nome: string;
  cnpj: string | null;
  telefone: string | null;
  email: string | null;
  categoria: string | null;
  avaliacao: number | null;
  prazoMedioDias: number | null;
  ativo: boolean;
  compras: number;
  total: number;
};

export function FornecedoresLista({ fornecedores, podeEditar }: { fornecedores: FornecedorItem[]; podeEditar: boolean }) {
  const router = useRouter();
  const [busca, setBusca] = useState("");
  const [categoria, setCategoria] = useState("");

  const filtrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return fornecedores.filter(
      (f) => (!categoria || f.categoria === categoria) && (!termo || `${f.nome} ${f.cnpj ?? ""} ${f.telefone ?? ""}`.toLowerCase().includes(termo)),
    );
  }, [busca, categoria, fornecedores]);

  if (!fornecedores.length) {
    return (
      <EmptyState
        title="Nenhum fornecedor cadastrado"
        description="Cadastre aqui ou direto na hora de registrar uma compra."
        action={
          podeEditar ? (
            <Link href="/fornecedores/novo" className={buttonClasses()}>
              <Plus /> Cadastrar fornecedor
            </Link>
          ) : null
        }
      />
    );
  }

  const usadas = categoriasFornecedor.filter((c) => fornecedores.some((f) => f.categoria === c));

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        {usadas.length ? (
          <Segmented
            label="Filtrar por categoria"
            value={categoria}
            onChange={setCategoria}
            options={[{ value: "", label: "Todas", count: fornecedores.length }, ...usadas.map((c) => ({ value: c, label: c, count: fornecedores.filter((f) => f.categoria === c).length }))]}
          />
        ) : (
          <span />
        )}
        <div className="flex gap-2 lg:w-[380px]">
          <SearchInput value={busca} onChange={setBusca} placeholder="Buscar fornecedor" />
          <ExportButton
            label="CSV"
            filename="fornecedores.csv"
            rows={filtrados.map((f) => ({ Nome: f.nome, CNPJ: f.cnpj ?? "", Categoria: f.categoria ?? "", Telefone: f.telefone ?? "", Email: f.email ?? "", Compras: f.compras }))}
          />
        </div>
      </div>
      <DataTable
        rows={filtrados}
        onRowClick={podeEditar ? (row) => router.push(`/fornecedores/${row.id}`) : undefined}
        defaultSort={{ key: "total", direction: "desc" }}
        empty={<EmptyState title="Nenhum fornecedor encontrado" />}
        columns={[
          {
            key: "nome",
            title: "Fornecedor",
            sortable: true,
            sortValue: (row) => row.nome,
            render: (row) => (
              <span className="block">
                <span className="font-medium">{row.nome}</span>
                {!row.ativo ? <span className="ml-2 text-xs text-[var(--muted-foreground)]">(inativo)</span> : null}
                <span className="block text-[var(--muted-foreground)]">{row.categoria ?? "Sem categoria"}</span>
              </span>
            ),
          },
          { key: "contato", title: "Contato", render: (row) => <span className="text-[var(--muted-foreground)]">{row.telefone ?? row.email ?? "—"}</span> },
          { key: "avaliacao", title: "Avaliação", sortable: true, sortValue: (row) => row.avaliacao ?? 0, render: (row) => <Estrelas nota={row.avaliacao ?? 0} /> },
          {
            key: "prazo",
            title: "Prazo médio",
            sortable: true,
            align: "right",
            sortValue: (row) => row.prazoMedioDias,
            render: (row) => (row.prazoMedioDias !== null ? `${row.prazoMedioDias} dias` : "—"),
          },
          { key: "compras", title: "Compras", sortable: true, align: "right", sortValue: (row) => row.compras, render: (row) => row.compras },
          {
            key: "total",
            title: "Total comprado",
            sortable: true,
            align: "right",
            sortValue: (row) => row.total,
            render: (row) => <span className="font-semibold">{formatCurrency(row.total)}</span>,
          },
        ]}
        mobileCard={(row) => (
          <Link href={podeEditar ? `/fornecedores/${row.id}` : "#"} className="flex items-center justify-between gap-3 px-4 py-3">
            <span className="min-w-0">
              <span className="block truncate font-medium">{row.nome}</span>
              <span className="block text-sm text-[var(--muted-foreground)]">{row.categoria ?? "Sem categoria"}</span>
            </span>
            <span className="text-right text-sm">
              <span className="block font-semibold tabular">{formatCurrency(row.total)}</span>
              <Estrelas nota={row.avaliacao ?? 0} />
            </span>
          </Link>
        )}
      />
    </div>
  );
}

function Estrelas({ nota }: { nota: number }) {
  return (
    <span className="inline-flex gap-0.5 text-[#C9961A]" aria-label={`${nota} de 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} className={`h-3.5 w-3.5 ${n <= nota ? "fill-current" : "opacity-40"}`} />
      ))}
    </span>
  );
}
