import { FrequenciaRecorrencia } from "@prisma/client";
import { addMonths, addWeeks, isBefore, startOfDay } from "date-fns";

export const frequenciaRecorrenciaLabels: Record<FrequenciaRecorrencia, string> = {
  SEMANAL: "Semanal",
  MENSAL: "Mensal",
  BIMESTRAL: "Bimestral",
  TRIMESTRAL: "Trimestral",
  SEMESTRAL: "Semestral",
  ANUAL: "Anual",
};

export function proximoVencimentoRecorrente(base: Date, frequencia: FrequenciaRecorrencia, referencia = new Date()) {
  let due = startOfDay(base);
  const today = startOfDay(referencia);

  while (isBefore(due, today)) {
    due = avancarVencimento(due, frequencia);
  }

  return due;
}

export function avancarVencimento(date: Date, frequencia: FrequenciaRecorrencia) {
  switch (frequencia) {
    case FrequenciaRecorrencia.SEMANAL:
      return addWeeks(date, 1);
    case FrequenciaRecorrencia.BIMESTRAL:
      return addMonths(date, 2);
    case FrequenciaRecorrencia.TRIMESTRAL:
      return addMonths(date, 3);
    case FrequenciaRecorrencia.SEMESTRAL:
      return addMonths(date, 6);
    case FrequenciaRecorrencia.ANUAL:
      return addMonths(date, 12);
    case FrequenciaRecorrencia.MENSAL:
    default:
      return addMonths(date, 1);
  }
}
