import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FornecedorForm } from "@/components/fornecedores/FornecedorForm";

export default function NovoFornecedorPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Novo fornecedor</CardTitle>
      </CardHeader>
      <CardContent>
        <FornecedorForm />
      </CardContent>
    </Card>
  );
}
