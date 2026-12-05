import { useSyncExternalStore } from "react";
import type { UTCTimestamp } from "lightweight-charts";
import { almacen } from "@/lib/almacen";
import { pedirYahoo } from "@/lib/market/peticion";
import type { Vela } from "@/types/market";

import { tr } from "@/i18n";

/**
 * Proveedores de datos de reserva con clave gratuita (el usuario se registra y
 * pega su clave). Se usan si Yahoo no responde, o siempre primero si el usuario
 * elige uno como principal.
 *
 * Los intervalos llegan con el nombre de Yahoo (1m, 5m, 15m, 30m, 60m, 1d, 1wk, 1mo).
 */

export type ProveedorId = "twelvedata" | "alphavantage" | "finnhub" | "tiingo";

export interface InfoProveedor {
  id: ProveedorId;
  nombre: string;
  registro: string;
  cubre: string;
  limite: string;
}

export const PROVEEDORES: InfoProveedor[] = [
  {
    id: "twelvedata",
    nombre: tr("Twelve Data"),
    registro: "https://twelvedata.com/register",
    cubre: tr("EE. UU., divisas y cripto; algunas bolsas europeas según el plan. Diario e intradía."),
    limite: tr("Gratis: 800 peticiones al día, 8 por minuto."),
  },
  {
    id: "alphavantage",
    nombre: tr("Alpha Vantage"),
    registro: "https://www.alphavantage.co/support/#api-key",
    cubre: tr("EE. UU., Londres (.L), Xetra (.DE) y Toronto (.TO). Diario, semanal, mensual e intradía."),
    limite: tr("Gratis: 25 peticiones al día."),
  },
  {
    id: "finnhub",
    nombre: tr("Finnhub"),
    registro: "https://finnhub.io/register",
    cubre: tr("Muchas bolsas con el mismo ticker que Yahoo. Las velas históricas pueden no estar en el plan gratuito."),
    limite: tr("Gratis: 60 peticiones por minuto."),
  },
  {
    id: "tiingo",
    nombre: tr("Tiingo"),
    registro: "https://www.tiingo.com/account/api/token",
    cubre: tr("Acciones y ETF de EE. UU. Diario (con ajuste por dividendos) e intradía."),
    limite: tr("Gratis: 1000 peticiones al día, 50 por hora."),
  },
];

// ── Claves y preferencias (se guardan en el equipo, nunca salen salvo hacia su proveedor) ──

export interface ConfigProveedores {
  claves: Partial<Record<ProveedorId, string>>;
  /** Si tiene valor, se pide a este proveedor antes que a Yahoo. */
  principal: ProveedorId | null;
}

const CLAVE = "vistalocal.proveedores.v1";

function leer(): ConfigProveedores {
  try {
    const crudo = JSON.parse(almacen.getItem(CLAVE) ?? "{}") as Partial<ConfigProveedores>;
    return {
      claves: crudo.claves && typeof crudo.claves === "object" ? crudo.claves : {},
      principal: PROVEEDORES.some((item) => item.id === crudo.principal) ? (crudo.principal as ProveedorId) : null,
    };
  } catch {
    return { claves: {}, principal: null };
  }
}

let config = leer();
const oyentes = new Set<() => void>();

export function useProveedores(): ConfigProveedores {
  return useSyncExternalStore(
    (aviso) => {
      oyentes.add(aviso);
      return () => oyentes.delete(aviso);
    },
    () => config,
    () => config,
  );
}

function guardar(nueva: ConfigProveedores) {
  config = nueva;
  almacen.setItem(CLAVE, JSON.stringify(nueva));
  for (const aviso of oyentes) aviso();
}

export function fijarClave(id: ProveedorId, clave: string) {
  const claves = { ...config.claves, [id]: clave.trim() };
  if (!claves[id]) delete claves[id];
  guardar({ claves, principal: config.principal && claves[config.principal] ? config.principal : null });
}

export function fijarPrincipal(id: ProveedorId | null) {
  guardar({ ...config, principal: id });
}

/** Proveedores con clave, en el orden en que se prueban (el principal primero). */
export function proveedoresActivos(): ProveedorId[] {
  const conClave = PROVEEDORES.map((item) => item.id).filter((id) => config.claves[id]);
  return config.principal && conClave.includes(config.principal)
    ? [config.principal, ...conClave.filter((id) => id !== config.principal)]
    : conClave;
}

export function principalActivo(): ProveedorId | null {
  return config.principal && config.claves[config.principal] ? config.principal : null;
}

export function nombreProveedor(id: string): string {
  return PROVEEDORES.find((item) => item.id === id)?.nombre ?? id;
}

// ── Fuente usada en cada gráfico (para mostrarla en la barra inferior) ──

