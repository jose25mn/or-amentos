-- AlterEnum
ALTER TYPE "FormaPagamento" ADD VALUE 'FATURADO';
ALTER TYPE "StatusPedido" ADD VALUE 'AJUSTE_SOLICITADO';
ALTER TYPE "StatusPedido" ADD VALUE 'EM_COTACAO';
ALTER TYPE "StatusPedido" ADD VALUE 'CANCELADO';

-- Compra: desconto e dados de inspecao do recebimento
ALTER TABLE "Compra" ADD COLUMN "desconto" DECIMAL(10,2) NOT NULL DEFAULT 0,
ADD COLUMN "notaFiscal" TEXT,
ADD COLUMN "numeroRnc" TEXT;

-- CreateTable
CREATE TABLE "LinkSolicitacao" (
    "id" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "setor" TEXT,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "expiraEm" TIMESTAMP(3),
    "criadoPorId" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LinkSolicitacao_pkey" PRIMARY KEY ("id")
);

-- Pedido: preserva os pedidos antigos (nome -> solicitanteNome, observacoes -> observacoesInternas)
ALTER TABLE "Pedido" RENAME COLUMN "nome" TO "solicitanteNome";
ALTER TABLE "Pedido" RENAME COLUMN "observacoes" TO "observacoesInternas";

ALTER TABLE "Pedido" ADD COLUMN "numero" SERIAL NOT NULL,
ADD COLUMN "tokenAcompanhamento" TEXT,
ADD COLUMN "linkId" TEXT,
ADD COLUMN "origemIpHash" TEXT,
ADD COLUMN "solicitanteEmail" TEXT,
ADD COLUMN "solicitanteTelefone" TEXT,
ADD COLUMN "setor" TEXT,
ADD COLUMN "prazoEntrega" TIMESTAMP(3),
ADD COLUMN "fornecedorSugerido" TEXT,
ADD COLUMN "observacoesSolicitante" TEXT,
ADD COLUMN "responsavelId" TEXT,
ADD COLUMN "fornecedorId" TEXT,
ADD COLUMN "formaPagamento" "FormaPagamento",
ADD COLUMN "faturadoPara" TEXT,
ADD COLUMN "vencimentoBoleto" TIMESTAMP(3),
ADD COLUMN "frete" DECIMAL(10,2) NOT NULL DEFAULT 0,
ADD COLUMN "descontoPercentual" DECIMAL(5,2) NOT NULL DEFAULT 0,
ADD COLUMN "descontoValor" DECIMAL(10,2) NOT NULL DEFAULT 0,
ADD COLUMN "decididoPorId" TEXT,
ADD COLUMN "decididoEm" TIMESTAMP(3),
ADD COLUMN "motivoDecisao" TEXT,
ADD COLUMN "compraGeradaId" TEXT;

-- Numeracao dos pedidos antigos em ordem de criacao
UPDATE "Pedido" p SET "numero" = o.rn
FROM (SELECT "id", row_number() OVER (ORDER BY "criadoEm", "id") AS rn FROM "Pedido") o
WHERE p."id" = o."id";
SELECT setval(pg_get_serial_sequence('"Pedido"', 'numero'), COALESCE((SELECT MAX("numero") FROM "Pedido"), 0) + 1, false);

UPDATE "Pedido" SET "tokenAcompanhamento" = replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
ALTER TABLE "Pedido" ALTER COLUMN "tokenAcompanhamento" SET NOT NULL;

-- CreateTable
CREATE TABLE "PedidoItem" (
    "id" TEXT NOT NULL,
    "pedidoId" TEXT NOT NULL,
    "ordem" INTEGER NOT NULL,
    "quantidade" INTEGER NOT NULL,
    "unidade" TEXT NOT NULL,
    "descricao" TEXT NOT NULL,
    "valorUnitario" DECIMAL(10,2),
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PedidoItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PedidoEvento" (
    "id" TEXT NOT NULL,
    "pedidoId" TEXT NOT NULL,
    "statusDe" "StatusPedido",
    "statusPara" "StatusPedido",
    "descricao" TEXT NOT NULL,
    "comentario" TEXT,
    "publico" BOOLEAN NOT NULL DEFAULT false,
    "autorUsuarioId" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PedidoEvento_pkey" PRIMARY KEY ("id")
);

-- Cada pedido antigo vira um pedido com 1 item
INSERT INTO "PedidoItem" ("id", "pedidoId", "ordem", "quantidade", "unidade", "descricao", "criadoEm", "atualizadoEm")
SELECT 'mig' || md5("id" || '-item'), "id", 1, 1, 'un', "produto", "criadoEm", CURRENT_TIMESTAMP FROM "Pedido";

