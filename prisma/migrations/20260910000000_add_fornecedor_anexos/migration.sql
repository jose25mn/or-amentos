-- O model FornecedorAnexo foi adicionado ao schema sem migration.
-- Idempotente: bancos que ja tem a tabela (criada via db push) nao sao afetados.
CREATE TABLE IF NOT EXISTS "FornecedorAnexo" (
    "id" TEXT NOT NULL,
    "fornecedorId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "nomeArquivo" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "tamanho" INTEGER NOT NULL,
    "caminho" TEXT NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FornecedorAnexo_pkey" PRIMARY KEY ("id")
);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'FornecedorAnexo_fornecedorId_fkey') THEN
    ALTER TABLE "FornecedorAnexo" ADD CONSTRAINT "FornecedorAnexo_fornecedorId_fkey"
      FOREIGN KEY ("fornecedorId") REFERENCES "Fornecedor"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
