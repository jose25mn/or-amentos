import { OrcamentoForm } from "@/components/orcamentos/OrcamentoForm";
import { getBaseLookups } from "@/lib/data";

export default async function NovoOrcamentoPage() {
  const { clientes, usuarios } = await getBaseLookups();
  return <OrcamentoForm clientes={clientes} usuarios={usuarios.map((item) => ({ id: item.id, nome: item.nome }))} />;
}
