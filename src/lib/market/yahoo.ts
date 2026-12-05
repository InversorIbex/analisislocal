import { SIMBOLOS, type Pais, type Simbolo, type TipoSimbolo } from "@/data/symbols";
import { invoke, isTauri } from "@tauri-apps/api/core";
import { nombreArchivo } from "@/lib/almacen";
import { pedirYahoo, type RespuestaYahoo } from "@/lib/market/peticion";
import {
  anotarFuente,
  descargarDeProveedor,
  nombreProveedor,
  principalActivo,
  proveedoresActivos,
} from "@/lib/market/proveedores";
import type { TemporalidadId } from "@/types/chart";
import type { Vela } from "@/types/market";
import type { UTCTimestamp } from "lightweight-charts";

import { LOCALE, tr } from "@/i18n";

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
      // Se alterna entre los dos servidores de Yahoo: si uno falla, el otro suele responder.
      const respuesta = await pedirYahoo(intento % 2 === 0 ? "mercado" : "mercado2", ruta, signal);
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
  throw ultimoError instanceof Error ? ultimoError : new Error(tr("Sin conexión con Yahoo Finance."));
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

// ── Copia en disco y caché acumulativa ───────────────────────────────────
//
// Yahoo solo da unos días de velas intradía (5 días de 1 min, 60 de 15 min…).
// En la app instalada cada descarga intradía se fusiona con lo que ya había en
// disco, así que el historial va creciendo con el uso. También sirve para ver
// los gráficos sin conexión. Se escribe como mucho cada 5 minutos por archivo.

/** Intervalos de Yahoo con historial corto, que merece la pena acumular. */
const INTRADIA = new Set(["1m", "5m", "15m", "30m", "60m"]);
/** Tope de velas por archivo (≈ un año de velas de 1 minuto, unos 5 MB). */
const MAX_VELAS = 100_000;

const ultimaCopia = new Map<string, number>();
/** Historial fusionado (disco + descargas) de cada archivo, ya leído en esta sesión. */
const historial = new Map<string, Vela[]>();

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

/**
 * Une el historial guardado con una descarga nueva: lo nuevo manda desde su
 * primera vela y lo anterior se conserva por delante. Si entre medias hubo un
 * *split* (los cierres de la zona común no coinciden), lo antiguo se reescala
 * para que el gráfico no dé un salto.
 */
export function fusionarVelas(previas: readonly Vela[], nuevas: readonly Vela[], maximo = MAX_VELAS): Vela[] {
  if (nuevas.length === 0) return [...previas];
  const inicio = nuevas[0].time;
  const antiguas = previas.filter((vela) => vela.time < inicio);
  if (antiguas.length === 0) return [...nuevas];
  // La vela común más antigua ya estaba cerrada en las dos descargas: sirve de referencia.
  const comun = previas.find((vela) => vela.time >= inicio);
  const pareja = comun ? nuevas.find((vela) => vela.time === comun.time) : undefined;
  let factor = comun && pareja && comun.close > 0 ? pareja.close / comun.close : 1;
  if (!Number.isFinite(factor) || Math.abs(factor - 1) < 0.01) factor = 1;
  const ajustadas =
    factor === 1
      ? antiguas
      : antiguas.map((vela) => ({
          ...vela,
          open: vela.open * factor,
          high: vela.high * factor,
          low: vela.low * factor,
          close: vela.close * factor,
          volume: vela.volume / factor,
        }));
  const todas = ajustadas.concat(nuevas);
  return todas.length > maximo ? todas.slice(todas.length - maximo) : todas;
}

async function acumular(clave: string, nuevas: Vela[]): Promise<Vela[]> {
  let previas = historial.get(clave);
  if (!previas) previas = (await leerCopiaVelas(clave))?.velas ?? [];
  const fusionadas = fusionarVelas(previas, nuevas);
  historial.set(clave, fusionadas);
  return fusionadas;
}

export async function cargarVelas(
  ticker: string,
  temporalidad: TemporalidadId,
  signal?: AbortSignal,
  /** true = ignora la caché (actualización automática o «Actualizar ahora»). */
  forzar = false,
): Promise<VelasCargadas> {
  const peticion = PETICION[temporalidad];
  // 1H, 2H y 4H comparten las mismas velas de 60 min: se guardan una sola vez.
  const claveBruta = `${ticker}|${peticion.interval}|${peticion.range}`;
  const clave = `${claveBruta}|${peticion.agrupar ?? 0}`;
  const guardada = cache.get(clave);
  if (!forzar && guardada && Date.now() - guardada.at < TTL) return guardada.velas;
  try {
    const descargadas = await descargarVelas(ticker, peticion, signal);
    const brutas = isTauri() && INTRADIA.has(peticion.interval) ? await acumular(claveBruta, descargadas) : descargadas;
    guardarCopiaVelas(claveBruta, brutas);
    const finales = peticion.agrupar ? agrupar(brutas, peticion.agrupar) : brutas;
    cache.set(clave, { at: Date.now(), velas: finales });
    return finales;
  } catch (error) {
    if (signal?.aborted || forzar) throw error;
    // Sin conexión o Yahoo caído: se enseña la última copia guardada, avisando de su fecha.
    const copia = await leerCopiaVelas(claveBruta);
    if (!copia) throw error;
    const velas: VelasCargadas = peticion.agrupar ? agrupar(copia.velas, peticion.agrupar) : copia.velas;
    velas.sinConexion = copia.at;
    return velas;
  }
}

