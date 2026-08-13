ALTER TABLE "Orcamento"
ADD COLUMN "manutencaoGeradaId" TEXT;

CREATE UNIQUE INDEX "Orcamento_manutencaoGeradaId_key" ON "Orcamento"("manutencaoGeradaId");

ALTER TABLE "Orcamento"
ADD CONSTRAINT "Orcamento_manutencaoGeradaId_fkey"
FOREIGN KEY ("manutencaoGeradaId") REFERENCES "Manutencao"("id")
ON DELETE SET NULL ON UPDATE CASCADE;
