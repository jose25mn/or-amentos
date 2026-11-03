-- Multi-empresa (SaaS), numeração por empresa, itens de orçamento e link público.
-- Dados existentes são preservados: tudo que já existe passa a pertencer a uma
-- empresa padrão ("Minha empresa"), que pode ser renomeada em Configurações.

-- CreateEnum
CREATE TYPE "Plano" AS ENUM ('TESTE', 'ESSENCIAL', 'EQUIPE');

-- CreateTable
CREATE TABLE "Empresa" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "cnpj" TEXT,
    "telefone" TEXT,
    "email" TEXT,
    "endereco" TEXT,
    "cidade" TEXT,
    "logoUrl" TEXT,
    "plano" "Plano" NOT NULL DEFAULT 'TESTE',
    "testeAte" TIMESTAMP(3) NOT NULL,
    "validadeOrcamentoDias" INTEGER NOT NULL DEFAULT 15,
    "termosOrcamento" TEXT,
    "proximoNumeroOrcamento" INTEGER NOT NULL DEFAULT 1,
    "proximoNumeroCompra" INTEGER NOT NULL DEFAULT 1,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Empresa_pkey" PRIMARY KEY ("id")
);

-- Empresa padrão para os dados que já existem (só se houver usuários).
-- Fica no plano EQUIPE para o cliente atual não ser bloqueado pelo período de teste.
INSERT INTO "Empresa" ("id", "nome", "plano", "testeAte", "atualizadoEm")
SELECT 'empresa_padrao', 'Minha empresa', 'EQUIPE', CURRENT_TIMESTAMP + INTERVAL '14 days', CURRENT_TIMESTAMP
WHERE EXISTS (SELECT 1 FROM "Usuario");

-- Usuario
ALTER TABLE "Usuario" ADD COLUMN "empresaId" TEXT;
UPDATE "Usuario" SET "empresaId" = 'empresa_padrao';
ALTER TABLE "Usuario" ALTER COLUMN "empresaId" SET NOT NULL;

-- Fornecedor
DROP INDEX "Fornecedor_cnpj_key";
ALTER TABLE "Fornecedor" ADD COLUMN "empresaId" TEXT;
UPDATE "Fornecedor" SET "empresaId" = 'empresa_padrao';
ALTER TABLE "Fornecedor" ALTER COLUMN "empresaId" SET NOT NULL;

-- Cliente
ALTER TABLE "Cliente" ADD COLUMN "empresaId" TEXT,
ADD COLUMN "endereco" TEXT;
UPDATE "Cliente" SET "empresaId" = 'empresa_padrao';
ALTER TABLE "Cliente" ALTER COLUMN "empresaId" SET NOT NULL;

-- Compra
ALTER TABLE "Compra" ADD COLUMN "empresaId" TEXT,
ADD COLUMN "numero" INTEGER,
ADD COLUMN "descricao" TEXT,
ADD COLUMN "pagoEm" TIMESTAMP(3),
ALTER COLUMN "valor" SET DATA TYPE DECIMAL(12,2);
UPDATE "Compra" SET "empresaId" = 'empresa_padrao';
UPDATE "Compra" c SET "numero" = n.rn
FROM (SELECT "id", ROW_NUMBER() OVER (ORDER BY "criadoEm", "id") AS rn FROM "Compra") n
WHERE c."id" = n."id";
ALTER TABLE "Compra" ALTER COLUMN "empresaId" SET NOT NULL,
ALTER COLUMN "numero" SET NOT NULL;

-- Orcamento
ALTER TABLE "Orcamento" ADD COLUMN "empresaId" TEXT,
ADD COLUMN "numero" INTEGER,
ADD COLUMN "titulo" TEXT,
ADD COLUMN "validoAte" TIMESTAMP(3),
ADD COLUMN "subtotal" DECIMAL(12,2) NOT NULL DEFAULT 0,
ADD COLUMN "desconto" DECIMAL(12,2) NOT NULL DEFAULT 0,
ADD COLUMN "condicoes" TEXT,
ADD COLUMN "tokenPublico" TEXT,
ADD COLUMN "visualizadoEm" TIMESTAMP(3),
ADD COLUMN "respostaCliente" TEXT,
ADD COLUMN "respostaNome" TEXT,
ADD COLUMN "respostaEm" TIMESTAMP(3),
ALTER COLUMN "valor" SET DATA TYPE DECIMAL(12,2);
UPDATE "Orcamento" SET "empresaId" = 'empresa_padrao',
  "titulo" = 'Orçamento',
  "subtotal" = "valor",
  "tokenPublico" = md5(random()::text || "id" || clock_timestamp()::text);