async function descargarVelas(ticker: string, peticion: Peticion, signal?: AbortSignal): Promise<Vela[]> {
  // Proveedor elegido como principal en «Fuentes de datos»: se prueba antes que Yahoo.
  const principal = principalActivo();
  if (principal) {
    const velas = await descargarDeProveedor(principal, ticker, peticion.interval, signal).catch(() => null);
    if (velas && velas.length > 0) {
      anotarFuente(ticker, nombreProveedor(principal));
      return velas;
    }
  }
  try {
    const velas = await descargarDeYahoo(ticker, peticion, signal);
    anotarFuente(ticker, "Yahoo Finance");
    return velas;
  } catch (error) {
    if (signal?.aborted) throw error;
    // Reservas: Binance para criptomonedas y los proveedores con clave del usuario.
    if (ticker.endsWith("-USD")) {
      const velas = await descargarDeBinance(ticker, peticion, signal).catch(() => null);
      if (velas && velas.length > 0) {
        anotarFuente(ticker, "Binance");
        return velas;
      }
    }
    for (const id of proveedoresActivos()) {
      if (id === principal || signal?.aborted) continue;
      const velas = await descargarDeProveedor(id, ticker, peticion.interval, signal).catch(() => null);
      if (velas && velas.length > 0) {
        anotarFuente(ticker, nombreProveedor(id));
        return velas;
      }
    }
    throw error;
  }
}

const INTERVALO_BINANCE: Record<string, string> = {
  "1m": "1m", "5m": "5m", "15m": "15m", "30m": "30m", "60m": "1h", "1d": "1d", "1wk": "1w", "1mo": "1M",
};

/** Velas de Binance (par contra USDT, el más parecido al precio en dólares). Máximo 1000 velas. */
async function descargarDeBinance(ticker: string, peticion: Peticion, signal?: AbortSignal): Promise<Vela[]> {
  const intervalo = INTERVALO_BINANCE[peticion.interval];
  if (!intervalo) return [];
  const par = `${ticker.slice(0, -4).replace(/[^A-Z0-9]/gi, "").toUpperCase()}USDT`;
  const respuesta = await pedirYahoo("binance", `/api/v3/klines?symbol=${par}&interval=${intervalo}&limit=1000`, signal);
  if (!respuesta.ok) return [];
  const filas = (await respuesta.json()) as [number, string, string, string, string, string][];
  if (!Array.isArray(filas)) return [];
  return filas.map(([abre, open, high, low, close, volume]) => ({
    time: Math.floor(abre / 1000) as UTCTimestamp,
    open: Number(open),
    high: Number(high),
    low: Number(low),
    close: Number(close),
    volume: Number(volume),
  }));
}

async function descargarDeYahoo(ticker: string, peticion: Peticion, signal?: AbortSignal): Promise<Vela[]> {
  const ruta = `/v8/finance/chart/${encodeURIComponent(ticker)}?interval=${peticion.interval}&range=${peticion.range}&includePrePost=false`;
  const respuesta = await pedirConReintentos(ruta, signal);
  if (!respuesta.ok) {
    // Para un ticker inexistente Yahoo responde 404 con el motivo en el JSON.
    const detalle = await respuesta
      .json()
      .then((cuerpo) => (cuerpo as { chart?: { error?: { description?: string } | null } }).chart?.error?.description)
      .catch(() => undefined);
    if (respuesta.status === 404) throw new Error(detalle || tr("Sin datos de mercado para {0}.", ticker));
    if (respuesta.status === 429) throw new Error(tr("Yahoo limita las peticiones ahora mismo. Espera un minuto."));
    throw new Error(tr("Yahoo no ha respondido. Prueba de nuevo en unos segundos."));
  }
  const json = (await respuesta.json()) as {
    chart?: {
      result?: {
        timestamp?: number[];
        indicators?: {
          quote?: { open?: (number | null)[]; high?: (number | null)[]; low?: (number | null)[]; close?: (number | null)[]; volume?: (number | null)[] }[];
          adjclose?: { adjclose?: (number | null)[] }[];
        };
      }[];
      error?: { description?: string } | null;
    };
  };
  const resultado = json.chart?.result?.[0];
  if (!resultado) {
    throw new Error(json.chart?.error?.description || tr("Sin datos de mercado para {0}.", ticker));
  }
  const tiempos = resultado.timestamp ?? [];
  const cita = resultado.indicators?.quote?.[0];
  const ajustados = resultado.indicators?.adjclose?.[0]?.adjclose;
  const velas: Vela[] = [];
  for (let indice = 0; indice < tiempos.length; indice += 1) {
    const open = cita?.open?.[indice];
    const high = cita?.high?.[indice];
    const low = cita?.low?.[indice];
    const close = cita?.close?.[indice];
    const time = tiempos[indice];
    if (time == null || open == null || high == null || low == null || close == null) continue;
    const ajustado = ajustados?.[indice];
    const factor = ajustado != null && close > 0 ? ajustado / close : 1;
    velas.push({
      time: time as UTCTimestamp,
      open,
      high,
      low,
      close,
      volume: cita?.volume?.[indice] ?? 0,
      ...(Math.abs(factor - 1) > 1e-6 && factor > 0 ? { adj: factor } : {}),
    });
  }
  if (velas.length === 0) throw new Error(tr("Sin velas para {0}.", ticker));
  return unirPeriodoEnCurso(velas, peticion.interval);
}

