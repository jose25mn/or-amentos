"use client";

import { Printer } from "lucide-react";

import { Button } from "@/components/ui/button";

export function BotaoImprimir() {
  return (
    <Button type="button" onClick={() => window.print()}>
      <Printer className="mr-1.5 h-4 w-4" />
      Imprimir / salvar PDF
    </Button>
  );
}
