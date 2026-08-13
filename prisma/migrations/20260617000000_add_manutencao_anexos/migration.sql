CREATE TABLE "ManutencaoAnexo" (
    "id" TEXT NOT NULL,
    "manutencaoId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "nomeArquivo" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "tamanho" INTEGER NOT NULL,
    "caminho" TEXT NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ManutencaoAnexo_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "ManutencaoAnexo"
ADD CONSTRAINT "ManutencaoAnexo_manutencaoId_fkey"
FOREIGN KEY ("manutencaoId") REFERENCES "Manutencao"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
