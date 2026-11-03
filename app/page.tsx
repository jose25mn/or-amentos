import { Check } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { recursosPlano } from "@/components/configuracoes/PlanoSecao";
import { Logo } from "@/components/layout/Logo";
import { documentoExemplo, OrcamentoDocumento } from "@/components/orcamentos/OrcamentoDocumento";
import { buttonClasses } from "@/components/ui/button";
import { auth } from "@/lib/auth";
import { APP_DESCRIPTION, APP_NAME, FEITO_POR, PLANOS, TRIAL_DIAS } from "@/lib/brand";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: { absolute: `${APP_NAME} — orçamento aprovado pelo celular, compras sob controle` },
  description: APP_DESCRIPTION,
};

const passos = [
  {
    titulo: "Monte o orçamento",
    texto: "Itens, quantidades e valores. O total, o desconto e a validade se calculam sozinhos, com sua logo no topo.",
  },
  {
    titulo: "Mande o link",
    texto: "Um toque e vai pelo WhatsApp ou e-mail. O cliente abre no celular, sem baixar nada e sem criar conta.",
  },
  {
    titulo: "Receba a resposta",
    texto: "Ele aprova ou recusa ali mesmo. Você vê quando ele abriu, quando respondeu e recebe um aviso por e-mail.",
  },
];

const contas = [
  { fornecedor: "Distribuidora Litoral", item: "Tubos e conexões", valor: "R$ 1.284,90", tag: "Vence hoje", tom: "vermelho" },
  { fornecedor: "Casa do Aço Sul", item: "Chapas galvanizadas", valor: "R$ 3.420,00", tag: "Em 2 dias", tom: "alerta" },
  { fornecedor: "Elétrica Central", item: "Cabos 4mm", valor: "R$ 612,40", tag: "Em 6 dias", tom: "neutro" },
] as const;

const tons = {
  vermelho: "bg-[var(--destructive-soft)] text-[var(--destructive)]",
  alerta: "bg-[var(--warning-soft)] text-[var(--warning)]",
  neutro: "bg-[var(--muted)] text-[var(--muted-foreground)]",
};

const perguntas = [
  { p: "Preciso instalar alguma coisa?", r: "Não. Funciona no navegador do computador e do celular." },
  { p: "Meu cliente precisa criar conta?", r: "Não. Ele recebe um link, vê o orçamento e aprova ou recusa informando só o nome." },
  { p: "Dá para imprimir ou mandar em PDF?", r: "Sim. Todo orçamento tem o botão Baixar PDF, no formato A4, com sua logo e seus dados." },
  { p: "Posso colocar minha equipe?", r: "Pode. Cada pessoa tem um acesso: quem cuida de compras, quem faz orçamentos e quem só acompanha." },
  { p: "E se eu não gostar?", r: `Os ${TRIAL_DIAS} primeiros dias são grátis e sem cartão. Se não servir, é só não assinar.` },
];

