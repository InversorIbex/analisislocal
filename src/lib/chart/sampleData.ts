import type { UTCTimestamp } from "lightweight-charts";
import type { TemporalidadId } from "@/types/chart";
import type { Vela } from "@/types/market";

const AMPLITUD: Record<TemporalidadId, number> = {
  "1m": 0.0011,
  "5m": 0.002,
  "15m": 0.0032,
  "30m": 0.0046,
  "1H": 0.0065,
  "2H": 0.009,
  "4H": 0.013,
  "1D": 0.016,
  "1W": 0.032,
  "1M": 0.055,
};

const CANTIDAD: Record<TemporalidadId, number> = {
  "1m": 390,
  "5m": 468,
  "15m": 416,
  "30m": 390,
  "1H": 336,
  "2H": 280,
  "4H": 240,
  "1D": 280,
  "1W": 180,
  "1M": 96,
};

const SEGUNDOS: Partial<Record<TemporalidadId, number>> = {
  "1m": 60,
  "5m": 300,
  "15m": 900,
  "30m": 1800,
  "1H": 3600,
  "2H": 7200,
  "4H": 14400,
};

export function esIntradia(temporalidad: TemporalidadId): boolean {
  return temporalidad !== "1D" && temporalidad !== "1W" && temporalidad !== "1M";
}

export function semillaDeTicker(ticker: string): number {
  let hash = 2166136261;
  for (const caracter of ticker) {
    hash ^= caracter.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function aleatorioDe(semilla: number) {
  let estado = semilla >>> 0;
  return () => {
    estado = (estado + 0x6d2b79f5) | 0;
    let valor = Math.imul(estado ^ (estado >>> 15), 1 | estado);
    valor = (valor + Math.imul(valor ^ (valor >>> 7), 61 | valor)) ^ valor;
    return ((valor ^ (valor >>> 14)) >>> 0) / 4294967296;
  };
}

function redondear(valor: number): number {
  return Math.round(valor * 100) / 100;
}

function tiemposDiarios(cantidad: number): number[] {
  const fechas: number[] = [];
  const dia = new Date(Date.UTC(2026, 10, 30));
  while (fechas.length < cantidad) {
    const semana = dia.getUTCDay();
    if (semana !== 0 && semana !== 6) fechas.push(Math.floor(dia.getTime() / 1000));
    dia.setUTCDate(dia.getUTCDate() - 1);
  }
  return fechas.reverse();
}

function tiemposSemanales(cantidad: number): number[] {
  const fechas: number[] = [];
  const dia = new Date(Date.UTC(2026, 10, 27));
  while (fechas.length < cantidad) {
    fechas.push(Math.floor(dia.getTime() / 1000));
    dia.setUTCDate(dia.getUTCDate() - 7);
  }
  return fechas.reverse();
}

function tiemposMensuales(cantidad: number): number[] {
  const fechas: number[] = [];
  const dia = new Date(Date.UTC(2026, 10, 1));
  while (fechas.length < cantidad) {
    fechas.push(Math.floor(dia.getTime() / 1000));
    dia.setUTCMonth(dia.getUTCMonth() - 1);
  }
  return fechas.reverse();
}

function tiemposIntradia(temporalidad: TemporalidadId): number[] {
  const paso = (SEGUNDOS[temporalidad] ?? 60) * 1000;
  const cantidad = CANTIDAD[temporalidad];
  const fechas: number[] = [];
  let cursor = Date.UTC(2026, 10, 30, 21, 0, 0);
  let guardia = 0;
  while (fechas.length < cantidad && guardia < 200_000) {
    guardia += 1;
    const fecha = new Date(cursor);
    const semana = fecha.getUTCDay();
    const minutos = fecha.getUTCHours() * 60 + fecha.getUTCMinutes();
    if (semana !== 0 && semana !== 6 && minutos >= 14 * 60 + 30 && minutos <= 21 * 60) {
      fechas.push(Math.floor(cursor / 1000));
    }
    cursor -= paso;
  }
  return fechas.reverse();
}

function tiemposDe(temporalidad: TemporalidadId): number[] {
  if (esIntradia(temporalidad)) return tiemposIntradia(temporalidad);
  if (temporalidad === "1W") return tiemposSemanales(CANTIDAD["1W"]);
  if (temporalidad === "1M") return tiemposMensuales(CANTIDAD["1M"]);
  return tiemposDiarios(CANTIDAD["1D"]);
}

/** Serie determinista. Si se pasan tiempos, el eje queda alineado con otra serie. */
export function generarSerie(
  ticker: string,
  temporalidad: TemporalidadId,
  tiemposBase?: number[],
): Vela[] {
  const tiempos = tiemposBase ?? tiemposDe(temporalidad);
  const aleatorio = aleatorioDe(semillaDeTicker(`${ticker}:${temporalidad}`));
  let precio = 18 + (semillaDeTicker(ticker) % 24_000) / 100;
  const amplitud = AMPLITUD[temporalidad];
  const volumenBase = esIntradia(temporalidad) ? 120_000 : 1_800_000;

  return tiempos.map((time) => {
    const open = precio;
    const close = Math.max(1, open * (1 + (aleatorio() - 0.48) * amplitud));
    const high = Math.max(open, close) + open * amplitud * aleatorio() * 0.65;
    const low = Math.max(0.5, Math.min(open, close) - open * amplitud * aleatorio() * 0.65);
    const volume = Math.round(volumenBase * (0.35 + aleatorio() * 1.4));
    precio = close;
    return {
      time: time as UTCTimestamp,
      open: redondear(open),
      high: redondear(high),
      low: redondear(low),
      close: redondear(close),
      volume,
    };
  });
}