INSERT INTO "PedidoEvento" ("id", "pedidoId", "statusPara", "descricao", "publico", "criadoEm")
SELECT 'mig' || md5("id" || '-evento'), "id", "status", 'Pedido recebido pelo formulario', true, "criadoEm" FROM "Pedido";

ALTER TABLE "Pedido" DROP COLUMN "produto";

-- CreateTable
CREATE TABLE "PedidoCotacao" (
    "id" TEXT NOT NULL,
    "pedidoId" TEXT NOT NULL,
    "fornecedorId" TEXT NOT NULL,
    "formaPagamento" "FormaPagamento",
    "prazoEntregaDias" INTEGER,
    "frete" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "descontoValor" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "observacoes" TEXT,
    "selecionada" BOOLEAN NOT NULL DEFAULT false,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PedidoCotacao_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PedidoCotacaoItem" (
    "id" TEXT NOT NULL,
    "cotacaoId" TEXT NOT NULL,
    "pedidoItemId" TEXT NOT NULL,
    "valorUnitario" DECIMAL(10,2) NOT NULL,

    CONSTRAINT "PedidoCotacaoItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "LinkSolicitacao_token_key" ON "LinkSolicitacao"("token");
CREATE UNIQUE INDEX "Pedido_numero_key" ON "Pedido"("numero");
CREATE UNIQUE INDEX "Pedido_tokenAcompanhamento_key" ON "Pedido"("tokenAcompanhamento");
CREATE UNIQUE INDEX "Pedido_compraGeradaId_key" ON "Pedido"("compraGeradaId");
CREATE INDEX "Pedido_status_idx" ON "Pedido"("status");
CREATE INDEX "Pedido_origemIpHash_criadoEm_idx" ON "Pedido"("origemIpHash", "criadoEm");
CREATE INDEX "PedidoItem_pedidoId_idx" ON "PedidoItem"("pedidoId");
CREATE INDEX "PedidoEvento_pedidoId_criadoEm_idx" ON "PedidoEvento"("pedidoId", "criadoEm");
CREATE INDEX "PedidoCotacao_pedidoId_idx" ON "PedidoCotacao"("pedidoId");
CREATE UNIQUE INDEX "PedidoCotacaoItem_cotacaoId_pedidoItemId_key" ON "PedidoCotacaoItem"("cotacaoId", "pedidoItemId");

-- AddForeignKey
ALTER TABLE "LinkSolicitacao" ADD CONSTRAINT "LinkSolicitacao_criadoPorId_fkey" FOREIGN KEY ("criadoPorId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Pedido" ADD CONSTRAINT "Pedido_linkId_fkey" FOREIGN KEY ("linkId") REFERENCES "LinkSolicitacao"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Pedido" ADD CONSTRAINT "Pedido_responsavelId_fkey" FOREIGN KEY ("responsavelId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Pedido" ADD CONSTRAINT "Pedido_fornecedorId_fkey" FOREIGN KEY ("fornecedorId") REFERENCES "Fornecedor"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Pedido" ADD CONSTRAINT "Pedido_decididoPorId_fkey" FOREIGN KEY ("decididoPorId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Pedido" ADD CONSTRAINT "Pedido_compraGeradaId_fkey" FOREIGN KEY ("compraGeradaId") REFERENCES "Compra"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "PedidoItem" ADD CONSTRAINT "PedidoItem_pedidoId_fkey" FOREIGN KEY ("pedidoId") REFERENCES "Pedido"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PedidoEvento" ADD CONSTRAINT "PedidoEvento_pedidoId_fkey" FOREIGN KEY ("pedidoId") REFERENCES "Pedido"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PedidoEvento" ADD CONSTRAINT "PedidoEvento_autorUsuarioId_fkey" FOREIGN KEY ("autorUsuarioId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "PedidoCotacao" ADD CONSTRAINT "PedidoCotacao_pedidoId_fkey" FOREIGN KEY ("pedidoId") REFERENCES "Pedido"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PedidoCotacao" ADD CONSTRAINT "PedidoCotacao_fornecedorId_fkey" FOREIGN KEY ("fornecedorId") REFERENCES "Fornecedor"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PedidoCotacaoItem" ADD CONSTRAINT "PedidoCotacaoItem_cotacaoId_fkey" FOREIGN KEY ("cotacaoId") REFERENCES "PedidoCotacao"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PedidoCotacaoItem" ADD CONSTRAINT "PedidoCotacaoItem_pedidoItemId_fkey" FOREIGN KEY ("pedidoItemId") REFERENCES "PedidoItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;
