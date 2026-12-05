import { esIntradia } from "@/lib/chart/sampleData";
import type { TemporalidadId } from "@/types/chart";

import { LOCALE } from "@/i18n";

export const formatoPrecio = new Intl.NumberFormat(LOCALE, {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export const formatoVolumen = new Intl.NumberFormat(LOCALE, {
  notation: "compact",
  maximumFractionDigits: 2,
});

export const formatoCambio = new Intl.NumberFormat(LOCALE, {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  signDisplay: "exceptZero",
});

export function formatoFecha(time: number, temporalidad: TemporalidadId): string {
  const fecha = new Date(time * 1000);
  const dia = new Intl.DateTimeFormat(LOCALE, {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  })
    .format(fecha)
    .replace(/\./g, "");
  if (!esIntradia(temporalidad)) return dia;
  const hora = new Intl.DateTimeFormat(LOCALE, {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: "UTC",
  }).format(fecha);
  return `${dia} ${hora}`;
}
