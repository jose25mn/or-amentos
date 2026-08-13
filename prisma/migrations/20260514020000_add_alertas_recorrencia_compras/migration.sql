CREATE TYPE "FrequenciaRecorrencia" AS ENUM ('SEMANAL', 'MENSAL', 'BIMESTRAL', 'TRIMESTRAL', 'SEMESTRAL', 'ANUAL');

ALTER TABLE "Compra"
ADD COLUMN "recorrente" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "frequenciaRecorrencia" "FrequenciaRecorrencia" NOT NULL DEFAULT 'MENSAL',
ADD COLUMN "avisoDiasAntes" INTEGER NOT NULL DEFAULT 3,
ADD COLUMN "notificarEmail" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN "notificarWhatsapp" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "whatsappDestino" TEXT,
ADD COLUMN "ultimoVencimentoNotificado" TIMESTAMP(3);