export default async function Home() {
  const session = await auth();
  const logado = !!session?.user;

  return (
    <div className="overflow-x-clip" style={{ ["--logo-bg" as string]: "var(--background)" }}>
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-5 sm:px-6">
        <Logo />
        <nav className="flex items-center gap-1 sm:gap-2" aria-label="Principal">
          <a href="#precos" className="hidden px-3 py-2 text-sm font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)] sm:block">
            Preços
          </a>
          {logado ? (
            <Link href="/painel" className={buttonClasses()}>
              Abrir o painel
            </Link>
          ) : (
            <>
              <Link href="/login" className={buttonClasses({ variant: "ghost" })}>
                Entrar
              </Link>
              <Link href="/cadastro" className={buttonClasses()}>
                Testar grátis
              </Link>
            </>
          )}
        </nav>
      </header>

      <main>
        {/* Abertura: a folha do talão que vira aprovação */}
        <section className="mx-auto grid max-w-6xl items-start gap-12 px-4 pb-20 pt-8 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:pt-14">
          <div className="lg:pt-20">
            <h1 className="text-[40px] font-extrabold leading-[1.02] sm:text-[56px]">
              Mande o orçamento pelo WhatsApp. Receba aprovado.
            </h1>
            <p className="mt-5 max-w-[46ch] text-lg leading-relaxed text-[var(--muted-foreground)]">
              O {APP_NAME} substitui o talão de papel: você monta o orçamento com sua logo, o cliente aprova pelo celular e você
              ainda controla as compras e os boletos da empresa no mesmo lugar.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href={logado ? "/painel" : "/cadastro"} className={buttonClasses({ size: "lg" })}>
                {logado ? "Abrir o painel" : "Criar conta grátis"}
              </Link>
              <a href="#como-funciona" className={buttonClasses({ size: "lg", variant: "outline" })}>
                Ver como funciona
              </a>
            </div>
            <p className="mt-4 text-sm text-[var(--muted-foreground)]">{TRIAL_DIAS} dias grátis. Sem cartão de crédito.</p>
          </div>

          <div className="relative mx-auto w-full max-w-[560px] lg:max-w-none">
            {/* a 2ª via amarela aparecendo por baixo da folha */}
            <div aria-hidden className="absolute inset-0 translate-x-3 translate-y-4 rotate-[2.5deg] rounded-[4px] bg-[var(--via)] sm:translate-x-5 sm:translate-y-5" />
            <div className="relative -rotate-[1deg] [&_.documento]:text-[13px] sm:[&_.documento]:text-sm">
              <OrcamentoDocumento doc={documentoExemplo()} animarCarimbo className="pointer-events-none select-none" />
            </div>
          </div>
        </section>

        {/* Como funciona: é uma sequência, por isso numerada */}
        <section id="como-funciona" className="border-y bg-[var(--card)]">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
            <h2 className="max-w-[24ch] text-3xl font-bold sm:text-4xl">Do orçamento ao serviço fechado, em três passos</h2>
            <ol className="mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
              {passos.map((passo, index) => (
                <li key={passo.titulo} className="relative">
                  <span className="font-display text-6xl font-extrabold leading-none text-[var(--primary)] tabular">{index + 1}</span>
                  <h3 className="mt-4 text-xl font-bold">{passo.titulo}</h3>
                  <p className="mt-2 max-w-[38ch] leading-relaxed text-[var(--muted-foreground)]">{passo.texto}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* O outro lado: compras */}
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-2">
          <div className="order-2 lg:order-1">
            <div className="rounded-[10px] border bg-[var(--card)] shadow-sm">
              <div className="flex items-center justify-between px-5 pb-2 pt-4">
                <p className="font-semibold">Contas a pagar</p>
                <p className="text-sm text-[var(--muted-foreground)]">próximos 7 dias</p>
              </div>
              <ul className="divide-y">
                {contas.map((conta) => (
                  <li key={conta.fornecedor} className="flex items-center justify-between gap-3 px-5 py-3">
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{conta.fornecedor}</span>
                      <span className="block truncate text-xs text-[var(--muted-foreground)]">{conta.item}</span>
                    </span>
                    <span className="flex shrink-0 items-center gap-2">
                      <span className={cn("rounded px-1.5 py-0.5 text-xs font-semibold", tons[conta.tom])}>{conta.tag}</span>
                      <span className="text-sm font-semibold tabular">{conta.valor}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="order-1 lg:order-2">
            <h2 className="text-3xl font-bold sm:text-4xl">E nenhum boleto esquecido na gaveta</h2>
            <p className="mt-4 max-w-[48ch] text-lg leading-relaxed text-[var(--muted-foreground)]">
              Registre cada compra com o fornecedor, a previsão de entrega e o vencimento. O painel mostra o que vence na semana, o
              que está atrasado e manda um e-mail para quem cuida das compras.
            </p>
            <ul className="mt-6 space-y-2">
              {["Marque como pago com um clique", "Veja quanto gastou com cada fornecedor", "Exporte tudo para planilha quando precisar"].map((item) => (
                <li key={item} className="flex gap-2">
                  <Check className="mt-1 h-4 w-4 shrink-0 text-[var(--success)]" /> {item}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Preços */}
        <section id="precos" className="border-t bg-[var(--card)]">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
            <h2 className="text-3xl font-bold sm:text-4xl">Preço de um talão por mês</h2>
            <p className="mt-3 max-w-[52ch] text-lg text-[var(--muted-foreground)]">Comece com {TRIAL_DIAS} dias grátis em qualquer plano. Cancele quando quiser.</p>
            <div className="mt-10 grid max-w-3xl gap-4 md:grid-cols-2">
              {(["ESSENCIAL", "EQUIPE"] as const).map((chave) => (
                <div
                  key={chave}
                  className={cn("flex flex-col rounded-[10px] border p-6", chave === "EQUIPE" ? "border-[var(--foreground)] bg-[var(--background)]" : "bg-[var(--card)]")}
                >
                  <h3 className="text-xl font-bold">{PLANOS[chave].nome}</h3>
                  <p className="mt-2">
                    <span className="font-display text-4xl font-extrabold tabular">R$ {PLANOS[chave].preco}</span>
                    <span className="text-[var(--muted-foreground)]"> por mês</span>
                  </p>
                  <ul className="mt-5 flex-1 space-y-2.5">
                    {recursosPlano[chave].map((recurso) => (
                      <li key={recurso} className="flex gap-2 text-[15px]">
                        <Check className="mt-1 h-4 w-4 shrink-0 text-[var(--success)]" /> {recurso}
                      </li>
                    ))}
                  </ul>
                  <Link href="/cadastro" className={buttonClasses({ variant: chave === "EQUIPE" ? "default" : "outline", className: "mt-6" })}>
                    Começar teste grátis
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Dúvidas */}
        <section className="mx-auto max-w-3xl px-4 py-20 sm:px-6">
          <h2 className="text-3xl font-bold">Dúvidas comuns</h2>
          <div className="mt-8 divide-y border-y">
            {perguntas.map((item) => (
              <details key={item.p} className="group py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">
                  {item.p}
                  <span aria-hidden className="text-xl text-[var(--muted-foreground)] transition-transform group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="mt-2 max-w-[60ch] leading-relaxed text-[var(--muted-foreground)]">{item.r}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="bg-[var(--via)] text-[#3d3205]">
          <div className="mx-auto flex max-w-6xl flex-col items-start gap-6 px-4 py-14 sm:px-6 md:flex-row md:items-center md:justify-between">
            <h2 className="max-w-[22ch] text-3xl font-bold">Seu próximo orçamento pode sair hoje.</h2>
            <Link href="/cadastro" className={buttonClasses({ size: "lg", variant: "dark" })}>
              Criar conta grátis
            </Link>
          </div>
        </section>
      </main>

      <footer className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-8 text-sm text-[var(--muted-foreground)] sm:flex-row sm:justify-between sm:px-6">
        <span>
          © {new Date().getFullYear()} {APP_NAME}
        </span>
        <a href={FEITO_POR.url} className="hover:text-[var(--foreground)]">
          Feito por {FEITO_POR.nome}
        </a>
      </footer>
    </div>
  );
}
