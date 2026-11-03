"use client";

import { FormaPagamento, StatusCompra } from "@prisma/client";
import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { FornecedorForm } from "@/components/fornecedores/FornecedorForm";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { FieldError, Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { compraStatusLabels, formaPagamentoLabels } from "@/lib/labels";
import { erroDaResposta, formatDateInput, parseNumeroBR } from "@/lib/utils";

type Values = {
  descricao: string;
  fornecedorId: string;
  dataCompra: string;
  prazoEntrega: string;
  status: StatusCompra;
  formaPagamento: FormaPagamento;
  vencimentoBoleto: string;
  pago: boolean;
  valor: string;
  observacoes: string;
};

export function CompraForm({
  fornecedores: fornecedoresIniciais,
  compra,
}: {
  fornecedores: { id: string; nome: string }[];
  compra?: { id: string } & Omit<Values, "valor"> & { valor: number };
}) {
  const router = useRouter();
  const [fornecedores, setFornecedores] = useState(fornecedoresIniciais);
  const [novoFornecedor, setNovoFornecedor] = useState(false);
  const form = useForm<Values>({
    defaultValues: {
      descricao: compra?.descricao ?? "",
      fornecedorId: compra?.fornecedorId ?? "",
      dataCompra: compra?.dataCompra ? formatDateInput(compra.dataCompra) : formatDateInput(new Date()),
      prazoEntrega: compra?.prazoEntrega ? formatDateInput(compra.prazoEntrega) : "",
      status: compra?.status ?? StatusCompra.PENDENTE,
      formaPagamento: compra?.formaPagamento ?? FormaPagamento.BOLETO,
      vencimentoBoleto: compra?.vencimentoBoleto ? formatDateInput(compra.vencimentoBoleto) : "",
      pago: compra?.pago ?? false,
      valor: compra ? compra.valor.toFixed(2).replace(".", ",") : "",
      observacoes: compra?.observacoes ?? "",
    },
  });
  const { register, watch, setValue, formState } = form;
  const formaPagamento = watch("formaPagamento");
  const pago = watch("pago");

  async function onSubmit(values: Values) {
    const response = await fetch(compra ? `/api/compras/${compra.id}` : "/api/compras", {
      method: compra ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...values, valor: parseNumeroBR(values.valor).toFixed(2) }),
    });

    if (!response.ok) {
      toast.error(await erroDaResposta(response, "Não foi possível salvar a compra."));
      return;
    }

    toast.success(compra ? "Compra salva." : "Compra registrada.");
    router.push("/compras");
    router.refresh();
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="grid max-w-4xl gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
      <section className="grid gap-4 rounded-[10px] border bg-[var(--card)] p-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <div className="mb-1.5 flex items-center justify-between">
            <Label htmlFor="fornecedorId" required className="mb-0">
              Fornecedor
            </Label>
            <Button variant="link" size="sm" onClick={() => setNovoFornecedor(true)}>
              <Plus /> Cadastrar fornecedor
            </Button>
          </div>
          <Select id="fornecedorId" aria-invalid={!!formState.errors.fornecedorId} {...register("fornecedorId", { required: "Selecione um fornecedor" })}>
            <option value="">Selecione</option>
            {fornecedores.map((fornecedor) => (
              <option key={fornecedor.id} value={fornecedor.id}>
                {fornecedor.nome}
              </option>
            ))}
          </Select>
          <FieldError message={formState.errors.fornecedorId?.message} />
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="descricao">O que foi comprado</Label>
          <Input id="descricao" placeholder="Ex.: 40 sacos de cimento" {...register("descricao")} />
        </div>
        <div>
          <Label htmlFor="valor" required>
            Valor (R$)
          </Label>
          <Input
            id="valor"
            inputMode="decimal"
            placeholder="0,00"
            className="tabular"
            aria-invalid={!!formState.errors.valor}
            {...register("valor", { validate: (value) => parseNumeroBR(value) > 0 || "Informe um valor maior que zero" })}
          />
          <FieldError message={formState.errors.valor?.message} />
        </div>
        <div>
          <Label htmlFor="dataCompra" required>
            Data da compra
          </Label>
          <Input id="dataCompra" type="date" {...register("dataCompra", { required: "Informe a data" })} />
        </div>
        <div>
          <Label htmlFor="prazoEntrega">Previsão de entrega</Label>
          <Input id="prazoEntrega" type="date" {...register("prazoEntrega")} />
        </div>
        <div>
          <Label htmlFor="status">Entrega</Label>
          <Select id="status" {...register("status")}>
            {Object.values(StatusCompra).map((status) => (
              <option key={status} value={status}>
                {compraStatusLabels[status]}
              </option>
            ))}
          </Select>
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="observacoes">Observações</Label>
          <Textarea id="observacoes" className="min-h-20" {...register("observacoes")} />
        </div>
      </section>

      <aside className="space-y-6">
        <section className="space-y-4 rounded-[10px] border bg-[var(--card)] p-5">
          <h2 className="text-base font-semibold">Pagamento</h2>
          <div>
            <Label htmlFor="formaPagamento">Forma</Label>
            <Select id="formaPagamento" {...register("formaPagamento")}>
              {Object.values(FormaPagamento).map((forma) => (
                <option key={forma} value={forma}>
                  {formaPagamentoLabels[forma]}
                </option>
              ))}
            </Select>
          </div>
          {formaPagamento === FormaPagamento.BOLETO ? (
            <div>
              <Label htmlFor="vencimentoBoleto" required>
                Vencimento do boleto
              </Label>
              <Input
                id="vencimentoBoleto"
                type="date"
                aria-invalid={!!formState.errors.vencimentoBoleto}
                {...register("vencimentoBoleto", {
                  validate: (value) => formaPagamento !== FormaPagamento.BOLETO || !!value || "Informe o vencimento",
                })}
              />
              <FieldError message={formState.errors.vencimentoBoleto?.message} />
            </div>
          ) : null}
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-medium">Já foi pago</span>
            <Switch label="Já foi pago" checked={pago} onCheckedChange={(checked) => setValue("pago", checked)} />
          </div>
        </section>
        <div className="flex flex-col gap-2">
          <Button type="submit" size="lg" disabled={formState.isSubmitting}>
            {formState.isSubmitting ? "Salvando…" : compra ? "Salvar compra" : "Registrar compra"}
          </Button>
          <Button variant="ghost" onClick={() => router.back()}>
            Cancelar
          </Button>
        </div>
      </aside>

      <Dialog open={novoFornecedor} onClose={() => setNovoFornecedor(false)} title="Cadastrar fornecedor">
        <FornecedorForm
          compact
          onSuccess={(criado) => {
            setNovoFornecedor(false);
            if (criado) {
              setFornecedores((lista) => [...lista, criado].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")));
              setValue("fornecedorId", criado.id, { shouldValidate: true });
            }
          }}
        />
      </Dialog>
    </form>
  );
}
