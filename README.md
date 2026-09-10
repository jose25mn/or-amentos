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

## Reputacao no Reclame Aqui

Na tela de fornecedor, o CNPJ consulta a reputacao publica da empresa no Reclame Aqui (nota, selo, reclamacoes no semestre e percentual de resolvidas). O resultado fica em cache por 12 horas.

A API do Reclame Aqui fica atras do Cloudflare, que barra o `fetch` nativo do Node pela impressao digital de TLS. Por isso o servidor precisa do `curl-impersonate`, que imita o handshake do Chrome:

```bash
curl -sL -o /tmp/ci.tar.gz https://github.com/lwthiker/curl-impersonate/releases/download/v0.6.1/curl-impersonate-v0.6.1.x86_64-linux-gnu.tar.gz
mkdir -p /opt/curl-impersonate && tar -xzf /tmp/ci.tar.gz -C /opt/curl-impersonate
```

Notas:

- O caminho padrao e `/opt/curl-impersonate/curl_chrome116` e pode ser trocado pela variavel `RA_CURL_IMPERSONATE`.
- Sem o binario, a consulta cai para o leitor `r.jina.ai` e depois para o `fetch` nativo. O basico continua funcionando, mas os indicadores extras (respondidas, voltaria a negociar, nota do consumidor) dependem de um host que so responde via `curl-impersonate`.
- Reinstalar o binario apos recriar o servidor, senao a funcionalidade degrada em silencio.

## Pedidos de compra por link

Baseado na planilha "REG xx Pedido de Compra". Quem precisa de material preenche o pedido por um link, sem login; o responsavel analisa, orca e aprova no sistema.

- Link geral: `/solicitar-pedido`. Links por setor (identificam a origem e preenchem o setor): tela **Pedidos de compra > Links por setor**, rota `/solicitar-pedido/<token>`.
- Depois de enviar, o solicitante recebe um link `/acompanhar/<token>` para ver o status, o historico publico e reenviar o pedido quando for pedido um ajuste. Se informar e-mail, recebe as atualizacoes via Resend.
- Fluxo: `SOLICITADO -> EM_ANALISE -> EM_COTACAO -> APROVADO -> ATENDIDO`, com `AJUSTE_SOLICITADO`, `RECUSADO` e `CANCELADO`. As regras ficam em [lib/pedidos/regras.ts](./lib/pedidos/regras.ts).
- Permissoes: `ADMIN` aprova, recusa, reabre e exclui; `ADMIN` e `COMPRADOR` analisam, pedem ajuste, registram cotacoes e criam links; os demais perfis so visualizam.
- Aprovar gera uma compra `PENDENTE` com os itens, fornecedor, desconto e frete. Ao registrar o recebimento com inspecao aprovada (NF, inspecionado por), o pedido vira `ATENDIDO`; reprovada registra o numero da RNC no historico.
- `/imprimir/pedido/<id>` reproduz o layout da planilha para imprimir ou salvar em PDF.
- Protecoes do formulario publico: campo honeypot anti-robo e limite de 10 pedidos por hora por IP (guardado como hash).

## Observacoes de producao

- O build de producao deve passar antes do primeiro deploy.
- O login de demonstracao so aparece fora de producao.
- O seed demo e destrutivo e agora exige `ALLOW_DESTRUCTIVE_SEED=true`.
- O arquivo `vercel.json` pode ser mantido, mas a Netlify usa `netlify.toml` e `netlify/functions`.
