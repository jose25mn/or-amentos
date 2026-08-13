# orçamento

Sistema interno em `Next.js 15` com `Prisma`, `PostgreSQL`, `NextAuth` e rotas de API no proprio app.

## Stack

- `Next.js` App Router
- `Prisma` + `PostgreSQL`
- `NextAuth` com login por credenciais
- `Resend` para alertas por e-mail
- `Netlify Scheduled Functions` para disparo automatico dos alertas

## Deploy recomendado para este repositorio

Este projeto esta preparado para rodar na `Netlify` com banco `PostgreSQL` online, preferencialmente `Neon` ou `Supabase`.

Segundo a documentacao oficial da Netlify, projetos `Next.js` modernos sao suportados com configuracao praticamente zero via OpenNext, incluindo `App Router`, `Route Handlers`, `Server Actions` e `Middleware`. A Netlify tambem oferece `Scheduled Functions` para jobs agendados.

Fontes:

- https://docs.netlify.com/frameworks/next-js/overview/
- https://docs.netlify.com/functions/scheduled-functions/

## Variaveis de ambiente

Configure na Netlify:

```env
DATABASE_URL="postgresql://..."
AUTH_SECRET="..."
AUTH_URL="https://seu-site.netlify.app"
CRON_SECRET="..."
RESEND_API_KEY="re_..."
EMAIL_FROM="sistema@seudominio.com"
EMAIL_ADMIN="admin@seudominio.com"
ALLOW_DESTRUCTIVE_SEED="false"
```

Notas:

- `AUTH_URL` deve ser a URL final publica do projeto na Netlify.
- `ALLOW_DESTRUCTIVE_SEED` deve continuar `false` em producao.
- `RESEND_API_KEY`, `EMAIL_FROM` e `EMAIL_ADMIN` sao obrigatorios se voce quiser os alertas automaticos por e-mail.

## Publicacao na Netlify

1. Suba este projeto para um repositorio Git.
2. Crie ou conecte um banco PostgreSQL online.
3. Importe o repositorio na Netlify.
4. Configure as variaveis de ambiente.
5. Faca o primeiro deploy.
6. Rode as migrations no banco online:

```bash
npx prisma migrate deploy
```

7. Se quiser popular ambiente de testes com dados demo, rode manualmente:

```bash
ALLOW_DESTRUCTIVE_SEED=true npx prisma db seed
```

## Banco de dados

O schema esta em [prisma/schema.prisma](./prisma/schema.prisma) e as migrations precisam ser versionadas junto com o projeto.

Comandos uteis:

```bash
npm run prisma:generate
npm run prisma:migrate
npm run prisma:migrate:deploy
npm run prisma:seed
```

## Alertas automaticos

O job agendado da Netlify esta em [netlify/functions/alertas.ts](./netlify/functions/alertas.ts) com cron:

```text
0 8 * * *
```

Esse job reutiliza a mesma logica do endpoint [app/api/alertas/route.ts](./app/api/alertas/route.ts) via [lib/alertas.ts](./lib/alertas.ts).

## Observacoes de producao

- O build de producao deve passar antes do primeiro deploy.
- O login de demonstracao so aparece fora de producao.
- O seed demo e destrutivo e agora exige `ALLOW_DESTRUCTIVE_SEED=true`.
- O arquivo `vercel.json` pode ser mantido, mas a Netlify usa `netlify.toml` e `netlify/functions`.
