"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import { FornecedorCard } from "@/components/fornecedores/FornecedorCard";
import { ExportButton } from "@/components/shared/ExportButton";
import { SearchInput } from "@/components/shared/SearchInput";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import type { FornecedorWithCount } from "@/types";

export function FornecedoresPage({ fornecedores }: { fornecedores: FornecedorWithCount[] }) {
  const [search, setSearch] = useState("");
  const [categoria, setCategoria] = useState("");

  const filtered = useMemo(
    () =>
      fornecedores.filter((fornecedor) => {
        if (
          search &&
          !`${fornecedor.nome} ${fornecedor.cnpj ?? ""}`.toLowerCase().includes(search.toLowerCase())
        ) {
          return false;
        }
        if (categoria && fornecedor.categoria !== categoria) return false;
        return true;
      }),
    [categoria, fornecedores, search],
  );

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Link href="/fornecedores/novo">
          <Button>Novo fornecedor</Button>
        </Link>
      </div>
      <Card>
        <CardContent className="flex flex-col gap-3 p-4 lg:flex-row">
          <SearchInput value={search} onChange={setSearch} placeholder="Buscar por nome ou CNPJ" />
          <Select value={categoria} onChange={(event) => setCategoria(event.target.value)}>
            <option value="">Todas as categorias</option>
            {["Materiais", "Serviços", "Equipamentos", "Tecnologia", "Outros"].map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </Select>
          <ExportButton
            filename="fornecedores.csv"
            rows={filtered.map((item) => ({
              Nome: item.nome,
              CNPJ: item.cnpj ?? "",
              Categoria: item.categoria ?? "",
              Telefone: item.telefone ?? "",
              Email: item.email ?? "",
              Compras: item._count.compras,
            }))}
          />
        </CardContent>
      </Card>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((fornecedor) => (
          <FornecedorCard key={fornecedor.id} fornecedor={fornecedor} />
        ))}
      </div>
    </div>
  );
}
