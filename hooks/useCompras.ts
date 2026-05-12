"use client";

import { useEffect, useState } from "react";

import type { CompraRow } from "@/types";

export function useCompras() {
  const [data, setData] = useState<CompraRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const response = await fetch("/api/compras");
      const json = await response.json();
      setData(json);
      setLoading(false);
    }

    void load();
  }, []);

  return { data, loading, refresh: async () => {
    const response = await fetch("/api/compras");
    setData(await response.json());
  }};
}
