"use client";

import { FormaPagamento, StatusOrcamento } from "@prisma/client";

import { SearchInput } from "@/components/shared/SearchInput";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { formaPagamentoLabels, orcamentoStatusLabels } from "@/lib/data";

type FilterState = {
  search: string;
  status: string;
  formaPagamento: string;
  clienteId: string;
  dataInicio: string;
  dataFim: string;
};

export function OrcamentoFilters({
  filters,
  onChange,
  clientes,
}: {
  filters: FilterState;
  onChange: (next: FilterState) => void;
  clientes: { id: string; nome: string }[];
}) {
  return (
    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-6">
      <SearchInput value={filters.search} onChange={(search) => onChange({ ...filters, search })} placeholder="Buscar por cliente" />
      <Select value={filters.status} onChange={(event) => onChange({ ...filters, status: event.target.value })}>
        <option value="">Todos os status</option>
        {Object.values(StatusOrcamento).map((status) => (
          <option key={status} value={status}>
            {orcamentoStatusLabels[status]}
          </option>
        ))}
      </Select>
      <Select value={filters.formaPagamento} onChange={(event) => onChange({ ...filters, formaPagamento: event.target.value })}>
        <option value="">Todas as formas</option>
        {Object.values(FormaPagamento).map((forma) => (
          <option key={forma} value={forma}>
            {formaPagamentoLabels[forma]}
          </option>
        ))}
      </Select>
      <Select value={filters.clienteId} onChange={(event) => onChange({ ...filters, clienteId: event.target.value })}>
        <option value="">Todos os clientes</option>
        {clientes.map((cliente) => (
          <option key={cliente.id} value={cliente.id}>
            {cliente.nome}
          </option>
        ))}
      </Select>
      <Input type="date" value={filters.dataInicio} onChange={(event) => onChange({ ...filters, dataInicio: event.target.value })} />
      <Input type="date" value={filters.dataFim} onChange={(event) => onChange({ ...filters, dataFim: event.target.value })} />
    </div>
  );
}
