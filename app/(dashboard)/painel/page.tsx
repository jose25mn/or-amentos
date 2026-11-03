import { Check, Plus } from "lucide-react";
import Link from "next/link";

import { GraficoMeses } from "@/components/dashboard/GraficoMeses";
import { PageHeader } from "@/components/layout/PageHeader";
import { buttonClasses } from "@/components/ui/button";
import { getDashboardData } from "@/lib/data";
import { numeroDoc } from "@/lib/labels";
import { prisma } from "@/lib/prisma";
import { contextoDaPagina, pode } from "@/lib/tenant";
import { cn, formatCurrency, formatDate, formatDateLong } from "@/lib/utils";

export const metadata = { title: "Painel" };

export default async function PainelPage() {
  const ctx = await contextoDaPagina();
  const verCompras = pode(ctx.role, "compras");
  const verOrcamentos = pode(ctx.role, "orcamentos");
  const [dados, empresa] = await Promise.all([
    getDashboardData(ctx.empresaId, { compras: verCompras, orcamentos: verOrcamentos }),
    prisma.empresa.findUniqueOrThrow({
      where: { id: ctx.empresaId },
      select: { logoUrl: true, telefone: true, _count: { select: { clientes: true, orcamentos: true, compras: true } } },
    }),
  ]);
  const { kpis } = dados;
  const primeiroNome = ctx.nome.split(" ")[0];

  const passos = [
    { feito: !!(empresa.logoUrl || empresa.telefone), texto: "Coloque a logo e o contato da empresa", href: "/configuracoes", so: ctx.role === "ADMIN" },
    { feito: empresa._count.clientes > 0, texto: "Cadastre um cliente", href: "/clientes/novo", so: pode(ctx.role, "orcamentos", "escrever") },
    { feito: empresa._count.orcamentos > 0, texto: "Monte e envie o primeiro orçamento", href: "/orcamentos/novo", so: pode(ctx.role, "orcamentos", "escrever") },
    { feito: empresa._count.compras > 0, texto: "Registre uma compra com boleto", href: "/compras/nova", so: pode(ctx.role, "compras", "escrever") },
  ].filter((p) => p.so);
  const mostrarPassos = passos.some((p) => !p.feito) && passos.filter((p) => p.feito).length < passos.length;

  return (
    <>
      <PageHeader
        title={`Olá, ${primeiroNome}`}
        description={formatDateLong(new Date())}
        actions={
          <>
            {pode(ctx.role, "compras", "escrever") ? (
              <Link href="/compras/nova" className={buttonClasses({ variant: "outline" })}>
                Registrar compra
              </Link>
            ) : null}
            {pode(ctx.role, "orcamentos", "escrever") ? (
              <Link href="/orcamentos/novo" className={buttonClasses()}>
                <Plus /> Novo orçamento
              </Link>
            ) : null}
          </>
        }
      />

      {mostrarPassos ? (
        <section className="mb-8 rounded-[10px] border bg-[var(--card)] p-5">
          <h2 className="text-base font-semibold">Primeiros passos</h2>
          <p className="mt-0.5 text-sm text-[var(--muted-foreground)]">Quatro coisas e a empresa está pronta pra usar.</p>
          <ol className="mt-4 grid gap-2 sm:grid-cols-2">
            {passos.map((passo, index) => (
              <li key={passo.texto}>
                <Link
                  href={passo.href}
                  className={cn(
                    "flex items-center gap-3 rounded-md border px-3 py-2.5 text-sm transition-colors hover:border-[var(--primary)]",
                    passo.feito && "border-transparent bg-[var(--muted)] text-[var(--muted-foreground)] line-through",
                  )}
                >
                  <span
                    className={cn(
                      "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                      passo.feito ? "bg-[var(--success)] text-white" : "border-2 border-[var(--border-strong)]",
                    )}
                  >
                    {passo.feito ? <Check className="h-3.5 w-3.5" /> : index + 1}
                  </span>
                  {passo.texto}
                </Link>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      <dl className="mb-8 grid grid-cols-2 gap-px overflow-hidden rounded-[10px] border bg-[var(--border)] lg:grid-cols-4">
        {verCompras ? (
          <Numero
            destaque={kpis.aPagarQtd > 0}
            rotulo="A pagar nos próximos 7 dias"
            valor={formatCurrency(kpis.aPagarValor)}
            detalhe={kpis.aPagarQtd ? `${kpis.aPagarQtd} ${kpis.aPagarQtd === 1 ? "boleto" : "boletos"}, incluindo vencidos` : "Nenhum boleto à vista"}
          />
        ) : null}
        {verOrcamentos ? (
          <Numero
            rotulo="Esperando o cliente"
            valor={formatCurrency(kpis.aguardandoValor)}
            detalhe={`${kpis.aguardandoQtd} ${kpis.aguardandoQtd === 1 ? "orçamento enviado" : "orçamentos enviados"}`}
          />
        ) : null}
        {verOrcamentos ? (
          <Numero
            rotulo="Aprovado este mês"
            valor={formatCurrency(kpis.aprovadosMesValor)}
            detalhe={kpis.taxaAprovacao !== null ? `${kpis.taxaAprovacao}% dos respondidos foram aprovados` : "Sem respostas ainda"}
          />
        ) : null}
        {verCompras ? <Numero rotulo="Gasto em compras este mês" valor={formatCurrency(kpis.gastoMes)} detalhe="Sem contar canceladas" /> : null}
      </dl>

      <div className="grid gap-6 lg:grid-cols-2">
        {verCompras ? (
          <Lista
            titulo="Contas a pagar"
            verTodos="/compras"
            vazio="Nenhum boleto vencendo nos próximos 7 dias."
            itens={dados.aPagar.map((item) => ({
              id: item.id,
              href: `/compras/${item.id}`,
              titulo: item.fornecedorNome,
              sub: item.descricao ?? `Vence ${formatDate(item.vencimentoBoleto)}`,
              valor: formatCurrency(item.valor),
              tag:
                item.dias < 0
                  ? { texto: `Vencido há ${-item.dias}d`, tom: "vermelho" as const }
                  : item.dias === 0
                    ? { texto: "Vence hoje", tom: "vermelho" as const }
                    : { texto: `Em ${item.dias}d`, tom: item.dias <= 3 ? ("alerta" as const) : ("neutro" as const) },
            }))}
          />
        ) : null}
        {verOrcamentos ? (
          <Lista
            titulo="Esperando resposta do cliente"
            verTodos="/orcamentos"
            vazio="Nenhum orçamento enviado esperando resposta."
            itens={dados.aguardandoCliente.map((item) => ({
              id: item.id,
              href: `/orcamentos/${item.id}`,
              titulo: `${numeroDoc(item.numero)} · ${item.clienteNome}`,
              sub: item.visualizadoEm ? `Cliente abriu em ${formatDate(item.visualizadoEm)}` : "Cliente ainda não abriu o link",
              valor: formatCurrency(item.valor),
              tag: item.visualizadoEm ? { texto: "Visto", tom: "carbono" as const } : undefined,
            }))}
          />
        ) : null}
        {verCompras && dados.entregasAtrasadas.length ? (
          <Lista
            titulo="Entregas atrasadas"
            verTodos="/compras"
            vazio=""
            itens={dados.entregasAtrasadas.map((item) => ({
              id: item.id,
              href: `/compras/${item.id}`,
              titulo: item.fornecedorNome,
              sub: `Previsão era ${formatDate(item.prazoEntrega)}`,
              valor: formatCurrency(item.valor),
            }))}
          />
        ) : null}
        {verOrcamentos && dados.garantiasExpirando.length ? (
          <Lista
            titulo="Garantias acabando em 30 dias"
            verTodos="/orcamentos"
            vazio=""
            itens={dados.garantiasExpirando.map((item) => ({
              id: item.id,
              href: `/orcamentos/${item.id}`,
              titulo: `${numeroDoc(item.numero)} · ${item.clienteNome}`,
              sub: `Garantia até ${formatDate(item.expiraEm)}`,
              valor: formatCurrency(item.valor),
            }))}
          />
        ) : null}
      </div>

      {dados.temDados ? (
        <section className="mt-6 rounded-[10px] border bg-[var(--card)] p-5">
          <h2 className="mb-4 text-base font-semibold">Últimos 6 meses</h2>
          <GraficoMeses data={dados.meses} mostrarCompras={verCompras} mostrarAprovados={verOrcamentos} />
        </section>
      ) : null}
    </>
  );
}

function Numero({ rotulo, valor, detalhe, destaque }: { rotulo: string; valor: string; detalhe: string; destaque?: boolean }) {
  return (
    <div className={cn("px-5 py-4", destaque ? "bg-[var(--via-soft)]" : "bg-[var(--card)]")}>
      <dt className="text-sm text-[var(--muted-foreground)]">{rotulo}</dt>
      <dd className="mt-1 font-display text-2xl font-bold tabular md:text-[28px]">{valor}</dd>
      <dd className="mt-0.5 text-xs text-[var(--muted-foreground)]">{detalhe}</dd>
    </div>
  );
}

type TomTag = "vermelho" | "alerta" | "neutro" | "carbono";
const tomTag: Record<TomTag, string> = {
  vermelho: "bg-[var(--destructive-soft)] text-[var(--destructive)]",
  alerta: "bg-[var(--warning-soft)] text-[var(--warning)]",
  neutro: "bg-[var(--muted)] text-[var(--muted-foreground)]",
  carbono: "bg-[var(--primary-soft)] text-[var(--primary)]",
};

function Lista({
  titulo,
  verTodos,
  vazio,
  itens,
}: {
  titulo: string;
  verTodos: string;
  vazio: string;
  itens: { id: string; href: string; titulo: string; sub: string; valor: string; tag?: { texto: string; tom: TomTag } }[];
}) {
  return (
    <section className="rounded-[10px] border bg-[var(--card)]">
      <div className="flex items-center justify-between px-5 pb-2 pt-4">
        <h2 className="text-base font-semibold">{titulo}</h2>
        <Link href={verTodos} className="text-sm text-[var(--primary)] hover:underline">
          Ver todos
        </Link>
      </div>
      {itens.length ? (
        <ul className="divide-y">
          {itens.map((item) => (
            <li key={item.id}>
              <Link href={item.href} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-[var(--muted)]/60">
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">{item.titulo}</span>
                  <span className="block truncate text-xs text-[var(--muted-foreground)]">{item.sub}</span>
                </span>
                <span className="flex shrink-0 items-center gap-2">
                  {item.tag ? <span className={cn("rounded px-1.5 py-0.5 text-xs font-semibold", tomTag[item.tag.tom])}>{item.tag.texto}</span> : null}
                  <span className="text-sm font-semibold tabular">{item.valor}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="px-5 pb-5 pt-1 text-sm text-[var(--muted-foreground)]">{vazio}</p>
      )}
    </section>
  );
}
