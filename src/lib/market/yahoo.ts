import { SIMBOLOS, type Pais, type Simbolo, type TipoSimbolo } from "@/data/symbols";
import { invoke, isTauri } from "@tauri-apps/api/core";
import { nombreArchivo } from "@/lib/almacen";
import { pedirYahoo, type RespuestaYahoo } from "@/lib/market/peticion";
import type { TemporalidadId } from "@/types/chart";
import type { Vela } from "@/types/market";
import type { UTCTimestamp } from "lightweight-charts";

interface Peticion {
  interval: string;
  range: string;
  agrupar?: number;
}

const PETICION: Record<TemporalidadId, Peticion> = {
  "1m": { interval: "1m", range: "5d" },
  "5m": { interval: "5m", range: "1mo" },
  "15m": { interval: "15m", range: "60d" },
  "30m": { interval: "30m", range: "60d" },
  "1H": { interval: "60m", range: "730d" },
  "2H": { interval: "60m", range: "730d", agrupar: 2 },
  "4H": { interval: "60m", range: "730d", agrupar: 4 },
  "1D": { interval: "1d", range: "10y" },
  // range=max hace que Yahoo ignore 1wk y 1mo y devuelva velas trimestrales.
  "1W": { interval: "1wk", range: "20y" },
  "1M": { interval: "1mo", range: "20y" },
};

const cache = new Map<string, { at: number; velas: Vela[] }>();
const TTL = 60_000;

interface CitaYahoo {
  symbol?: string;
  shortname?: string;
  longname?: string;
  exchange?: string;
  exchDisp?: string;
  quoteType?: string;
}

const POR_EXCHANGE: Record<string, { pais: Pais; mercado: string }> = {
  NMS: { pais: "Estados Unidos", mercado: "NASDAQ" },
  NGM: { pais: "Estados Unidos", mercado: "NASDAQ" },
  NCM: { pais: "Estados Unidos", mercado: "NASDAQ" },
  NAS: { pais: "Estados Unidos", mercado: "NASDAQ" },
  NYQ: { pais: "Estados Unidos", mercado: "NYSE" },
  NYSE: { pais: "Estados Unidos", mercado: "NYSE" },
  PCX: { pais: "Estados Unidos", mercado: "NYSE Arca" },
  ASE: { pais: "Estados Unidos", mercado: "AMEX" },
  BTS: { pais: "Estados Unidos", mercado: "Cboe" },
  TOR: { pais: "Canadá", mercado: "TSX" },
  VAN: { pais: "Canadá", mercado: "TSXV" },
  CNQ: { pais: "Canadá", mercado: "CSE" },
  MCE: { pais: "España", mercado: "BME" },
  PAR: { pais: "Francia", mercado: "Euronext" },
  GER: { pais: "Alemania", mercado: "Xetra" },
  FRA: { pais: "Alemania", mercado: "Frankfurt" },
  BER: { pais: "Alemania", mercado: "Berlín" },
  DUS: { pais: "Alemania", mercado: "Düsseldorf" },
  MIL: { pais: "Italia", mercado: "Borsa" },
  LSE: { pais: "Reino Unido", mercado: "LSE" },
  EBS: { pais: "Suiza", mercado: "SIX" },
};

const POR_SUFIJO: { sufijo: string; pais: Pais; mercado: string }[] = [
  { sufijo: ".MC", pais: "España", mercado: "BME" },
  { sufijo: ".PA", pais: "Francia", mercado: "Euronext" },
  { sufijo: ".DE", pais: "Alemania", mercado: "Xetra" },
  { sufijo: ".F", pais: "Alemania", mercado: "Frankfurt" },
  { sufijo: ".BE", pais: "Alemania", mercado: "Berlín" },
  { sufijo: ".MI", pais: "Italia", mercado: "Borsa" },
  { sufijo: ".L", pais: "Reino Unido", mercado: "LSE" },
  { sufijo: ".SW", pais: "Suiza", mercado: "SIX" },
  { sufijo: ".TO", pais: "Canadá", mercado: "TSX" },
  { sufijo: ".V", pais: "Canadá", mercado: "TSXV" },
  { sufijo: ".CN", pais: "Canadá", mercado: "CSE" },
];

