import { almacen } from "@/lib/almacen";
import { useSyncExternalStore } from "react";
import type { TemporalidadId } from "@/types/chart";

/**
 * Estado de la actualización automática de precios.
 * El gráfico vuelve a pedir los datos a Yahoo cada cierto tiempo (según la
 * temporalidad) y actualiza las velas sin mover el zoom ni los dibujos.
 */
export interface EstadoActualizacion {
  activa: boolean;
  actualizando: boolean;
  /** Momento (ms) de la última actualización correcta. */
  ultima: number | null;
  /** Momento (ms) previsto para la siguiente. */
  proxima: number | null;
  error: string | null;
  /** Cambia cada vez que el usuario pulsa «Actualizar ahora». */
  solicitud: number;
}

const CLAVE = "vistalocal.autoactualizar";

function leerActiva(): boolean {
  try {
    return almacen.getItem(CLAVE) !== "0";
  } catch {
    return true;
  }
}

let estado: EstadoActualizacion = {
  activa: leerActiva(),
  actualizando: false,
  ultima: null,
  proxima: null,
  error: null,
  solicitud: 0,
};
const oyentes = new Set<() => void>();

function emitir(parcial: Partial<EstadoActualizacion>) {
  estado = { ...estado, ...parcial };
  for (const aviso of oyentes) aviso();
}

export function useActualizacion(): EstadoActualizacion {
  return useSyncExternalStore(
    (aviso) => {
      oyentes.add(aviso);
      return () => oyentes.delete(aviso);
    },
    () => estado,
    () => estado,
  );
}

export function publicarActualizacion(parcial: Partial<EstadoActualizacion>) {
  emitir(parcial);
}

export function alternarActualizacion() {
  const activa = !estado.activa;
  try {
    almacen.setItem(CLAVE, activa ? "1" : "0");
  } catch {
    // Sin almacenamiento: el cambio dura solo esta sesión.
  }
  emitir({ activa, proxima: activa ? estado.proxima : null });
}

export function actualizarAhora() {
  emitir({ solicitud: estado.solicitud + 1 });
}

/**
 * Cada cuánto se piden datos nuevos. Las velas cortas cambian a menudo; en
 * diario o semanal basta con unos minutos y así no se satura a Yahoo.
 */
export function periodoActualizacion(temporalidad: TemporalidadId): number {
  switch (temporalidad) {
    case "1m":
    case "5m":
      return 30_000;
    case "15m":
    case "30m":
    case "1H":
    case "2H":
    case "4H":
      return 60_000;
    case "1D":
      return 120_000;
    default:
      return 300_000;
  }
}
