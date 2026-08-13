ALTER TABLE "Compra" ADD COLUMN "nome" TEXT;

UPDATE "Compra"
SET "nome" = COALESCE(NULLIF("observacoes", ''), 'Compra sem nome')
WHERE "nome" IS NULL;

ALTER TABLE "Compra" ALTER COLUMN "nome" SET NOT NULL;