/** Velas que vienen de la copia en disco porque Yahoo no respondió. */
export type VelasCargadas = Vela[] & { sinConexion?: number };

/**
 * Pide a Yahoo con reintentos: si falla la conexión o Yahoo está saturado
 * (429 / 5xx), vuelve a intentarlo dos veces más con una pequeña espera.
 */
async function pedirConReintentos(ruta: string, signal?: AbortSignal): Promise<RespuestaYahoo> {
  let ultimoError: unknown = null;
  for (let intento = 0; intento < 3; intento += 1) {
    if (intento > 0) await esperar(intento * 1500, signal);
    try {
      const respuesta = await pedirYahoo("mercado", ruta, signal);
      if (respuesta.status === 429 || respuesta.status >= 500) {
        ultimoError = respuesta;
        continue;
      }
      return respuesta;
    } catch (error) {
      if (signal?.aborted) throw error;
      ultimoError = error;
    }
  }
  if (ultimoError && typeof ultimoError === "object" && "status" in ultimoError) return ultimoError as RespuestaYahoo;
  throw ultimoError instanceof Error ? ultimoError : new Error("Sin conexión con Yahoo Finance.");
}

function esperar(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolver, rechazar) => {
    const temporizador = window.setTimeout(resolver, ms);
    signal?.addEventListener("abort", () => {
      window.clearTimeout(temporizador);
      rechazar(new DOMException("Petición cancelada", "AbortError"));
    });
  });
}

// Copia en disco de las últimas velas de cada gráfico (solo en la app instalada),
// para poder verlo sin conexión. Se escribe como mucho cada 5 minutos por gráfico.
const ultimaCopia = new Map<string, number>();

function guardarCopiaVelas(clave: string, velas: Vela[]) {
  if (!isTauri() || Date.now() - (ultimaCopia.get(clave) ?? 0) < 5 * 60_000) return;
  ultimaCopia.set(clave, Date.now());
  void invoke("cache_guardar", {
    nombre: nombreArchivo(clave),
    contenido: JSON.stringify({ at: Date.now(), velas }),
  }).catch(() => undefined);
}

async function leerCopiaVelas(clave: string): Promise<{ at: number; velas: Vela[] } | null> {
  if (!isTauri()) return null;
  try {
    const texto = await invoke<string | null>("cache_leer", { nombre: nombreArchivo(clave) });
    if (!texto) return null;
    const copia = JSON.parse(texto) as { at?: number; velas?: Vela[] };
    return typeof copia.at === "number" && Array.isArray(copia.velas) && copia.velas.length > 0
      ? { at: copia.at, velas: copia.velas }
      : null;
  } catch {
    return null;
  }
}

export async function cargarVelas(
  ticker: string,
  temporalidad: TemporalidadId,
  signal?: AbortSignal,
  /** true = ignora la caché (actualización automática o «Actualizar ahora»). */
  forzar = false,
): Promise<VelasCargadas> {
  const peticion = PETICION[temporalidad];
  const clave = `${ticker}|${peticion.interval}|${peticion.range}|${peticion.agrupar ?? 0}`;
  const guardada = cache.get(clave);
  if (!forzar && guardada && Date.now() - guardada.at < TTL) return guardada.velas;
  try {
    const velas = await descargarVelas(ticker, peticion, clave, signal);
    guardarCopiaVelas(clave, velas);
    return velas;
  } catch (error) {
    if (signal?.aborted || forzar) throw error;
    // Sin conexión o Yahoo caído: se enseña la última copia guardada, avisando de su fecha.
    const copia = await leerCopiaVelas(clave);
    if (!copia) throw error;
    const velas: VelasCargadas = copia.velas;
    velas.sinConexion = copia.at;
    return velas;
  }
}

