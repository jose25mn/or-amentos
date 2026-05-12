import { notFound } from "next/navigation";

import { FornecedorForm } from "@/components/fornecedores/FornecedorForm";
import { DeleteButton } from "@/components/shared/DeleteButton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { prisma } from "@/lib/prisma";

export default async function FornecedorDetalhePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const fornecedor = await prisma.fornecedor.findUnique({ where: { id } });
  if (!fornecedor) notFound();

  return (
    <Card>
      <CardHeader>
        <CardTitle>Editar fornecedor</CardTitle>
      </CardHeader>
      <CardContent>
        <FornecedorForm
          fornecedor={{
            id: fornecedor.id,
            nome: fornecedor.nome,
            cnpj: fornecedor.cnpj ?? "",
            telefone: fornecedor.telefone ?? "",
            email: fornecedor.email ?? "",
            categoria: fornecedor.categoria ?? "",
            prazoMedioDias: fornecedor.prazoMedioDias,
            avaliacao: fornecedor.avaliacao,
            observacoes: fornecedor.observacoes ?? "",
            ativo: fornecedor.ativo,
          }}
        />
        <div className="mt-6">
          <DeleteButton endpoint={`/api/fornecedores/${fornecedor.id}`} label="Fornecedor" redirectTo="/fornecedores" />
        </div>
      </CardContent>
    </Card>
  );
}
