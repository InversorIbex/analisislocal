import type { Pais, Simbolo } from "@/data/symbols";
import { pedirYahoo } from "@/lib/market/peticion";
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

export async function cargarVelas(
  ticker: string,
  temporalidad: TemporalidadId,
  signal?: AbortSignal,
  /** true = ignora la caché (actualización automática o «Actualizar ahora»). */
  forzar = false,
): Promise<Vela[]> {
  const peticion = PETICION[temporalidad];
  const clave = `${ticker}|${peticion.interval}|${peticion.range}|${peticion.agrupar ?? 0}`;
  const guardada = cache.get(clave);
  if (!forzar && guardada && Date.now() - guardada.at < TTL) return guardada.velas;

  const ruta = `/v8/finance/chart/${encodeURIComponent(ticker)}?interval=${peticion.interval}&range=${peticion.range}&includePrePost=false`;
  const respuesta = await pedirYahoo("mercado", ruta, signal);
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

export async function buscarEnMercado(consulta: string, pais?: Pais, signal?: AbortSignal): Promise<Simbolo[]> {
  const ruta = `/v1/finance/search?q=${encodeURIComponent(consulta)}&quotesCount=40&newsCount=0&listsCount=0`;
  const respuesta = await pedirYahoo("buscar", ruta, signal);
  if (!respuesta.ok) throw new Error("No se ha podido buscar en el mercado.");
  const json = (await respuesta.json()) as { quotes?: CitaYahoo[] };
  const simbolos: Simbolo[] = [];
  for (const cita of json.quotes ?? []) {
    const simbolo = interpretarCita(cita);
    if (!simbolo) continue;
    if (pais && simbolo.pais !== pais) continue;
    simbolos.push(simbolo);
  }
  return simbolos;
}

function interpretarCita(cita: CitaYahoo): Simbolo | null {
  const ticker = cita.symbol?.trim();
  if (!ticker) return null;
  if (cita.quoteType && cita.quoteType !== "EQUITY") return null;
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
