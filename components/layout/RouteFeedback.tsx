"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";

export function RouteFeedback() {
  const searchParams = useSearchParams();

  useEffect(() => {
    if (searchParams.get("error") === "forbidden") {
      toast.error("Você não tem permissão para acessar esta área.");
    }
  }, [searchParams]);

  return null;
}
