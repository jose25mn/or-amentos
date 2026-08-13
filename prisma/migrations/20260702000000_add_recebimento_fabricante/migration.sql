ALTER TABLE "Compra" ADD COLUMN "recebidoPor" TEXT;
ALTER TABLE "Compra" ADD COLUMN "recebidoEm" TIMESTAMP(3);
ALTER TABLE "Compra" ADD COLUMN "recebimentoOk" BOOLEAN;

ALTER TABLE "CompraItem" ADD COLUMN "fabricante" TEXT;
ALTER TABLE "OrcamentoItem" ADD COLUMN "fabricante" TEXT;