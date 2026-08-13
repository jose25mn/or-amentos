"use client";

import { FormaPagamento, StatusCompra } from "@prisma/client";

import { SearchInput } from "@/components/shared/SearchInput";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { formaPagamentoLabels } from "@/lib/data";

type FilterState = {
  search: string;
  status: string;
  formaPagamento: string;
  fornecedorId: string;
  dataInicio: string;
  dataFim: string;
};

export function CompraFilters({
  filters,
  onChange,
  fornecedores,
}: {
  filters: FilterState;
  onChange: (next: FilterState) => void;
  fornecedores: { id: string; nome: string }[];
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
      <SearchInput
        value={filters.search}
        onChange={(search) => onChange({ ...filters, search })}
        placeholder="Buscar por compra ou fornecedor"
      />
      <Select className="h-11 px-3 hover:bg-white/55 dark:hover:bg-white/7" value={filters.status} onChange={(event) => onChange({ ...filters, status: event.target.value })}>
        <option value="">Todos os status</option>
        {Object.values(StatusCompra).map((status) => (
          <option key={status} value={status}>
            {status}
          </option>
        ))}
      </Select>
      <Select className="h-11 px-3 hover:bg-white/55 dark:hover:bg-white/7" value={filters.formaPagamento} onChange={(event) => onChange({ ...filters, formaPagamento: event.target.value })}>
        <option value="">Todas as formas</option>
        {Object.values(FormaPagamento).map((forma) => (
          <option key={forma} value={forma}>
            {formaPagamentoLabels[forma]}
          </option>
        ))}
      </Select>
      <Select className="h-11 px-3 hover:bg-white/55 dark:hover:bg-white/7" value={filters.fornecedorId} onChange={(event) => onChange({ ...filters, fornecedorId: event.target.value })}>
        <option value="">Todos os fornecedores</option>
        {fornecedores.map((fornecedor) => (
          <option key={fornecedor.id} value={fornecedor.id}>
            {fornecedor.nome}
          </option>
        ))}
      </Select>
      <Input className="h-11 px-3 hover:bg-white/55 dark:hover:bg-white/7" type="date" value={filters.dataInicio} onChange={(event) => onChange({ ...filters, dataInicio: event.target.value })} />
      <Input className="h-11 px-3 hover:bg-white/55 dark:hover:bg-white/7" type="date" value={filters.dataFim} onChange={(event) => onChange({ ...filters, dataFim: event.target.value })} />
    </div>
  );
}
