"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { FormaPagamento, StatusCompra } from "@prisma/client";
import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { FornecedorForm } from "@/components/fornecedores/FornecedorForm";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { formaPagamentoLabels } from "@/lib/data";
import { formatDatetimeLocal, parseCurrencyInput } from "@/lib/utils";
import { compraSchema, type CompraInput } from "@/lib/validations/compra";

export function CompraForm({
  fornecedores,
  compra,
}: {
  fornecedores: { id: string; nome: string }[];
  compra?: Partial<CompraInput> & { id: string };
}) {
  const router = useRouter();
  const [openFornecedor, setOpenFornecedor] = useState(false);
  const form = useForm<CompraInput>({
    resolver: zodResolver(compraSchema) as never,
    mode: "onChange",
    defaultValues: {
      fornecedorId: compra?.fornecedorId ?? "",
      dataCompra: compra?.dataCompra ? formatDatetimeLocal(compra.dataCompra) : formatDatetimeLocal(new Date()),
      prazoEntrega: compra?.prazoEntrega ? formatDatetimeLocal(compra.prazoEntrega) : "",
      status: compra?.status ?? StatusCompra.PENDENTE,
      formaPagamento: compra?.formaPagamento ?? FormaPagamento.PIX,
      vencimentoBoleto: compra?.vencimentoBoleto ? formatDatetimeLocal(compra.vencimentoBoleto) : "",
      valor: compra?.valor ?? "",
      observacoes: compra?.observacoes ?? "",
    },
  });

  const formaPagamento = form.watch("formaPagamento");

  async function onSubmit(values: CompraInput) {
    const response = await fetch(compra ? `/api/compras/${compra.id}` : "/api/compras", {
      method: compra ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });

    if (!response.ok) {
      toast.error("Não foi possível salvar a compra.");
      return;
    }

    toast.success(compra ? "Compra atualizada." : "Compra criada.");
    router.push("/compras");
    router.refresh();
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{compra ? "Editar compra" : "Nova compra"}</CardTitle>
      </CardHeader>
      <CardContent>
        <form className="grid gap-4 md:grid-cols-2" onSubmit={form.handleSubmit(onSubmit)}>
          <div className="md:col-span-2">
            <div className="mb-1.5 flex items-center justify-between">
              <Label required>Fornecedor</Label>
              <Button type="button" variant="outline" size="sm" onClick={() => setOpenFornecedor(true)}>
                <Plus className="mr-1 h-4 w-4" />
                Novo fornecedor
              </Button>
            </div>
            <Select {...form.register("fornecedorId")}>
              <option value="">Selecione</option>
              {fornecedores.map((fornecedor) => (
                <option key={fornecedor.id} value={fornecedor.id}>
                  {fornecedor.nome}
                </option>
              ))}
            </Select>
            <Error message={form.formState.errors.fornecedorId?.message} />
          </div>
          <div>
            <Label required>Data da compra</Label>
            <Input type="date" {...form.register("dataCompra")} />
            <Error message={form.formState.errors.dataCompra?.message} />
          </div>
          <div>
            <Label>Prazo de entrega</Label>
            <Input type="date" {...form.register("prazoEntrega")} />
          </div>
          <div>
            <Label required>Status</Label>
            <Select {...form.register("status")}>
              {Object.values(StatusCompra).map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </Select>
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
          {formaPagamento === FormaPagamento.BOLETO ? (
            <div>
              <Label required>Vencimento do boleto</Label>
              <Input type="date" {...form.register("vencimentoBoleto")} />
              <Error message={form.formState.errors.vencimentoBoleto?.message} />
            </div>
          ) : null}
          <div>
            <Label required>Valor</Label>
            <Input
              inputMode="numeric"
              value={form.watch("valor")}
              onChange={(event) => form.setValue("valor", parseCurrencyInput(event.target.value) as CompraInput["valor"], { shouldValidate: true })}
              placeholder="0,00"
            />
            <Error message={form.formState.errors.valor?.message} />
          </div>
          <div className="md:col-span-2">
            <Label>Observações</Label>
            <Textarea {...form.register("observacoes")} />
          </div>
          <div className="md:col-span-2 flex justify-end">
            <Button type="submit" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting ? "Salvando..." : "Salvar compra"}
            </Button>
          </div>
        </form>
      </CardContent>
      <Dialog open={openFornecedor} onClose={() => setOpenFornecedor(false)} title="Novo fornecedor">
        <FornecedorForm
          compact
          onSuccess={() => {
            setOpenFornecedor(false);
            router.refresh();
            toast.success("Fornecedor criado.");
          }}
        />
      </Dialog>
    </Card>
  );
}

function Error({ message }: { message?: string }) {
  return message ? <p className="mt-1 text-xs text-red-500">{message}</p> : null;
}
