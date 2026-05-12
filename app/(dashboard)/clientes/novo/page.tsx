import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ClienteForm } from "@/components/clientes/ClienteForm";

export default function NovoClientePage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Novo cliente</CardTitle>
      </CardHeader>
      <CardContent>
        <ClienteForm />
      </CardContent>
    </Card>
  );
}
