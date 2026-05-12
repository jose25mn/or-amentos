"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { FormaPagamento, StatusOrcamento } from "@prisma/client";
import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { ClienteForm } from "@/components/clientes/ClienteForm";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { formaPagamentoLabels, orcamentoStatusLabels } from "@/lib/data";
import { parseCurrencyInput } from "@/lib/utils";
import { orcamentoSchema, type OrcamentoInput } from "@/lib/validations/orcamento";

export function OrcamentoForm({
  clientes,
  usuarios,
  orcamento,
}: {
  clientes: { id: string; nome: string }[];
  usuarios: { id: string; nome: string }[];
  orcamento?: Partial<OrcamentoInput> & { id: string };
}) {
  const router = useRouter();
  const [openCliente, setOpenCliente] = useState(false);
  const form = useForm<OrcamentoInput>({
    resolver: zodResolver(orcamentoSchema) as never,
    mode: "onChange",
    defaultValues: {
      clienteId: orcamento?.clienteId ?? "",
      valor: orcamento?.valor ?? "",
      formaPagamento: orcamento?.formaPagamento ?? FormaPagamento.PIX,
      temGarantia: orcamento?.temGarantia ?? false,
      prazoGarantiaDias: orcamento?.prazoGarantiaDias ?? null,
      prazoIniciarDias: orcamento?.prazoIniciarDias ?? null,
      prazoEntregarDias: orcamento?.prazoEntregarDias ?? null,
      oQueEstaIncluso: orcamento?.oQueEstaIncluso ?? "",
      status: orcamento?.status ?? StatusOrcamento.EM_ANALISE,
      aprovadoPorId: orcamento?.aprovadoPorId ?? "",
      observacoes: orcamento?.observacoes ?? "",
    },
  });

  const temGarantia = form.watch("temGarantia");
  const status = form.watch("status");
  const precisaAprovador = useMemo(
    () =>
      status === StatusOrcamento.APROVADO ||
      status === StatusOrcamento.EM_EXECUCAO ||
      status === StatusOrcamento.CONCLUIDO,
    [status],
  );

  async function onSubmit(values: OrcamentoInput) {
    const response = await fetch(orcamento ? `/api/orcamentos/${orcamento.id}` : "/api/orcamentos", {
      method: orcamento ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });

    if (!response.ok) {
      toast.error("Não foi possível salvar o orçamento.");
      return;
    }

    toast.success(orcamento ? "Orçamento atualizado." : "Orçamento criado.");
    router.push("/orcamentos");
    router.refresh();
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{orcamento ? "Editar orçamento" : "Novo orçamento"}</CardTitle>
      </CardHeader>
      <CardContent>
        <form className="grid gap-4 md:grid-cols-2" onSubmit={form.handleSubmit(onSubmit)}>
          <div className="md:col-span-2">
            <div className="mb-1.5 flex items-center justify-between">
              <Label required>Cliente</Label>
              <Button type="button" variant="outline" size="sm" onClick={() => setOpenCliente(true)}>
                <Plus className="mr-1 h-4 w-4" />
                Novo cliente
              </Button>
            </div>
            <Select {...form.register("clienteId")}>
              <option value="">Selecione</option>
              {clientes.map((cliente) => (
                <option key={cliente.id} value={cliente.id}>
                  {cliente.nome}
                </option>
              ))}
            </Select>
            <Error message={form.formState.errors.clienteId?.message} />
          </div>
          <div>
            <Label required>Valor</Label>
            <Input value={form.watch("valor")} onChange={(event) => form.setValue("valor", parseCurrencyInput(event.target.value) as OrcamentoInput["valor"], { shouldValidate: true })} />
          </div>
          <div>
            <Label required>Forma de pagamento</Label>
            <Select {...form.register("formaPagamento")}>
              {Object.values(FormaPagamento).map((forma) => (
                <option key={forma} value={forma}>
                  {formaPagamentoLabels[forma]}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label>Tem garantia</Label>
            <div className="pt-2">
              <Switch checked={temGarantia} onCheckedChange={(checked) => form.setValue("temGarantia", checked as OrcamentoInput["temGarantia"], { shouldValidate: true })} />
            </div>
          </div>
          {temGarantia ? (
            <div>
              <Label required>Prazo de garantia (dias)</Label>
              <Input type="number" {...form.register("prazoGarantiaDias", { valueAsNumber: true })} />
              <Error message={form.formState.errors.prazoGarantiaDias?.message} />
            </div>
          ) : null}
          <div>
            <Label>Prazo para iniciar (dias)</Label>
            <Input type="number" {...form.register("prazoIniciarDias", { valueAsNumber: true })} />
          </div>
          <div>
            <Label>Prazo para entregar (dias)</Label>
            <Input type="number" {...form.register("prazoEntregarDias", { valueAsNumber: true })} />
          </div>
          <div className="md:col-span-2">
            <Label>O que está incluso</Label>
            <Textarea {...form.register("oQueEstaIncluso")} />
            <p className="mt-1 text-xs text-[var(--muted-foreground)]">{(form.watch("oQueEstaIncluso") ?? "").length}/1500</p>
          </div>
          <div>
            <Label required>Status</Label>
            <Select {...form.register("status")}>
              {Object.values(StatusOrcamento).map((option) => (
                <option key={option} value={option}>
                  {orcamentoStatusLabels[option]}
                </option>
              ))}
            </Select>
          </div>
          {precisaAprovador ? (
            <div>
              <Label required>Aprovado por</Label>
              <Select {...form.register("aprovadoPorId")}>
                <option value="">Selecione</option>
                {usuarios.map((usuario) => (
                  <option key={usuario.id} value={usuario.id}>
                    {usuario.nome}
                  </option>
                ))}
              </Select>
              <Error message={form.formState.errors.aprovadoPorId?.message} />
            </div>
          ) : null}
          <div className="md:col-span-2">
            <Label>Observações</Label>
            <Textarea {...form.register("observacoes")} />
          </div>
          <div className="md:col-span-2 flex justify-end">
            <Button type="submit" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting ? "Salvando..." : "Salvar orçamento"}
            </Button>
          </div>
        </form>
      </CardContent>
      <Dialog open={openCliente} onClose={() => setOpenCliente(false)} title="Novo cliente">
        <ClienteForm
          compact
          onSuccess={() => {
            setOpenCliente(false);
            router.refresh();
            toast.success("Cliente criado.");
          }}
        />
      </Dialog>
    </Card>
  );
}

function Error({ message }: { message?: string }) {
  return message ? <p className="mt-1 text-xs text-red-500">{message}</p> : null;
}
