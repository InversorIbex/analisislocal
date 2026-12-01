import { esIntradia } from "@/lib/chart/sampleData";
import type { TemporalidadId } from "@/types/chart";

export const formatoPrecio = new Intl.NumberFormat("es-ES", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export const formatoVolumen = new Intl.NumberFormat("es-ES", {
  notation: "compact",
  maximumFractionDigits: 2,
});

export const formatoCambio = new Intl.NumberFormat("es-ES", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  signDisplay: "exceptZero",
});

export function formatoFecha(time: number, temporalidad: TemporalidadId): string {
  const fecha = new Date(time * 1000);
  const dia = new Intl.DateTimeFormat("es-ES", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  })
    .format(fecha)
    .replace(/\./g, "");
  if (!esIntradia(temporalidad)) return dia;
  const hora = new Intl.DateTimeFormat("es-ES", {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: "UTC",
  }).format(fecha);
  return `${dia} ${hora}`;
}
