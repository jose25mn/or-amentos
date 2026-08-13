"use client";

import { PrioridadeManutencao, StatusManutencao } from "@prisma/client";

import { SearchInput } from "@/components/shared/SearchInput";
import { Select } from "@/components/ui/select";
import { manutencaoStatusLabels, prioridadeManutencaoLabels } from "@/lib/data";

export function ManutencaoFilters({
  filters,
  onChange,
}: {
  filters: {
    search: string;
    status: string;
    prioridade: string;
  };
  onChange: (value: { search: string; status: string; prioridade: string }) => void;
}) {
  return (
    <div className="grid gap-3 md:grid-cols-3">
      <SearchInput value={filters.search} onChange={(search) => onChange({ ...filters, search })} placeholder="Buscar manutencao ou equipamento" />
      <Select value={filters.status} onChange={(event) => onChange({ ...filters, status: event.target.value })}>
        <option value="">Todos os status</option>
        {Object.values(StatusManutencao).map((status) => (
          <option key={status} value={status}>
            {manutencaoStatusLabels[status]}
          </option>
        ))}
      </Select>
      <Select value={filters.prioridade} onChange={(event) => onChange({ ...filters, prioridade: event.target.value })}>
        <option value="">Todas as prioridades</option>
        {Object.values(PrioridadeManutencao).map((prioridade) => (
          <option key={prioridade} value={prioridade}>
            {prioridadeManutencaoLabels[prioridade]}
          </option>
        ))}
      </Select>
    </div>
  );
}
