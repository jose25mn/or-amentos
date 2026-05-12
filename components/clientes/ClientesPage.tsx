"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import { ExportButton } from "@/components/shared/ExportButton";
import { SearchInput } from "@/components/shared/SearchInput";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

type ClienteListItem = {
  id: string;
  nome: string;
  cnpj: string | null;
  telefone: string | null;
  email: string | null;
  _count: { orcamentos: number };
};

export function ClientesPage({ clientes }: { clientes: ClienteListItem[] }) {
  const [search, setSearch] = useState("");
  const filtered = useMemo(
    () =>
      clientes.filter((cliente) =>
        `${cliente.nome} ${cliente.cnpj ?? ""}`.toLowerCase().includes(search.toLowerCase()),
      ),
    [clientes, search],
  );

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Link href="/clientes/novo">
          <Button>Novo cliente</Button>
        </Link>
      </div>
      <Card>
        <CardContent className="flex flex-col gap-3 p-4 lg:flex-row">
          <SearchInput value={search} onChange={setSearch} placeholder="Buscar por nome ou CNPJ" />
          <ExportButton
            filename="clientes.csv"
            rows={filtered.map((item) => ({
              Nome: item.nome,
              CNPJ: item.cnpj ?? "",
              Telefone: item.telefone ?? "",
              Email: item.email ?? "",
              Orcamentos: item._count.orcamentos,
            }))}
          />
        </CardContent>
      </Card>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((cliente) => (
          <Card key={cliente.id}>
            <CardContent className="space-y-3 p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-semibold">{cliente.nome}</h3>
                  <p className="text-sm text-[var(--muted-foreground)]">{cliente.cnpj ?? "-"}</p>
                </div>
                <Link href={`/clientes/${cliente.id}`}>
                  <Button variant="outline" size="sm">
                    Ver detalhes
                  </Button>
                </Link>
              </div>
              <div className="space-y-1 text-sm">
                <p>{cliente.telefone ?? "-"}</p>
                <p>{cliente.email ?? "-"}</p>
                <p>{cliente._count.orcamentos} orçamento(s)</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
