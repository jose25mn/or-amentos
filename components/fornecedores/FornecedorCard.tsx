import Link from "next/link";
import { Star } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export function FornecedorCard({
  fornecedor,
}: {
  fornecedor: {
    id: string;
    nome: string;
    cnpj: string | null;
    telefone: string | null;
    email: string | null;
    categoria: string | null;
    avaliacao: number | null;
    _count: { compras: number };
  };
}) {
  return (
    <Card>
      <CardContent className="space-y-3 p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-semibold">{fornecedor.nome}</h3>
            <p className="text-sm text-[var(--muted-foreground)]">{fornecedor.categoria ?? "Sem categoria"}</p>
          </div>
          <Link href={`/fornecedores/${fornecedor.id}`}>
            <Button variant="outline" size="sm">
              Editar
            </Button>
          </Link>
        </div>
        <div className="space-y-1 text-sm">
          <p>CNPJ: {fornecedor.cnpj ?? "-"}</p>
          <p>Telefone: {fornecedor.telefone ?? "-"}</p>
          <p>E-mail: {fornecedor.email ?? "-"}</p>
          <p>Total de compras: {fornecedor._count.compras}</p>
        </div>
        <div className="flex gap-1 text-amber-500">
          {Array.from({ length: 5 }).map((_, index) => (
            <Star key={index} className={`h-4 w-4 ${index < (fornecedor.avaliacao ?? 0) ? "fill-current" : ""}`} />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