const fuentes = new Map<string, string>();
let versionFuentes = 0;
const oyentesFuentes = new Set<() => void>();

export function anotarFuente(ticker: string, fuente: string) {
  if (fuentes.get(ticker) === fuente) return;
  fuentes.set(ticker, fuente);
  versionFuentes += 1;
  for (const aviso of oyentesFuentes) aviso();
}

export function useFuente(ticker: string): string | undefined {
  useSyncExternalStore(
    (aviso) => {
      oyentesFuentes.add(aviso);
      return () => oyentesFuentes.delete(aviso);
    },
    () => versionFuentes,
    () => versionFuentes,
  );
  return fuentes.get(ticker);
}

// ── Descarga ──────────────────────────────────────────────────────────────

class SinCobertura extends Error {}

const DIA = 86400;
const DESDE: Record<string, number> = {
  "1m": 5 * DIA, "5m": 30 * DIA, "15m": 60 * DIA, "30m": 60 * DIA, "60m": 365 * DIA,
  "1d": 10 * 365 * DIA, "1wk": 20 * 365 * DIA, "1mo": 20 * 365 * DIA,
};

function fechaISO(segundos: number): string {
  return new Date(segundos * 1000).toISOString().slice(0, 10);
}

/** «2026-12-04 15:30:00» en una zona horaria → segundos UTC. */
function aUTC(texto: string, zona = "UTC"): number {
  const [fecha, hora = "00:00:00"] = texto.trim().split(/[ T]/);
  const [a, m, d] = (fecha ?? "").split("-").map(Number);
  const [h, mi, s] = hora.replace("Z", "").split(":").map(Number);
  const comoUTC = Date.UTC(a ?? 1970, (m ?? 1) - 1, d ?? 1, h ?? 0, mi ?? 0, Math.floor(s ?? 0));
  if (zona === "UTC") return comoUTC / 1000;
  // Diferencia entre la hora de esa zona y UTC en ese momento.
  const partes = new Intl.DateTimeFormat("en-US", {
    timeZone: zona,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(new Date(comoUTC));
  const v = (tipo: string) => Number(partes.find((p) => p.type === tipo)?.value ?? 0);
  const enZona = Date.UTC(v("year"), v("month") - 1, v("day"), v("hour"), v("minute"), v("second"));
  return (comoUTC - (enZona - comoUTC)) / 1000;
}

const SUFIJO_TWELVE: Record<string, string> = {
  MC: "BME", DE: "XETR", PA: "Euronext", AS: "Euronext", BR: "Euronext", LS: "Euronext",
  MI: "MTA", SW: "SIX", L: "LSE", TO: "TSX",
};
const SUFIJO_ALPHA: Record<string, string> = { L: "LON", DE: "DEX", TO: "TRT" };

function partir(ticker: string): { base: string; sufijo: string | null } {
  const punto = ticker.lastIndexOf(".");
  if (punto <= 0) return { base: ticker, sufijo: null };
  return { base: ticker.slice(0, punto), sufijo: ticker.slice(punto + 1) };
}

function esEspecial(ticker: string): boolean {
  return ticker.startsWith("^") || ticker.endsWith("=F");
}

function ordenar(velas: Vela[]): Vela[] {
  const unicas = new Map<number, Vela>();
  for (const vela of velas) {
    if ([vela.open, vela.high, vela.low, vela.close].every((n) => Number.isFinite(n) && n > 0)) unicas.set(Number(vela.time), vela);
  }
  return [...unicas.values()].sort((a, b) => Number(a.time) - Number(b.time));
}

async function pedirJson(servicio: Parameters<typeof pedirYahoo>[0], ruta: string, signal?: AbortSignal): Promise<unknown> {
  const respuesta = await pedirYahoo(servicio, ruta, signal);
  const cuerpo = await respuesta.json().catch(() => null);
  if (!respuesta.ok) {
    const texto =
      (cuerpo as { message?: string; error?: string; detail?: string } | null)?.message ??
      (cuerpo as { error?: string } | null)?.error ??
      (cuerpo as { detail?: string } | null)?.detail;
    throw new Error(texto || tr("Error {0}", respuesta.status));
  }
  return cuerpo;
}

async function twelveData(clave: string, ticker: string, intervalo: string, signal?: AbortSignal): Promise<Vela[]> {
  const mapa: Record<string, string> = {
    "1m": "1min", "5m": "5min", "15m": "15min", "30m": "30min", "60m": "1h", "1d": "1day", "1wk": "1week", "1mo": "1month",
  };
  if (esEspecial(ticker) || !mapa[intervalo]) throw new SinCobertura();
  let simbolo: string;
  let bolsa = "";
  if (ticker.endsWith("-USD")) simbolo = `${ticker.slice(0, -4)}/USD`;
  else if (ticker.endsWith("=X")) simbolo = `${ticker.slice(0, 3)}/${ticker.slice(3, 6)}`;
  else {
    const { base, sufijo } = partir(ticker);
    if (sufijo && !SUFIJO_TWELVE[sufijo]) throw new SinCobertura();
    simbolo = base.replace("-", ".");
    if (sufijo) bolsa = `&exchange=${encodeURIComponent(SUFIJO_TWELVE[sufijo]!)}`;
  }
  const ruta = `/time_series?symbol=${encodeURIComponent(simbolo)}${bolsa}&interval=${mapa[intervalo]}&outputsize=5000&order=asc&timezone=UTC&apikey=${encodeURIComponent(clave)}`;
  const json = (await pedirJson("twelvedata", ruta, signal)) as {
    status?: string;
    message?: string;
    values?: { datetime: string; open: string; high: string; low: string; close: string; volume?: string }[];
  };
  if (json.status === "error") throw new Error(json.message ?? tr("Twelve Data no tiene datos para este símbolo."));
  return ordenar(
    (json.values ?? []).map((fila) => ({
      time: aUTC(fila.datetime) as UTCTimestamp,
      open: Number(fila.open),
      high: Number(fila.high),
      low: Number(fila.low),
      close: Number(fila.close),
      volume: Number(fila.volume ?? 0),
    })),
  );
}

async function alphaVantage(clave: string, ticker: string, intervalo: string, signal?: AbortSignal): Promise<Vela[]> {
  if (esEspecial(ticker) || ticker.endsWith("-USD") || ticker.endsWith("=X")) throw new SinCobertura();
  const { base, sufijo } = partir(ticker);
  if (sufijo && !SUFIJO_ALPHA[sufijo]) throw new SinCobertura();
  const simbolo = `${base.replace("-", ".")}${sufijo ? `.${SUFIJO_ALPHA[sufijo]}` : ""}`;
  const intradia: Record<string, string> = { "1m": "1min", "5m": "5min", "15m": "15min", "30m": "30min", "60m": "60min" };
  const funcion = intradia[intervalo]
    ? `TIME_SERIES_INTRADAY&interval=${intradia[intervalo]}`
    : intervalo === "1wk"
      ? "TIME_SERIES_WEEKLY"
      : intervalo === "1mo"
        ? "TIME_SERIES_MONTHLY"
        : "TIME_SERIES_DAILY";
  const pedir = async (tamano: string) =>
    (await pedirJson(
      "alphavantage",
      `/query?function=${funcion}&symbol=${encodeURIComponent(simbolo)}${tamano}&apikey=${encodeURIComponent(clave)}`,
      signal,
    )) as Record<string, unknown>;
  let json = await pedir(funcion.startsWith("TIME_SERIES_WEEKLY") || funcion.startsWith("TIME_SERIES_MONTHLY") ? "" : "&outputsize=full");
  // En el plan gratuito «full» puede no estar: se pide la versión corta (100 velas).
  if (!Object.keys(json).some((k) => k.includes("Series")) && JSON.stringify(json).toLowerCase().includes("premium")) {
    json = await pedir("&outputsize=compact");
  }
  const clave2 = Object.keys(json).find((k) => k.includes("Series"));
  if (!clave2) {
    const aviso = (json["Error Message"] ?? json["Note"] ?? json["Information"]) as string | undefined;
    throw new Error(aviso ?? tr("Alpha Vantage no tiene datos para este símbolo."));
  }
  const zona = intradia[intervalo] ? "America/New_York" : "UTC";
  const serie = json[clave2] as Record<string, Record<string, string>>;
  return ordenar(
    Object.entries(serie).map(([fecha, fila]) => ({
      time: aUTC(fecha, zona) as UTCTimestamp,
      open: Number(fila["1. open"]),
      high: Number(fila["2. high"]),
      low: Number(fila["3. low"]),
      close: Number(fila["4. close"]),
      volume: Number(fila["5. volume"] ?? 0),
    })),
  );
}

async function finnhub(clave: string, ticker: string, intervalo: string, signal?: AbortSignal): Promise<Vela[]> {
  const mapa: Record<string, string> = { "1m": "1", "5m": "5", "15m": "15", "30m": "30", "60m": "60", "1d": "D", "1wk": "W", "1mo": "M" };
  if (esEspecial(ticker) || ticker.endsWith("-USD") || ticker.endsWith("=X") || !mapa[intervalo]) throw new SinCobertura();
  const { base, sufijo } = partir(ticker);
  const simbolo = sufijo ? ticker : base.replace("-", ".");
  const hasta = Math.floor(Date.now() / 1000);
  const desde = hasta - (DESDE[intervalo] ?? 365 * DIA);
  const json = (await pedirJson(
    "finnhub",
    `/api/v1/stock/candle?symbol=${encodeURIComponent(simbolo)}&resolution=${mapa[intervalo]}&from=${desde}&to=${hasta}&token=${encodeURIComponent(clave)}`,
    signal,
  )) as { s?: string; t?: number[]; o?: number[]; h?: number[]; l?: number[]; c?: number[]; v?: number[]; error?: string };
  if (json.error) throw new Error(json.error);
  if (json.s !== "ok" || !json.t) throw new Error(tr("Finnhub no tiene datos para este símbolo."));
  return ordenar(
    json.t.map((t, i) => ({
      time: t as UTCTimestamp,
      open: json.o?.[i] ?? 0,
      high: json.h?.[i] ?? 0,
      low: json.l?.[i] ?? 0,
      close: json.c?.[i] ?? 0,
      volume: json.v?.[i] ?? 0,
    })),
  );
}

async function tiingo(clave: string, ticker: string, intervalo: string, signal?: AbortSignal): Promise<Vela[]> {
  const { sufijo } = partir(ticker);
  if (esEspecial(ticker) || sufijo || ticker.endsWith("-USD") || ticker.endsWith("=X")) throw new SinCobertura();
  const simbolo = encodeURIComponent(ticker.toLowerCase());
  const desde = fechaISO(Date.now() / 1000 - (DESDE[intervalo] ?? 365 * DIA));
  const token = encodeURIComponent(clave);
  const intradia: Record<string, string> = { "1m": "1min", "5m": "5min", "15m": "15min", "30m": "30min", "60m": "1hour" };
  if (intradia[intervalo]) {
    const filas = (await pedirJson(
      "tiingo",
      `/iex/${simbolo}/prices?startDate=${desde}&resampleFreq=${intradia[intervalo]}&columns=open,high,low,close,volume&token=${token}`,
      signal,
    )) as { date: string; open: number; high: number; low: number; close: number; volume?: number }[];
    return ordenar(
      (Array.isArray(filas) ? filas : []).map((fila) => ({
        time: Math.floor(Date.parse(fila.date) / 1000) as UTCTimestamp,
        open: fila.open,
        high: fila.high,
        low: fila.low,
        close: fila.close,
        volume: fila.volume ?? 0,
      })),
    );
  }
  const frecuencia = intervalo === "1wk" ? "weekly" : intervalo === "1mo" ? "monthly" : "daily";
  const filas = (await pedirJson(
    "tiingo",
    `/tiingo/daily/${simbolo}/prices?startDate=${desde}&resampleFreq=${frecuencia}&token=${token}`,
    signal,
  )) as { date: string; open: number; high: number; low: number; close: number; volume: number; adjClose?: number }[];
  return ordenar(
    (Array.isArray(filas) ? filas : []).map((fila) => {
      const factor = fila.adjClose && fila.close ? fila.adjClose / fila.close : 1;
      return {
        time: Math.floor(Date.parse(fila.date) / 1000) as UTCTimestamp,
        open: fila.open,
        high: fila.high,
        low: fila.low,
        close: fila.close,
        volume: fila.volume ?? 0,
        ...(Math.abs(factor - 1) > 1e-6 ? { adj: factor } : {}),
      };
    }),
  );
}

const DESCARGAS: Record<ProveedorId, (clave: string, ticker: string, intervalo: string, signal?: AbortSignal) => Promise<Vela[]>> = {
  twelvedata: twelveData,
  alphavantage: alphaVantage,
  finnhub,
  tiingo,
};

/** Velas de un proveedor. Devuelve null si ese proveedor no cubre el símbolo o el intervalo. */
export async function descargarDeProveedor(
  id: ProveedorId,
  ticker: string,
  intervalo: string,
  signal?: AbortSignal,
): Promise<Vela[] | null> {
  const clave = config.claves[id];
  if (!clave) return null;
  try {
    return await DESCARGAS[id](clave, ticker, intervalo, signal);
  } catch (error) {
    if (error instanceof SinCobertura) return null;
    throw error;
  }
}

/** Prueba una clave pidiendo unas velas diarias de AAPL. Devuelve un texto para el usuario. */
export async function probarClave(id: ProveedorId, clave: string): Promise<{ ok: boolean; texto: string }> {
  try {
    const velas = await DESCARGAS[id](clave.trim(), "AAPL", "1d");
    const ultima = velas[velas.length - 1];
    if (!ultima) return { ok: false, texto: tr("La clave responde, pero sin velas.") };
    return {
      ok: true,
      texto: tr("Funciona: {0} velas diarias de AAPL, última del {1} (cierre {2}).", velas.length, fechaISO(Number(ultima.time)), ultima.close.toFixed(2)),
    };
  } catch (error) {
    return { ok: false, texto: error instanceof Error ? error.message : tr("No responde.") };
  }
}