/**
 * En semanal y mensual, Yahoo añade al final una vela extra con la hora de la
 * última cotización (p. ej. «viernes 20:49») que pertenece al mismo periodo que
 * la anterior («lunes»). Esa hora cambia en cada actualización y hacía que los
 * dibujos del futuro se movieran. Se une a la vela de su periodo.
 */
export function unirPeriodoEnCurso(velas: Vela[], intervalo: string): Vela[] {
  const dias = intervalo === "1wk" ? 7 : intervalo === "1mo" ? 28 : intervalo === "3mo" ? 90 : 0;
  if (!dias || velas.length < 2) return velas;
  const ultima = velas[velas.length - 1]!;
  const previa = velas[velas.length - 2]!;
  if (Number(ultima.time) - Number(previa.time) >= dias * 86400) return velas;
  return [
    ...velas.slice(0, -2),
    {
      time: previa.time,
      open: previa.open,
      high: Math.max(previa.high, ultima.high),
      low: Math.min(previa.low, ultima.low),
      close: ultima.close,
      volume: Math.max(previa.volume, ultima.volume),
      ...(ultima.adj ? { adj: ultima.adj } : {}),
    },
  ];
}

export async function buscarEnMercado(
  consulta: string,
  pais?: Pais,
  signal?: AbortSignal,
  tipo?: TipoSimbolo,
): Promise<Simbolo[]> {
  const ruta = `/v1/finance/search?q=${encodeURIComponent(consulta)}&quotesCount=40&newsCount=0&listsCount=0`;
  const respuesta = await pedirYahoo("buscar", ruta, signal);
  if (!respuesta.ok) throw new Error(tr("No se ha podido buscar en el mercado."));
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
  if (!respuesta.ok) throw new Error(tr("Sin cotización para {0}.", ticker));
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
  if (precio === undefined) throw new Error(tr("Sin cotización para {0}.", ticker));
  const cambio = anterior === undefined ? 0 : precio - anterior;
  return { ticker, precio, cambio, cambioPct: anterior ? (cambio / anterior) * 100 : 0 };
}

// ── Dividendos y splits ──────────────────────────────────────────────────

export interface EventoCorporativo {
  tipo: "dividendo" | "split";
  /** Fecha (s, UTC). */
  time: number;
  /** Importe del dividendo, o «2:1» en un split. */
  valor: string;
}

const eventosCache = new Map<string, { at: number; eventos: EventoCorporativo[] }>();
const numeroDividendo = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 4 });

/**
 * Dividendos y splits de los últimos 20 años, con una petición pequeña (velas
 * mensuales). Se guardan en memoria 12 horas.
 */
export async function cargarEventos(ticker: string, signal?: AbortSignal): Promise<EventoCorporativo[]> {
  const guardado = eventosCache.get(ticker);
  if (guardado && Date.now() - guardado.at < 12 * 3600_000) return guardado.eventos;
  const ruta = `/v8/finance/chart/${encodeURIComponent(ticker)}?interval=1mo&range=20y&events=div%7Csplit&includePrePost=false`;
  const respuesta = await pedirYahoo("mercado", ruta, signal);
  if (!respuesta.ok) return [];
  const json = (await respuesta.json()) as {
    chart?: {
      result?: {
        events?: {
          dividends?: Record<string, { amount?: number; date?: number }>;
          splits?: Record<string, { date?: number; numerator?: number; denominator?: number; splitRatio?: string }>;
        };
      }[];
    };
  };
  const eventos: EventoCorporativo[] = [];
  const datos = json.chart?.result?.[0]?.events;
  for (const dividendo of Object.values(datos?.dividends ?? {})) {
    if (typeof dividendo.date !== "number" || typeof dividendo.amount !== "number") continue;
    eventos.push({ tipo: "dividendo", time: dividendo.date, valor: numeroDividendo.format(dividendo.amount) });
  }
  for (const split of Object.values(datos?.splits ?? {})) {
    if (typeof split.date !== "number") continue;
    const ratio = split.numerator && split.denominator ? `${split.numerator}:${split.denominator}` : (split.splitRatio ?? "").replace("/", ":");
    eventos.push({ tipo: "split", time: split.date, valor: ratio });
  }
  eventos.sort((a, b) => a.time - b.time);
  eventosCache.set(ticker, { at: Date.now(), eventos });
  return eventos;
}