UPDATE "Orcamento" o SET "numero" = n.rn
FROM (SELECT "id", ROW_NUMBER() OVER (ORDER BY "criadoEm", "id") AS rn FROM "Orcamento") n
WHERE o."id" = n."id";
ALTER TABLE "Orcamento" ALTER COLUMN "empresaId" SET NOT NULL,
ALTER COLUMN "numero" SET NOT NULL,
ALTER COLUMN "titulo" SET NOT NULL,
ALTER COLUMN "tokenPublico" SET NOT NULL;

-- CreateTable
CREATE TABLE "ItemOrcamento" (
    "id" TEXT NOT NULL,
    "orcamentoId" TEXT NOT NULL,
    "ordem" INTEGER NOT NULL DEFAULT 0,
    "descricao" TEXT NOT NULL,
    "unidade" TEXT,
    "quantidade" DECIMAL(12,3) NOT NULL,
    "valorUnitario" DECIMAL(12,2) NOT NULL,

    CONSTRAINT "ItemOrcamento_pkey" PRIMARY KEY ("id")
);

-- Orçamentos antigos não tinham itens: vira um item único com o valor total.
INSERT INTO "ItemOrcamento" ("id", "orcamentoId", "ordem", "descricao", "quantidade", "valorUnitario")
SELECT 'item_' || "id", "id", 0, COALESCE(NULLIF(LEFT("oQueEstaIncluso", 200), ''), 'Serviço'), 1, "valor"
FROM "Orcamento";

-- Contadores continuam de onde os dados antigos pararam.
UPDATE "Empresa" SET
  "proximoNumeroOrcamento" = COALESCE((SELECT MAX("numero") FROM "Orcamento" WHERE "empresaId" = "Empresa"."id"), 0) + 1,
  "proximoNumeroCompra" = COALESCE((SELECT MAX("numero") FROM "Compra" WHERE "empresaId" = "Empresa"."id"), 0) + 1;

-- CreateIndex
CREATE INDEX "Usuario_empresaId_idx" ON "Usuario"("empresaId");
CREATE INDEX "Fornecedor_empresaId_idx" ON "Fornecedor"("empresaId");
CREATE UNIQUE INDEX "Fornecedor_empresaId_cnpj_key" ON "Fornecedor"("empresaId", "cnpj");
CREATE INDEX "Cliente_empresaId_idx" ON "Cliente"("empresaId");
CREATE INDEX "Compra_empresaId_dataCompra_idx" ON "Compra"("empresaId", "dataCompra");
CREATE UNIQUE INDEX "Compra_empresaId_numero_key" ON "Compra"("empresaId", "numero");
CREATE UNIQUE INDEX "Orcamento_tokenPublico_key" ON "Orcamento"("tokenPublico");
CREATE INDEX "Orcamento_empresaId_dataOrcamento_idx" ON "Orcamento"("empresaId", "dataOrcamento");
CREATE UNIQUE INDEX "Orcamento_empresaId_numero_key" ON "Orcamento"("empresaId", "numero");
CREATE INDEX "ItemOrcamento_orcamentoId_idx" ON "ItemOrcamento"("orcamentoId");

-- AddForeignKey
ALTER TABLE "Usuario" ADD CONSTRAINT "Usuario_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Fornecedor" ADD CONSTRAINT "Fornecedor_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Cliente" ADD CONSTRAINT "Cliente_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Compra" ADD CONSTRAINT "Compra_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Orcamento" ADD CONSTRAINT "Orcamento_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ItemOrcamento" ADD CONSTRAINT "ItemOrcamento_orcamentoId_fkey" FOREIGN KEY ("orcamentoId") REFERENCES "Orcamento"("id") ON DELETE CASCADE ON UPDATE CASCADE;
