ALTER TABLE "Orcamento" ADD COLUMN "compraGeradaId" TEXT;

CREATE UNIQUE INDEX "Orcamento_compraGeradaId_key" ON "Orcamento"("compraGeradaId");

ALTER TABLE "Orcamento"
ADD CONSTRAINT "Orcamento_compraGeradaId_fkey"
FOREIGN KEY ("compraGeradaId") REFERENCES "Compra"("id")
ON DELETE SET NULL ON UPDATE CASCADE;
