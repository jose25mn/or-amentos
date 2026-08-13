"use client";

import { useState } from "react";

import { AnexosTab, type Anexo } from "@/components/fornecedores/AnexosTab";
import { FornecedorForm } from "@/components/fornecedores/FornecedorForm";
import { DeleteButton } from "@/components/shared/DeleteButton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type FornecedorData = {
  id: string;
  nome: string;
  cnpj: string;
  telefone: string;
  email: string;
  categoria: string;
  prazoMedioDias: number | null;
  avaliacao: number | null;
  observacoes: string;
  ativo: boolean;
};

type Tab = "dados" | "anexos";

export function FornecedorDetailPage({
  fornecedor,
  initialAnexos,
}: {
  fornecedor: FornecedorData;
  initialAnexos: Anexo[];
}) {
  const [activeTab, setActiveTab] = useState<Tab>("dados");
  const [anexos, setAnexos] = useState<Anexo[]>(initialAnexos);

  const tabs: { key: Tab; label: string }[] = [
    { key: "dados", label: "Dados" },
    { key: "anexos", label: `Anexos${anexos.length > 0 ? ` (${anexos.length})` : ""}` },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Editar fornecedor</CardTitle>
        <div className="mt-3 flex gap-1">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={cn(
                "rounded-full px-4 py-1.5 text-sm font-medium transition-all duration-150",
                activeTab === tab.key
                  ? "bg-[color:color-mix(in_srgb,var(--primary)_82%,white_18%)] text-[var(--primary-foreground)] shadow-sm"
                  : "text-[var(--muted-foreground)] hover:bg-white/30 dark:hover:bg-white/8",
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </CardHeader>
      <CardContent>
        {activeTab === "dados" ? (
          <>
            <FornecedorForm fornecedor={fornecedor} />
            <div className="mt-6">
              <DeleteButton
                endpoint={`/api/fornecedores/${fornecedor.id}`}
                label="Fornecedor"
                redirectTo="/fornecedores"
              />
            </div>
          </>
        ) : (
          <AnexosTab
            fornecedorId={fornecedor.id}
            anexos={anexos}
            onAnexosChange={setAnexos}
          />
        )}
      </CardContent>
    </Card>
  );
}
