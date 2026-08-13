-- CreateEnum
CREATE TYPE "StatusManutencao" AS ENUM ('ABERTA', 'EM_ANDAMENTO', 'AGUARDANDO_PECA', 'CONCLUIDA', 'CANCELADA');

-- CreateEnum
CREATE TYPE "PrioridadeManutencao" AS ENUM ('BAIXA', 'MEDIA', 'ALTA', 'CRITICA');

-- CreateTable
CREATE TABLE "Manutencao" (
    "id" TEXT NOT NULL,
    "titulo" TEXT NOT NULL,
    "equipamento" TEXT NOT NULL,
    "local" TEXT,
    "responsavel" TEXT,
    "status" "StatusManutencao" NOT NULL DEFAULT 'ABERTA',
    "prioridade" "PrioridadeManutencao" NOT NULL DEFAULT 'MEDIA',
    "dataAbertura" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "previsaoConclusao" TIMESTAMP(3),
    "dataConclusao" TIMESTAMP(3),
    "descricao" TEXT,
    "observacoes" TEXT,
    "criadoPorId" TEXT NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Manutencao_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "Manutencao" ADD CONSTRAINT "Manutencao_criadoPorId_fkey" FOREIGN KEY ("criadoPorId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
