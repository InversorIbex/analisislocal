import { useSyncExternalStore } from "react";
import { cargarVelas } from "@/lib/market/yahoo";
import type { TemporalidadId } from "@/types/chart";
import type { Vela } from "@/types/market";

/**
 * Velas que un indicador necesita además de las del gráfico: las de otra
 * temporalidad (media de 200 sesiones diaria en un gráfico de 1 hora) o las de
 * otro símbolo (fuerza relativa frente al IBEX). El pintado de indicadores es
 * síncrono: si aún no están, se piden y, al llegar, se avisa para repintar.
 */

const RECARGAR = 90_000;

const guardadas = new Map<string, { at: number; velas: Vela[] }>();
const pidiendo = new Set<string>();
const oyentes = new Set<() => void>();
let version = 0;

function avisar() {
  version += 1;
  for (const aviso of oyentes) aviso();
}

/** Las velas si ya están (aunque sean de hace un rato); si faltan o son viejas, las pide. */
export function velasExternas(ticker: string, temporalidad: TemporalidadId): Vela[] | undefined {
  const clave = `${ticker}|${temporalidad}`;
  const guardada = guardadas.get(clave);
  if ((!guardada || Date.now() - guardada.at > RECARGAR) && !pidiendo.has(clave)) {
    pidiendo.add(clave);
    cargarVelas(ticker, temporalidad)
      .then((velas) => guardadas.set(clave, { at: Date.now(), velas }))
      .catch(() => {
        // Sin datos: se guarda vacío para no reintentar en bucle; se volverá a pedir más tarde.
        if (!guardada) guardadas.set(clave, { at: Date.now(), velas: [] });
      })
      .finally(() => {
        pidiendo.delete(clave);
        avisar();
      });
  }
  return guardada?.velas;
}

/** Cambia cada vez que llegan velas nuevas: los gráficos lo usan para repintar sus indicadores. */
export function useVersionExternas(): number {
  return useSyncExternalStore(
    (aviso) => {
      oyentes.add(aviso);
      return () => oyentes.delete(aviso);
    },
    () => version,
    () => version,
  );
}

const ORDEN: TemporalidadId[] = ["1m", "5m", "15m", "30m", "1H", "2H", "4H", "1D", "1W", "1M"];

/** true si `a` es una temporalidad mayor que `b` (1D > 1H). */
export function esMayor(a: TemporalidadId, b: TemporalidadId): boolean {
  return ORDEN.indexOf(a) > ORDEN.indexOf(b);
}

/** Índice de referencia según la bolsa del valor (para la fuerza relativa). */
export function indiceDeReferencia(ticker: string): string {
  const porSufijo: [string, string][] = [
    [".MC", "^IBEX"],
    [".DE", "^GDAXI"],
    [".F", "^GDAXI"],
    [".PA", "^FCHI"],
    [".MI", "FTSEMIB.MI"],
    [".L", "^FTSE"],
    [".AS", "^AEX"],
    [".SW", "^SSMI"],
    [".TO", "^GSPTSE"],
    [".HE", "^STOXX50E"],
    [".BR", "^STOXX50E"],
  ];
  if (ticker.endsWith("-USD")) return "BTC-USD";
  return porSufijo.find(([sufijo]) => ticker.endsWith(sufijo))?.[1] ?? "^GSPC";
}
