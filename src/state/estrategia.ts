import { useSyncExternalStore } from "react";
import { almacen } from "@/lib/almacen";
import { backtest, ESTRATEGIAS_EJEMPLO, type ConfigBacktest, type ResultadoBacktest } from "@/lib/backtest";
import { cargarVelas } from "@/lib/market/yahoo";
import type { TemporalidadId } from "@/types/chart";

import { tr } from "@/i18n";

/** Estrategia que se está probando y su último resultado (se muestra en el gráfico de ese símbolo). */
export interface EstadoEstrategia {
  config: ConfigBacktest;
  resultado: { ticker: string; temporalidad: TemporalidadId; datos: ResultadoBacktest; at: number } | null;
  /** Pintar entradas y salidas sobre el gráfico. */
  enGrafico: boolean;
  calculando: boolean;
  error: string | null;
}

const CLAVE = "vistalocal.estrategia.v1";

function leerConfig(): ConfigBacktest {
  const base = ESTRATEGIAS_EJEMPLO[0]!.config;
  try {
    const guardada = JSON.parse(almacen.getItem(CLAVE) ?? "null") as Partial<ConfigBacktest> | null;
    if (!guardada || typeof guardada !== "object") return base;
    return {
      direccion: guardada.direccion === "corto" ? "corto" : "largo",
      entrada: Array.isArray(guardada.entrada) ? guardada.entrada : base.entrada,
      salida: Array.isArray(guardada.salida) ? guardada.salida : base.salida,
      stop: guardada.stop ?? base.stop,
      objetivo: guardada.objetivo ?? base.objetivo,
      maxVelas: typeof guardada.maxVelas === "number" ? guardada.maxVelas : 0,
      comision: typeof guardada.comision === "number" ? guardada.comision : base.comision,
    };
  } catch {
    return base;
  }
}

let estado: EstadoEstrategia = { config: leerConfig(), resultado: null, enGrafico: true, calculando: false, error: null };
const oyentes = new Set<() => void>();

function fijar(parcial: Partial<EstadoEstrategia>) {
  estado = { ...estado, ...parcial };
  for (const aviso of oyentes) aviso();
}

export function useEstrategia(): EstadoEstrategia {
  return useSyncExternalStore(
    (aviso) => {
      oyentes.add(aviso);
      return () => oyentes.delete(aviso);
    },
    () => estado,
    () => estado,
  );
}

export function cambiarEstrategia(parcial: Partial<ConfigBacktest>) {
  const config = { ...estado.config, ...parcial };
  almacen.setItem(CLAVE, JSON.stringify(config));
  fijar({ config });
}

// ── Estrategias guardadas por el usuario ─────────────────────────────────

export interface EstrategiaGuardada {
  id: string;
  nombre: string;
  config: ConfigBacktest;
}

const CLAVE_GUARDADAS = "vistalocal.estrategias.guardadas.v1";

function leerGuardadas(): EstrategiaGuardada[] {
  try {
    const lista = JSON.parse(almacen.getItem(CLAVE_GUARDADAS) ?? "[]") as EstrategiaGuardada[];
    return Array.isArray(lista) ? lista.filter((item) => item && typeof item.nombre === "string" && item.config) : [];
  } catch {
    return [];
  }
}

let guardadas = leerGuardadas();
const oyentesGuardadas = new Set<() => void>();

function fijarGuardadas(lista: EstrategiaGuardada[]) {
  guardadas = lista;
  if (lista.length === 0) almacen.removeItem(CLAVE_GUARDADAS);
  else almacen.setItem(CLAVE_GUARDADAS, JSON.stringify(lista));
  for (const aviso of oyentesGuardadas) aviso();
}

export function useEstrategiasGuardadas(): EstrategiaGuardada[] {
  return useSyncExternalStore(
    (aviso) => {
      oyentesGuardadas.add(aviso);
      return () => oyentesGuardadas.delete(aviso);
    },
    () => guardadas,
    () => guardadas,
  );
}

/** Guarda la estrategia actual con un nombre (si ya existe ese nombre, la sustituye). */
export function guardarEstrategia(nombre: string) {
  const limpio = nombre.trim();
  if (!limpio) return;
  const nueva: EstrategiaGuardada = { id: crypto.randomUUID(), nombre: limpio, config: estado.config };
  const existente = guardadas.findIndex((item) => item.nombre.toLowerCase() === limpio.toLowerCase());
  fijarGuardadas(existente >= 0 ? guardadas.map((item, i) => (i === existente ? { ...nueva, id: item.id } : item)) : [...guardadas, nueva]);
}

export function borrarEstrategia(id: string) {
  fijarGuardadas(guardadas.filter((item) => item.id !== id));
}

/** Empieza de cero: sin condiciones ni límites, y quita el resultado del gráfico. */
export function estrategiaVacia() {
  cambiarEstrategia({
    direccion: "largo",
    entrada: [],
    salida: [],
    stop: { tipo: "ninguno", valor: 0 },
    objetivo: { tipo: "ninguno", valor: 0 },
    maxVelas: 0,
  });
  borrarResultado();
}

export function mostrarEnGrafico(enGrafico: boolean) {
  fijar({ enGrafico });
}

export function borrarResultado() {
  fijar({ resultado: null, error: null });
}

/** Prueba la estrategia con todas las velas del símbolo y temporalidad del gráfico activo. */
export async function probarEstrategia(ticker: string, temporalidad: TemporalidadId) {
  fijar({ calculando: true, error: null });
  try {
    const velas = await cargarVelas(ticker, temporalidad);
    if (velas.length < 30) throw new Error(tr("Hay muy pocas velas para probar una estrategia."));
    const datos = backtest(velas, estado.config);
    fijar({ resultado: { ticker, temporalidad, datos, at: Date.now() }, calculando: false });
  } catch (error) {
    fijar({ calculando: false, error: error instanceof Error ? error.message : tr("No se ha podido probar la estrategia.") });
  }
}

// ── Ir a una operación en el gráfico ─────────────────────────────────────

type OyenteEnfoque = (desde: number, hasta: number) => void;
const oyentesEnfoque = new Set<OyenteEnfoque>();

/** Pide al gráfico activo que muestre el tramo entre dos tiempos (una operación del backtest). */
export function enfocarTramo(desde: number, hasta: number) {
  for (const oyente of oyentesEnfoque) oyente(desde, hasta);
}

export function escucharEnfoque(oyente: OyenteEnfoque): () => void {
  oyentesEnfoque.add(oyente);
  return () => oyentesEnfoque.delete(oyente);
}
