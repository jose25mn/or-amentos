CREATE TYPE "StatusPedido" AS ENUM ('SOLICITADO', 'EM_ANALISE', 'APROVADO', 'RECUSADO', 'ATENDIDO');

CREATE TABLE "Pedido" (
  "id" TEXT NOT NULL,
  "nome" TEXT NOT NULL,
  "produto" TEXT NOT NULL,
  "dataPedido" TIMESTAMP(3) NOT NULL,
  "motivo" TEXT NOT NULL,
  "status" "StatusPedido" NOT NULL DEFAULT 'SOLICITADO',
  "observacoes" TEXT,
  "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "atualizadoEm" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "Pedido_pkey" PRIMARY KEY ("id")
);
