# Talão

SaaS de **orçamentos e compras** para pequenas empresas brasileiras (prestadores de serviço, oficinas, manutenção, comércio).

- Monte orçamentos com itens, desconto, validade, garantia e prazos, com a logo da empresa.
- Mande o link pelo WhatsApp ou e-mail. O cliente abre no celular, **aprova ou recusa sem criar conta**, e a equipe vê quando ele abriu e respondeu.
- Baixe o orçamento em **PDF A4** (botão "Baixar PDF", usa a impressão do navegador).
- Controle compras, entregas e **boletos**: o painel mostra o que vence na semana e manda e-mail para quem cuida das compras.
- **Multi-empresa**: cada empresa se cadastra sozinha em `/cadastro`, com 14 dias de teste, e só enxerga os próprios dados.
- Equipe com papéis: Administrador, Compras, Vendas e Só leitura.

O nome, os preços dos planos e o contato comercial ficam em `lib/brand.ts`.

## Stack

Next.js 15 (App Router) · Prisma 6 (sem engine nativa, via `@prisma/adapter-pg`) · PostgreSQL · Auth.js (NextAuth v5) · Tailwind 4 · Resend (e-mails).

## Rodando local

```bash
cp .env.example .env        # preencha DATABASE_URL e AUTH_SECRET
npm install
npx prisma migrate deploy   # aplica as migrations
ALLOW_DESTRUCTIVE_SEED=true npm run prisma:seed   # opcional: dados de demonstração (APAGA TUDO)
npm run dev
```

Contas do seed: `demo@talao.demo` / `demo1234` (admin), `vendas@friocerto.demo`, `compras@friocerto.demo` (mesma senha). Há uma segunda empresa (`outra@talao.demo`) só para conferir o isolamento.

## Atualizando o servidor que já está no ar

A migration `20261103120000_multi_empresa` **preserva os dados existentes**: cria uma empresa chamada "Minha empresa" (plano Equipe, sem bloqueio de teste) e vincula a ela todos os usuários, clientes, fornecedores, compras e orçamentos. Orçamentos antigos viram um item único com o valor total, e a numeração continua de onde parou.

```bash
# faça backup antes
pg_dump "$DATABASE_URL" > backup-antes-multi-empresa.sql

git pull
npm install
npx prisma migrate deploy
npm run build
# reinicie o processo (pm2 restart / systemctl restart / etc.)
```

Depois, entre como admin e ajuste o nome e a logo em **Configurações → Empresa**.

## Variáveis de ambiente

| Variável | Para quê |
| --- | --- |
| `DATABASE_URL` | PostgreSQL |
| `AUTH_SECRET` | `openssl rand -base64 32` |
| `AUTH_URL` | URL pública final (ex.: `https://app.seudominio.com.br`) |
| `CRON_SECRET` | protege `GET /api/alertas` (chame com `Authorization: Bearer <segredo>`) |
| `RESEND_API_KEY`, `EMAIL_FROM` | e-mails de alerta e de aprovação do cliente (opcional) |
| `ALLOW_DESTRUCTIVE_SEED` | deixe `false` em produção |

Alertas diários: no VPS, agende no cron do sistema
`0 11 * * * curl -s -H "Authorization: Bearer $CRON_SECRET" https://SEU_DOMINIO/api/alertas`
(na Netlify/Vercel já existe o agendamento em `netlify/functions/alertas.ts` / `vercel.json`).

## Antes de vender

- **Domínio + HTTPS.** O link que vai para o cliente final precisa ser `https://` num domínio próprio.
- **Cobrança.** Hoje o plano é trocado manualmente no banco (`Empresa.plano`) e o botão "Assinar" abre o WhatsApp de vendas. Próximo passo: integrar Asaas, Mercado Pago ou Stripe e atualizar `plano` por webhook.
- **Recuperar senha** por e-mail (hoje o admin da empresa redefine criando de novo).
- **Limite de tentativas** no login e no cadastro.

## Estrutura

- `lib/tenant.ts` — sessão + empresa + permissões por papel. Toda página usa `contextoDaPagina()` e toda API usa `exigirContexto()`.
- `lib/services/*` — regras de escrita, sempre filtrando por `empresaId`.
- `components/orcamentos/OrcamentoDocumento.tsx` — o documento do orçamento (painel, link público, PDF e landing).
- `app/p/[token]` — página pública que o cliente recebe.