async function descargarVelas(ticker: string, peticion: Peticion, clave: string, signal?: AbortSignal): Promise<Vela[]> {
  const ruta = `/v8/finance/chart/${encodeURIComponent(ticker)}?interval=${peticion.interval}&range=${peticion.range}&includePrePost=false`;
  const respuesta = await pedirConReintentos(ruta, signal);
  if (!respuesta.ok) {
    // Para un ticker inexistente Yahoo responde 404 con el motivo en el JSON.
    const detalle = await respuesta
      .json()
      .then((cuerpo) => (cuerpo as { chart?: { error?: { description?: string } | null } }).chart?.error?.description)
      .catch(() => undefined);
    if (respuesta.status === 404) throw new Error(detalle || `Sin datos de mercado para ${ticker}.`);
    if (respuesta.status === 429) throw new Error("Yahoo limita las peticiones ahora mismo. Espera un minuto.");
    throw new Error("Yahoo no ha respondido. Prueba de nuevo en unos segundos.");
  }
  const json = (await respuesta.json()) as {
    chart?: {
      result?: {
        timestamp?: number[];
        indicators?: { quote?: { open?: (number | null)[]; high?: (number | null)[]; low?: (number | null)[]; close?: (number | null)[]; volume?: (number | null)[] }[] };
      }[];
      error?: { description?: string } | null;
    };
  };
  const resultado = json.chart?.result?.[0];
  if (!resultado) {
    throw new Error(json.chart?.error?.description || `Sin datos de mercado para ${ticker}.`);
  }
  const tiempos = resultado.timestamp ?? [];
  const cita = resultado.indicators?.quote?.[0];
  const velas: Vela[] = [];
  for (let indice = 0; indice < tiempos.length; indice += 1) {
    const open = cita?.open?.[indice];
    const high = cita?.high?.[indice];
    const low = cita?.low?.[indice];
    const close = cita?.close?.[indice];
    const time = tiempos[indice];
    if (time == null || open == null || high == null || low == null || close == null) continue;
    velas.push({
      time: time as UTCTimestamp,
      open,
      high,
      low,
      close,
      volume: cita?.volume?.[indice] ?? 0,
    });
  }
  if (velas.length === 0) throw new Error(`Sin velas para ${ticker}.`);
  const finales = peticion.agrupar ? agrupar(velas, peticion.agrupar) : velas;
  cache.set(clave, { at: Date.now(), velas: finales });
  return finales;
}

export async function buscarEnMercado(
  consulta: string,
  pais?: Pais,
  signal?: AbortSignal,
  tipo?: TipoSimbolo,
): Promise<Simbolo[]> {
  const ruta = `/v1/finance/search?q=${encodeURIComponent(consulta)}&quotesCount=40&newsCount=0&listsCount=0`;
  const respuesta = await pedirYahoo("buscar", ruta, signal);
  if (!respuesta.ok) throw new Error("No se ha podido buscar en el mercado.");
  const json = (await respuesta.json()) as { quotes?: CitaYahoo[] };
  const simbolos: Simbolo[] = [];
  for (const cita of json.quotes ?? []) {
    const simbolo = interpretarCita(cita);
    if (!simbolo) continue;
    if (pais && simbolo.pais !== pais) continue;
    if (tipo && (simbolo.tipo ?? "accion") !== tipo) continue;
    simbolos.push(simbolo);
  }
  return simbolos;
}

/** Tipo de Yahoo → clase de activo de la app (los fondos y opciones no se muestran). */
const TIPOS_YAHOO: Record<string, TipoSimbolo> = {
  EQUITY: "accion",
  INDEX: "indice",
  ETF: "etf",
  CURRENCY: "divisa",
  CRYPTOCURRENCY: "cripto",
  FUTURE: "futuro",
};

