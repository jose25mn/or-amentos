"use client";

import { FormaPagamento, StatusCompra } from "@prisma/client";
import { ArrowLeft, Copy, ExternalLink, Printer, Save, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { chamarApiPedido } from "@/components/pedidos/api";
import { PedidoAcaoDialog } from "@/components/pedidos/PedidoAcaoDialog";
import { PedidoCotacoes } from "@/components/pedidos/PedidoCotacoes";
import { PedidoStatusBadge } from "@/components/pedidos/PedidoStatusBadge";
import { PedidoTimeline } from "@/components/pedidos/PedidoTimeline";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { copiarTexto } from "@/lib/clipboard";
import { formaPagamentoLabels } from "@/lib/labels";
import {
  ACOES_PEDIDO,
  acoesDisponiveis,
  calcularTotaisPedido,
  descontoPorPercentual,
  ROLES_GESTAO_PEDIDO,
  STATUS_EDITAVEIS,
  type AcaoPedido,
} from "@/lib/pedidos/regras";
import { cn, formatCurrency, formatDate, formatDateTime, formatDatetimeLocal } from "@/lib/utils";
import type { PedidoDetalhe as PedidoDetalheType } from "@/types";

type Opcao = { id: string; nome: string };

type DadosCompra = {
  responsavelId: string;
  fornecedorId: string;
  formaPagamento: string;
  faturadoPara: string;
  vencimentoBoleto: string;
  frete: string;
  descontoValor: string;
  observacoesInternas: string;
  precos: Record<string, string>;
};

function numeroParaInput(value: number | null) {
  return value === null ? "" : String(value);
}

function dadosIniciais(pedido: PedidoDetalheType): DadosCompra {
  return {
    responsavelId: pedido.responsavelId ?? "",
    fornecedorId: pedido.fornecedorId ?? "",
    formaPagamento: pedido.formaPagamento ?? "",
    faturadoPara: pedido.faturadoPara ?? "",
    vencimentoBoleto: formatDatetimeLocal(pedido.vencimentoBoleto),
    frete: pedido.frete ? String(pedido.frete) : "",
    descontoValor: pedido.descontoValor ? String(pedido.descontoValor) : "",
    observacoesInternas: pedido.observacoesInternas ?? "",
    precos: Object.fromEntries(pedido.itens.map((item) => [item.id, numeroParaInput(item.valorUnitario)])),
  };
}

const ordemAcoes: AcaoPedido[] = ["iniciar_analise", "iniciar_cotacao", "solicitar_ajuste", "aprovar", "marcar_atendido", "reabrir", "recusar", "cancelar"];

export function PedidoDetalhe({
  pedido,
  fornecedores,
  usuarios,
  role,
}: {
  pedido: PedidoDetalheType;
  fornecedores: Opcao[];
  usuarios: Opcao[];
  role: string;
}) {
  const router = useRouter();
  const inicial = useMemo(() => dadosIniciais(pedido), [pedido]);
  const [origem, setOrigem] = useState(inicial);
  const [base, setBase] = useState(inicial);
  const [dados, setDados] = useState(inicial);
  const [percentualEditando, setPercentualEditando] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [acao, setAcao] = useState<AcaoPedido | null>(null);
  const [excluindo, setExcluindo] = useState(false);
  const [comentario, setComentario] = useState({ texto: "", publico: false, enviando: false });

  // Depois de salvar ou de uma acao, o servidor devolve o pedido atualizado.
  // Mantem o que a pessoa esta digitando se ainda nao foi salvo.
  if (origem !== inicial) {
    setOrigem(inicial);
    setBase(inicial);
    if (JSON.stringify(dados) === JSON.stringify(base)) setDados(inicial);
  }

  const alterado = JSON.stringify(dados) !== JSON.stringify(base);

  const podeGerir = ROLES_GESTAO_PEDIDO.includes(role as never);
  const editavel = podeGerir && STATUS_EDITAVEIS.includes(pedido.status);
  const acoes = ordemAcoes.filter((item) => acoesDisponiveis(pedido.status, role).includes(item));

  const totais = calcularTotaisPedido({
    itens: pedido.itens.map((item) => ({ quantidade: item.quantidade, valorUnitario: dados.precos[item.id] })),
    frete: dados.frete,
    descontoValor: dados.descontoValor,
  });

  function atualizar<K extends keyof DadosCompra>(campo: K, valor: DadosCompra[K]) {
    setDados((state) => ({ ...state, [campo]: valor }));
  }

  async function salvar() {
    setSalvando(true);
    const result = await chamarApiPedido(`/api/pedidos/${pedido.id}`, "PATCH", {
      responsavelId: dados.responsavelId,
      fornecedorId: dados.fornecedorId,
      formaPagamento: dados.formaPagamento,
      faturadoPara: dados.faturadoPara,
      vencimentoBoleto: dados.vencimentoBoleto,
      frete: dados.frete,
      descontoValor: dados.descontoValor,
      observacoesInternas: dados.observacoesInternas,
      itens: editavel ? pedido.itens.map((item) => ({ id: item.id, valorUnitario: dados.precos[item.id] })) : [],
    });
    setSalvando(false);
    if (result) {
      toast.success("Pedido salvo.");
      setBase(dados);
      router.refresh();
    }
  }

  async function comentar() {
    setComentario((state) => ({ ...state, enviando: true }));
    const result = await chamarApiPedido(`/api/pedidos/${pedido.id}/acoes`, "POST", { acao: "comentar", comentario: comentario.texto, publico: comentario.publico });
    setComentario((state) => ({ ...state, enviando: false, ...(result ? { texto: "" } : {}) }));
    if (result) router.refresh();
  }

  async function excluir() {
    const result = await chamarApiPedido(`/api/pedidos/${pedido.id}`, "DELETE");
    if (result) {
      toast.success("Pedido excluído.");
      router.push("/pedidos");
      router.refresh();
    }
  }

  async function copiarAcompanhamento() {
    const url = `${window.location.origin}/acompanhar/${pedido.tokenAcompanhamento}`;
    if (await copiarTexto(url)) toast.success("Link de acompanhamento copiado. Envie para o solicitante, se precisar.");
    else toast.info(`Copie o link: ${url}`, { duration: 15000 });
  }

  return (
    <div className="space-y-4">
      <Card className="hover:translate-y-0">
        <CardContent className="flex flex-col gap-4 p-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3">
            <Link href="/pedidos" title="Voltar para a lista">
              <Button type="button" variant="ghost" size="icon">
                <ArrowLeft className="h-4 w-4" />
              </Button>
            </Link>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-semibold">Pedido {pedido.codigo}</h1>
                <PedidoStatusBadge status={pedido.status} className="px-3 py-1 text-sm" />
              </div>
              <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                Recebido em {formatDateTime(pedido.criadoEm)}
                {pedido.linkNome ? ` pelo link "${pedido.linkNome}"` : " pelo formulário geral"}
                {pedido.decididoPorNome && pedido.decididoEm ? ` · decidido por ${pedido.decididoPorNome} em ${formatDate(pedido.decididoEm)}` : ""}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <a href={`/imprimir/pedido/${pedido.id}`} target="_blank" rel="noreferrer">
              <Button type="button" variant="outline" size="sm">
                <Printer className="mr-1.5 h-4 w-4" />
                Imprimir
              </Button>
            </a>
            <Button type="button" variant="outline" size="sm" onClick={() => void copiarAcompanhamento()}>
              <Copy className="mr-1.5 h-4 w-4" />
              Link do solicitante
            </Button>
            {role === "ADMIN" ? (
              <Button type="button" variant="ghost" size="sm" onClick={() => setExcluindo(true)} title="Excluir pedido">
                <Trash2 className="h-4 w-4" />
              </Button>
            ) : null}
          </div>
        </CardContent>
        {acoes.length ? (
          <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border)]/70 px-5 py-4">
            {acoes.map((item) => (
              <Button
                key={item}
                type="button"
                size="sm"
                variant={item === "aprovar" ? "default" : item === "recusar" || item === "cancelar" ? "destructive" : "outline"}
                disabled={alterado}
                onClick={() => setAcao(item)}
              >
                {ACOES_PEDIDO[item].label}
              </Button>
            ))}
            {alterado ? <span className="text-xs text-amber-700 dark:text-amber-300">Salve as alterações antes de mudar o status.</span> : null}
          </div>
        ) : null}
      </Card>

      {pedido.motivoDecisao && (pedido.status === "RECUSADO" || pedido.status === "CANCELADO" || pedido.status === "AJUSTE_SOLICITADO") ? (
        <div className="rounded-[22px] border border-orange-200 bg-orange-50 px-4 py-3 text-sm text-orange-950 dark:border-orange-400/20 dark:bg-orange-500/10 dark:text-orange-100">
          <span className="font-medium">{pedido.status === "AJUSTE_SOLICITADO" ? "Ajuste pedido ao solicitante: " : "Motivo: "}</span>
          {pedido.motivoDecisao}
        </div>
      ) : null}

      <div className="grid gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-4">
          <Card className="hover:translate-y-0">
            <CardHeader>
              <CardTitle>Itens e valores</CardTitle>
              {editavel ? <p className="mt-1 text-sm text-[var(--muted-foreground)]">Preencha os valores direto aqui ou use uma cotação.</p> : null}
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[36rem] text-sm">
                  <thead className="text-left text-[11px] uppercase tracking-[0.14em] text-[var(--muted-foreground)]">
                    <tr>
                      <th className="py-2 pr-2">Item</th>
                      <th className="py-2 pr-2">Qtde.</th>
                      <th className="py-2 pr-2">Unid.</th>
                      <th className="py-2 pr-2">Descrição</th>
                      <th className="w-36 py-2 pr-2">Valor unit.</th>
                      <th className="py-2 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pedido.itens.map((item, index) => {
                      const valor = Number((dados.precos[item.id] ?? "").replace(",", "."));
                      const temValor = dados.precos[item.id]?.trim() && Number.isFinite(valor);
                      return (
                        <tr key={item.id} className="border-t border-[var(--border)]/60">
                          <td className="py-2 pr-2">{index + 1}</td>
                          <td className="py-2 pr-2">{item.quantidade}</td>
                          <td className="py-2 pr-2">{item.unidade}</td>
                          <td className="py-2 pr-2">{item.descricao}</td>
                          <td className="py-2 pr-2">
                            {editavel ? (
                              <Input
                                className="h-10"
                                inputMode="decimal"
                                placeholder="0,00"
                                aria-label={`Valor unitário de ${item.descricao}`}
                                value={dados.precos[item.id] ?? ""}
                                onChange={(event) => atualizar("precos", { ...dados.precos, [item.id]: event.target.value })}
                              />
                            ) : item.valorUnitario === null ? (
                              "-"
                            ) : (
                              formatCurrency(item.valorUnitario)
                            )}
                          </td>
                          <td className="py-2 text-right">{temValor ? formatCurrency(valor * item.quantidade) : "-"}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-4">
                  <div>
                    <Label>Fornecedor</Label>
                    <Select disabled={!editavel} value={dados.fornecedorId} onChange={(event) => atualizar("fornecedorId", event.target.value)}>
                      <option value="">Selecione</option>
                      {fornecedores.map((fornecedor) => (
                        <option key={fornecedor.id} value={fornecedor.id}>
                          {fornecedor.nome}
                        </option>
                      ))}
                    </Select>
                    {pedido.fornecedorSugerido ? <p className="mt-1 text-xs text-[var(--muted-foreground)]">Sugerido pelo solicitante: {pedido.fornecedorSugerido}</p> : null}
                  </div>
                  <div>
                    <Label>Forma de pagamento</Label>
                    <Select disabled={!editavel} value={dados.formaPagamento} onChange={(event) => atualizar("formaPagamento", event.target.value)}>
                      <option value="">Selecione</option>
                      {Object.values(FormaPagamento).map((forma) => (
                        <option key={forma} value={forma}>
                          {formaPagamentoLabels[forma]}
                        </option>
                      ))}
                    </Select>
                  </div>
                  {dados.formaPagamento === FormaPagamento.FATURADO ? (
                    <div>
                      <Label required>Faturado para</Label>
                      <Input disabled={!editavel} value={dados.faturadoPara} maxLength={160} onChange={(event) => atualizar("faturadoPara", event.target.value)} />
                    </div>
                  ) : null}
                  {dados.formaPagamento === FormaPagamento.BOLETO ? (
                    <div>
                      <Label required>Vencimento do boleto</Label>
                      <Input disabled={!editavel} type="date" value={dados.vencimentoBoleto} onChange={(event) => atualizar("vencimentoBoleto", event.target.value)} />
                    </div>
                  ) : null}
                </div>

                <div className="space-y-2 rounded-[22px] bg-slate-100/70 p-4 text-sm dark:bg-white/5">
                  <Linha label="Valor total bruto" valor={formatCurrency(totais.bruto)} />
                  <div className="grid grid-cols-[1fr_5.5rem_7rem] items-center gap-2">
                    <span className="text-[var(--muted-foreground)]">Desconto</span>
                    <div className="relative">
                      <Input
                        className="h-9 pr-6"
                        inputMode="decimal"
                        aria-label="Percentual de desconto"
                        disabled={!editavel}
                        value={percentualEditando ?? String(totais.descontoPercentual)}
                        onFocus={() => setPercentualEditando(String(totais.descontoPercentual))}
                        onBlur={() => setPercentualEditando(null)}
                        onChange={(event) => {
                          setPercentualEditando(event.target.value);
                          const percentual = Number(event.target.value.replace(",", "."));
                          if (Number.isFinite(percentual)) atualizar("descontoValor", String(descontoPorPercentual(totais.bruto, percentual)));
                        }}
                      />
                      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-[var(--muted-foreground)]">%</span>
                    </div>
                    <Input
                      className="h-9"
                      inputMode="decimal"
                      placeholder="0,00"
                      aria-label="Valor do desconto"
                      disabled={!editavel}
                      value={dados.descontoValor}
                      onChange={(event) => atualizar("descontoValor", event.target.value)}
                    />
                  </div>
                  <div className="grid grid-cols-[1fr_7rem] items-center gap-2">
                    <span className="text-[var(--muted-foreground)]">Frete</span>
                    <Input className="h-9" inputMode="decimal" placeholder="0,00" aria-label="Frete" disabled={!editavel} value={dados.frete} onChange={(event) => atualizar("frete", event.target.value)} />
                  </div>
                  <div className="border-t border-[var(--border)] pt-2">
                    <Linha label="Valor total líquido" valor={formatCurrency(totais.liquido)} destaque />
                  </div>
                  {totais.desconto > totais.bruto ? <p className="text-xs text-red-500">O desconto é maior que o valor bruto.</p> : null}
                  {!totais.precificado ? <p className="text-xs text-[var(--muted-foreground)]">Faltam valores em alguns itens.</p> : null}
                </div>
              </div>
            </CardContent>
          </Card>

          <PedidoCotacoes pedido={pedido} fornecedores={fornecedores} podeEditar={editavel} onChange={() => router.refresh()} />

          {pedido.compraGerada ? <CompraGeradaCard compra={pedido.compraGerada} /> : null}
        </div>

        <div className="min-w-0 space-y-4">
          <Card className="hover:translate-y-0">
            <CardHeader>
              <CardTitle>Solicitante</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <Info label="Nome" valor={pedido.solicitanteNome} />
              <Info label="Setor" valor={pedido.setor} />
              <Info label="E-mail" valor={pedido.solicitanteEmail} />
              <Info label="Telefone" valor={pedido.solicitanteTelefone} />
              <Info label="Data do pedido" valor={formatDate(pedido.dataPedido)} />
              <Info label="Prazo p/ retirada / entrega" valor={pedido.prazoEntrega ? formatDate(pedido.prazoEntrega) : null} />
              <Info label="Motivo" valor={pedido.motivo} />
              <Info label="Observações" valor={pedido.observacoesSolicitante} />
            </CardContent>
          </Card>

          <Card className="hover:translate-y-0">
            <CardHeader>
              <CardTitle>Controle interno</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Responsável</Label>
                <Select disabled={!podeGerir} value={dados.responsavelId} onChange={(event) => atualizar("responsavelId", event.target.value)}>
                  <option value="">Ninguém</option>
                  {usuarios.map((usuario) => (
                    <option key={usuario.id} value={usuario.id}>
                      {usuario.nome}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label>Observações internas</Label>
                <Textarea
                  className="min-h-24"
                  disabled={!podeGerir}
                  value={dados.observacoesInternas}
                  placeholder="Não aparece para o solicitante"
                  onChange={(event) => atualizar("observacoesInternas", event.target.value)}
                />
              </div>
            </CardContent>
          </Card>

          <Card className="hover:translate-y-0">
            <CardHeader>
              <CardTitle>Histórico</CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              {podeGerir ? (
                <div className="space-y-2">
                  <Textarea
                    className="min-h-20"
                    placeholder="Escreva um comentário"
                    value={comentario.texto}
                    maxLength={1500}
                    onChange={(event) => setComentario((state) => ({ ...state, texto: event.target.value }))}
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="flex items-center gap-2 text-xs text-[var(--muted-foreground)]">
                      <input type="checkbox" checked={comentario.publico} onChange={(event) => setComentario((state) => ({ ...state, publico: event.target.checked }))} />
                      Visível para o solicitante
                    </label>
                    <Button type="button" size="sm" variant="outline" disabled={!comentario.texto.trim() || comentario.enviando} onClick={() => void comentar()}>
                      Comentar
                    </Button>
                  </div>
                </div>
              ) : null}
              <PedidoTimeline eventos={pedido.eventos} mostrarVisibilidade />
            </CardContent>
          </Card>
        </div>
      </div>

      {podeGerir && alterado ? (
        <div className="sticky bottom-4 z-30 flex justify-end">
          <div className="flex items-center gap-3 rounded-full border border-[var(--border)] bg-[var(--card)] px-4 py-2 shadow-xl">
            <span className="text-sm">Alterações não salvas</span>
            <Button type="button" size="sm" variant="ghost" onClick={() => setDados(base)}>
              Descartar
            </Button>
            <Button type="button" size="sm" disabled={salvando} onClick={() => void salvar()}>
              <Save className="mr-1.5 h-4 w-4" />
              {salvando ? "Salvando..." : "Salvar"}
            </Button>
          </div>
        </div>
      ) : null}

      {acao ? (
        <PedidoAcaoDialog
          pedido={pedido}
          acao={acao}
          totalLiquido={totais.liquido}
          onClose={() => setAcao(null)}
          onDone={() => {
            setAcao(null);
            toast.success("Pedido atualizado.");
            router.refresh();
          }}
        />
      ) : null}

      <ConfirmDialog
        open={excluindo}
        onClose={() => setExcluindo(false)}
        title={`Excluir pedido ${pedido.codigo}`}
        description="O pedido, as cotações e o histórico serão apagados. Uma compra já gerada continua existindo."
        onConfirm={() => void excluir()}
      />
    </div>
  );
}

function CompraGeradaCard({ compra }: { compra: NonNullable<PedidoDetalheType["compraGerada"]> }) {
  const recebida = compra.status === StatusCompra.CHEGOU;
  return (
    <Card className="hover:translate-y-0">
      <CardHeader className="flex flex-row items-center justify-between gap-3">
        <CardTitle>Compra gerada</CardTitle>
        <Link href={`/compras/${compra.id}`}>
          <Button type="button" variant="outline" size="sm">
            <ExternalLink className="mr-1.5 h-4 w-4" />
            Abrir compra
          </Button>
        </Link>
      </CardHeader>
      <CardContent className="grid gap-3 text-sm sm:grid-cols-2">
        <Info label="Compra" valor={compra.nome} />
        <Info label="Valor" valor={formatCurrency(compra.valor)} />
        <Info label="Status" valor={compra.status === StatusCompra.CHEGOU ? "Chegou" : compra.status === StatusCompra.PAGO ? "Pago" : compra.status === StatusCompra.CANCELADO ? "Cancelado" : "Pendente"} />
        <Info label="Data do recebimento" valor={compra.recebidoEm ? formatDateTime(compra.recebidoEm) : null} />
        <Info label="NF" valor={compra.notaFiscal} />
        <Info label="Inspecionado por" valor={compra.recebidoPor} />
        {recebida ? (
          <div className="sm:col-span-2">
            <span
              className={cn(
                "inline-flex rounded-full px-2.5 py-1 text-xs font-semibold",
                compra.recebimentoOk ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200" : "bg-red-100 text-red-800 dark:bg-red-950/50 dark:text-red-200",
              )}
            >
              Inspeção {compra.recebimentoOk ? "aprovada" : `reprovada${compra.numeroRnc ? ` · RNC ${compra.numeroRnc}` : ""}`}
            </span>
          </div>
        ) : (
          <p className="text-[var(--muted-foreground)] sm:col-span-2">Registre o recebimento e a inspeção na tela de Compras; o pedido é concluído automaticamente.</p>
        )}
      </CardContent>
    </Card>
  );
}

function Linha({ label, valor, destaque }: { label: string; valor: string; destaque?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className={destaque ? "font-semibold" : "text-[var(--muted-foreground)]"}>{label}</span>
      <span className={destaque ? "text-lg font-semibold" : ""}>{valor}</span>
    </div>
  );
}

function Info({ label, valor }: { label: string; valor: string | null }) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wide text-[var(--muted-foreground)]">{label}</p>
      <p className="mt-0.5 whitespace-pre-line">{valor || "-"}</p>
    </div>
  );
}
