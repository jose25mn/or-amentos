"use client";

import { useEffect, useState } from "react";

import type { OrcamentoRow } from "@/types";

export function useOrcamentos() {
  const [data, setData] = useState<OrcamentoRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const response = await fetch("/api/orcamentos");
      const json = await response.json();
      setData(json);
      setLoading(false);
    }

    void load();
  }, []);

  return { data, loading, refresh: async () => {
    const response = await fetch("/api/orcamentos");
    setData(await response.json());
  }};
}