function interpretarCita(cita: CitaYahoo): Simbolo | null {
  const ticker = cita.symbol?.trim();
  if (!ticker) return null;
  // Lo que ya está en el catálogo (índices, materias primas…) se muestra con su nombre en español.
  const conocido = SIMBOLOS.find((item) => item.ticker === ticker);
  if (conocido) return conocido;
  const tipo = TIPOS_YAHOO[cita.quoteType ?? "EQUITY"];
  if (!tipo) return null;
  if (tipo !== "accion") {
    const sufijoOtro = POR_SUFIJO.find((item) => ticker.endsWith(item.sufijo));
    const exchangeOtro = cita.exchange ? POR_EXCHANGE[cita.exchange] : undefined;
    const paisOtro = tipo === "etf" || tipo === "indice" ? (sufijoOtro?.pais ?? exchangeOtro?.pais) : undefined;
    return {
      ticker,
      nombre: cita.longname || cita.shortname || ticker,
      mercado: cita.exchDisp || sufijoOtro?.mercado || exchangeOtro?.mercado || "",
      pais: paisOtro,
      tipo,
    };
  }
  const sufijo = POR_SUFIJO.find((item) => ticker.endsWith(item.sufijo));
  const exchange = cita.exchange ? POR_EXCHANGE[cita.exchange] : undefined;
  const pais = sufijo?.pais ?? exchange?.pais ?? (cita.quoteType === "EQUITY" && !ticker.includes(".") ? "Estados Unidos" : undefined);
  if (!pais) return null;
  return {
    ticker,
    nombre: cita.longname || cita.shortname || ticker,
    mercado: cita.exchDisp || sufijo?.mercado || exchange?.mercado || pais,
    pais,
  };
}

function agrupar(velas: Vela[], horas: number): Vela[] {
  const cubo = horas * 3600;
  const grupos = new Map<number, Vela>();
  for (const vela of velas) {
    const clave = Math.floor(Number(vela.time) / cubo) * cubo;
    const actual = grupos.get(clave);
    if (!actual) {
      grupos.set(clave, { ...vela, time: clave as UTCTimestamp });
      continue;
    }
    actual.high = Math.max(actual.high, vela.high);
    actual.low = Math.min(actual.low, vela.low);
    actual.close = vela.close;
    actual.volume += vela.volume;
  }
  return [...grupos.values()];
}

export interface Cotizacion {
  ticker: string;
  precio: number;
  cambio: number;
  cambioPct: number;
}

/**
 * Último precio y variación del día, con una petición pequeña (5 velas diarias).
 * La variación es respecto al cierre de la sesión anterior.
 */
export async function cargarCotizacion(ticker: string, signal?: AbortSignal): Promise<Cotizacion> {
  const ruta = `/v8/finance/chart/${encodeURIComponent(ticker)}?interval=1d&range=5d&includePrePost=false`;
  const respuesta = await pedirYahoo("mercado", ruta, signal);
  if (!respuesta.ok) throw new Error(`Sin cotización para ${ticker}.`);
  const json = (await respuesta.json()) as {
    chart?: {
      result?: {
        meta?: { regularMarketPrice?: number };
        indicators?: { quote?: { close?: (number | null)[] }[] };
      }[];
    };
  };
  const resultado = json.chart?.result?.[0];
  const cierres = (resultado?.indicators?.quote?.[0]?.close ?? []).filter((valor): valor is number => valor != null);
  const ultimo = cierres[cierres.length - 1];
  const precio = resultado?.meta?.regularMarketPrice ?? ultimo;
  const anterior = cierres[cierres.length - 2];
  if (precio === undefined) throw new Error(`Sin cotización para ${ticker}.`);
  const cambio = anterior === undefined ? 0 : precio - anterior;
  return { ticker, precio, cambio, cambioPct: anterior ? (cambio / anterior) * 100 : 0 };
}
