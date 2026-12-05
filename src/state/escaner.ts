import { useSyncExternalStore } from "react";
import { LISTAS_ESCANER } from "@/data/listas";
import { almacen } from "@/lib/almacen";
import { Evaluador, type Condicion } from "@/lib/condiciones";
import { cargarVelas } from "@/lib/market/yahoo";
import { leerSeguimiento } from "@/state/seguimiento";
import type { TemporalidadId } from "@/types/chart";

import { tr } from "@/i18n";

/**
 * Escáner: recorre una lista de símbolos, descarga sus velas (en serie, para
 * no saturar a Yahoo) y comprueba las condiciones en la última vela. Sigue
 * trabajando aunque se cierre el panel.
 */

export interface ConfigEscaner {
  /** Id de `LISTAS_ESCANER` o «seguimiento». */
  lista: string;
  temporalidad: TemporalidadId;
  condiciones: Condicion[];
}

export interface ResultadoEscaner {
  ticker: string;
  precio?: number;
  variacion?: number;
  rsi?: number;
  cumple: boolean;
  error?: string;
}

export interface EstadoEscaner {
  config: ConfigEscaner;
  resultados: ResultadoEscaner[];
  /** Símbolos revisados / total mientras se escanea; null si está parado. */
  progreso: { hechos: number; total: number } | null;
  /** Cuándo terminó el último escaneo. */
  terminado?: number;
}

const CLAVE = "vistalocal.escaner.v1";

const POR_DEFECTO: ConfigEscaner = {
  lista: "ibex35",
  temporalidad: "1D",
  condiciones: [{ tipo: "comparar", a: { tipo: "rsi", periodo: 14 }, op: "menor", b: { tipo: "valor", valor: 30 } }],
};

function leerConfig(): ConfigEscaner {
  try {
    const guardada = JSON.parse(almacen.getItem(CLAVE) ?? "null") as Partial<ConfigEscaner> | null;
    if (!guardada || typeof guardada !== "object") return POR_DEFECTO;
    return {
      lista: typeof guardada.lista === "string" ? guardada.lista : POR_DEFECTO.lista,
      temporalidad: guardada.temporalidad ?? POR_DEFECTO.temporalidad,
      condiciones: Array.isArray(guardada.condiciones) ? guardada.condiciones : POR_DEFECTO.condiciones,
    };
  } catch {
    return POR_DEFECTO;
  }
}

let estado: EstadoEscaner = { config: leerConfig(), resultados: [], progreso: null };
const oyentes = new Set<() => void>();
let controlador: AbortController | null = null;

function fijar(parcial: Partial<EstadoEscaner>) {
  estado = { ...estado, ...parcial };
  for (const aviso of oyentes) aviso();
}

export function useEscaner(): EstadoEscaner {
  return useSyncExternalStore(
    (aviso) => {
      oyentes.add(aviso);
      return () => oyentes.delete(aviso);
    },
    () => estado,
    () => estado,
  );
}

export function cambiarConfig(parcial: Partial<ConfigEscaner>) {
  const config = { ...estado.config, ...parcial };
  almacen.setItem(CLAVE, JSON.stringify(config));
  fijar({ config });
}

export function tickersDeLista(id: string): string[] {
  if (id === "seguimiento") return leerSeguimiento();
  return LISTAS_ESCANER.find((lista) => lista.id === id)?.tickers ?? [];
}

export function detenerEscaner() {
  controlador?.abort();
  controlador = null;
  fijar({ progreso: null });
}

/** Peticiones a la vez y pausa entre una y otra de cada «carril» (para no saturar a Yahoo). */
const A_LA_VEZ = 4;
const PAUSA = 150;

export async function escanear() {
  detenerEscaner();
  const propio = new AbortController();
  controlador = propio;
  const { lista, temporalidad, condiciones } = estado.config;
  const tickers = [...new Set(tickersDeLista(lista))];
  const resultados: ResultadoEscaner[] = [];
  fijar({ resultados, progreso: { hechos: 0, total: tickers.length } });
  let siguiente = 0;
  const analizar = async (ticker: string) => {
    let resultado: ResultadoEscaner;
    try {
      const velas = await cargarVelas(ticker, temporalidad, propio.signal);
      const evaluador = new Evaluador(velas);
      resultado = {
        ticker,
        precio: velas[velas.length - 1]?.close,
        variacion: evaluador.valor({ tipo: "variacion", periodo: 1 }) ?? undefined,
        rsi: evaluador.valor({ tipo: "rsi", periodo: 14 }) ?? undefined,
        cumple: evaluador.cumpleTodas(condiciones),
      };
    } catch (error) {
      if (propio.signal.aborted) return;
      resultado = { ticker, cumple: false, error: error instanceof Error ? error.message : tr("Sin datos") };
    }
    resultados.push(resultado);
    fijar({ resultados: [...resultados], progreso: { hechos: resultados.length, total: tickers.length } });
  };
  const carril = async () => {
    while (siguiente < tickers.length && !propio.signal.aborted) {
      const ticker = tickers[siguiente++]!;
      await analizar(ticker);
      await new Promise((resolver) => window.setTimeout(resolver, PAUSA));
    }
  };
  await Promise.all(Array.from({ length: A_LA_VEZ }, carril));
  if (propio.signal.aborted) return;
  if (controlador === propio) controlador = null;
  fijar({ progreso: null, terminado: Date.now() });
}
