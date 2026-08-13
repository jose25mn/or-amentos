ALTER TABLE "Orcamento" ADD COLUMN "nome" TEXT;

UPDATE "Orcamento" o
SET "nome" = COALESCE(NULLIF(o."observacoes", ''), 'Orcamento ' || c."nome", 'Orcamento sem nome')
FROM "Cliente" c
WHERE o."clienteId" = c."id"
  AND o."nome" IS NULL;

UPDATE "Orcamento"
SET "nome" = COALESCE(NULLIF("observacoes", ''), 'Orcamento sem nome')
WHERE "nome" IS NULL;

ALTER TABLE "Orcamento" ALTER COLUMN "nome" SET NOT NULL;
ALTER TABLE "Orcamento" ALTER COLUMN "clienteId" DROP NOT NULL;
