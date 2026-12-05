import { adx, ema, estocastico, macd, rsi, sma } from "@/lib/chart/calcular";
import { logicoDeTiempo, pasosExtremos } from "@/lib/drawings/geometry";
import type { PuntoDibujo } from "@/types/drawing";
import type { Vela } from "@/types/market";

import { LOCALE, tr } from "@/i18n";

/**
 * Motor de condiciones técnicas, compartido por las alertas avanzadas y el
 * escáner. Todo son funciones puras sobre un array de velas: la condición se
 * evalúa en la última vela (o en la que se indique).
 */

/** Valor que se compara: el precio, un número fijo, un indicador o una línea dibujada. */
export type Operando =
  | { tipo: "precio" }
  | { tipo: "valor"; valor: number }
  | { tipo: "sma"; periodo: number }
  | { tipo: "ema"; periodo: number }
  | { tipo: "rsi"; periodo: number }
  | { tipo: "macd" }
  | { tipo: "macdSenal" }
  | { tipo: "stoch"; periodo: number }
  | { tipo: "adx"; periodo: number }
  | { tipo: "volumen" }
  | { tipo: "volumenMedio"; periodo: number }
  /** Máximo / mínimo de las N velas anteriores (sin contar la actual). */
  | { tipo: "maximo"; periodo: number }
  | { tipo: "minimo"; periodo: number }
  /** Variación en % respecto al cierre de hace N velas. */
  | { tipo: "variacion"; periodo: number }
  /** Línea dibujada (tendencia, rayo…): su precio en cada vela. */
  | { tipo: "linea"; puntos: PuntoDibujo[]; logaritmica?: boolean };

export type TipoOperando = Operando["tipo"];

export type Comparador = "mayor" | "menor" | "cruzaArriba" | "cruzaAbajo" | "cruza";

export type PatronVela =
  | "envolventeAlcista"
  | "envolventeBajista"
  | "martillo"
  | "estrellaFugaz"
  | "doji"
  | "estrellaManana"
  | "estrellaTarde";

export type Condicion =
  | { tipo: "comparar"; a: Operando; op: Comparador; b: Operando; /** Multiplica a `b` (p. ej. volumen > 2 × su media). */ factor?: number }
  | { tipo: "patron"; patron: PatronVela };

// ── Catálogos para los menús ─────────────────────────────────────────────

export const OPERANDOS: { tipo: TipoOperando; etiqueta: string; periodo?: number }[] = [
  { tipo: "precio", etiqueta: tr("Precio (cierre)") },
  { tipo: "valor", etiqueta: tr("Valor fijo") },
  { tipo: "sma", etiqueta: tr("Media simple (SMA)"), periodo: 50 },
  { tipo: "ema", etiqueta: tr("Media exponencial (EMA)"), periodo: 21 },
  { tipo: "rsi", etiqueta: "RSI", periodo: 14 },
  { tipo: "macd", etiqueta: tr("MACD (línea)") },
  { tipo: "macdSenal", etiqueta: tr("MACD (señal)") },
  { tipo: "stoch", etiqueta: tr("Estocástico %K"), periodo: 14 },
  { tipo: "adx", etiqueta: "ADX", periodo: 14 },
  { tipo: "volumen", etiqueta: tr("Volumen") },
  { tipo: "volumenMedio", etiqueta: tr("Volumen medio"), periodo: 20 },
  { tipo: "maximo", etiqueta: tr("Máximo de N velas"), periodo: 252 },
  { tipo: "minimo", etiqueta: tr("Mínimo de N velas"), periodo: 252 },
  { tipo: "variacion", etiqueta: tr("Variación % en N velas"), periodo: 1 },
];

export const COMPARADORES: { id: Comparador; etiqueta: string; simbolo: string }[] = [
  { id: "mayor", etiqueta: tr("Mayor que"), simbolo: ">" },
  { id: "menor", etiqueta: tr("Menor que"), simbolo: "<" },
  { id: "cruzaArriba", etiqueta: tr("Cruza al alza"), simbolo: "cruza al alza" },
  { id: "cruzaAbajo", etiqueta: tr("Cruza a la baja"), simbolo: "cruza a la baja" },
  { id: "cruza", etiqueta: tr("Cruza (cualquier sentido)"), simbolo: "cruza" },
];

export const PATRONES_VELA: { id: PatronVela; etiqueta: string }[] = [
  { id: "envolventeAlcista", etiqueta: tr("Envolvente alcista") },
  { id: "envolventeBajista", etiqueta: tr("Envolvente bajista") },
  { id: "martillo", etiqueta: tr("Martillo") },
  { id: "estrellaFugaz", etiqueta: tr("Estrella fugaz") },
  { id: "doji", etiqueta: tr("Doji") },
  { id: "estrellaManana", etiqueta: tr("Estrella de la mañana") },
  { id: "estrellaTarde", etiqueta: tr("Estrella de la tarde") },
];

export function operandoPorDefecto(tipo: TipoOperando): Operando {
  const info = OPERANDOS.find((item) => item.tipo === tipo);
  switch (tipo) {
    case "valor":
      return { tipo, valor: 0 };
    case "sma":
    case "ema":
    case "rsi":
    case "stoch":
    case "adx":
    case "volumenMedio":
    case "maximo":
    case "minimo":
    case "variacion":
      return { tipo, periodo: info?.periodo ?? 14 };
    case "linea":
      return { tipo, puntos: [] };
    default:
      return { tipo } as Operando;
  }
}

export function tienePeriodo(operando: Operando): operando is Extract<Operando, { periodo: number }> {
  return "periodo" in operando;
}

// ── Textos ───────────────────────────────────────────────────────────────

const numero = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 4 });

export function describirOperando(operando: Operando): string {
  switch (operando.tipo) {
    case "precio":
      return "Precio";
    case "valor":
      return numero.format(operando.valor);
    case "sma":
      return `SMA(${operando.periodo})`;
    case "ema":
      return `EMA(${operando.periodo})`;
    case "rsi":
      return `RSI(${operando.periodo})`;
    case "macd":
      return "MACD";
    case "macdSenal":
      return tr("señal MACD");
    case "stoch":
      return tr("Estocástico({0})", operando.periodo);
    case "adx":
      return `ADX(${operando.periodo})`;
    case "volumen":
      return "Volumen";
    case "volumenMedio":
      return tr("volumen medio({0})", operando.periodo);
    case "maximo":
      return tr("máximo de {0} velas", operando.periodo);
    case "minimo":
      return tr("mínimo de {0} velas", operando.periodo);
    case "variacion":
      return operando.periodo === 1 ? tr("Variación %") : tr("Variación % ({0} velas)", operando.periodo);
    case "linea":
      return tr("la línea dibujada");
  }
}

export function describirCondicion(condicion: Condicion): string {
  if (condicion.tipo === "patron") {
    return tr("Patrón: {0}", PATRONES_VELA.find((item) => item.id === condicion.patron)?.etiqueta ?? condicion.patron);
  }
  const simbolo = COMPARADORES.find((item) => item.id === condicion.op)?.simbolo ?? condicion.op;
  const factor = condicion.factor && condicion.factor !== 1 ? `${numero.format(condicion.factor)} × ` : "";
  return `${describirOperando(condicion.a)} ${simbolo} ${factor}${describirOperando(condicion.b)}`;
}

// ── Cálculo ──────────────────────────────────────────────────────────────

type Serie = readonly (number | null)[];

function claveOperando(operando: Operando): string {
  return JSON.stringify(operando);
}

/** Valores del operando en cada vela. */
export function serieOperando(velas: readonly Vela[], operando: Operando): Serie {
  const cierres = velas.map((vela) => vela.close);
  switch (operando.tipo) {
    case "precio":
      return cierres;
    case "valor":
      return velas.map(() => operando.valor);
    case "sma":
      return sma(cierres, operando.periodo);
    case "ema":
      return ema(cierres, operando.periodo);
    case "rsi":
      return rsi(cierres, operando.periodo);
    case "macd":
      return macd(cierres).linea;
    case "macdSenal":
      return macd(cierres).senal;
    case "stoch":
      return estocastico([...velas], operando.periodo).k;
    case "adx":
      return adx([...velas], operando.periodo).adx;
    case "volumen":
      return velas.map((vela) => vela.volume);
    case "volumenMedio":
      return sma(
        velas.map((vela) => vela.volume),
        operando.periodo,
      );
    case "maximo":
      return extremoAnterior(velas, operando.periodo, true);
    case "minimo":
      return extremoAnterior(velas, operando.periodo, false);
    case "variacion":
      return velas.map((vela, indice) => {
        const previa = velas[indice - operando.periodo];
        return previa && previa.close ? ((vela.close - previa.close) / previa.close) * 100 : null;
      });
    case "linea":
      return serieLinea(velas, operando.puntos, operando.logaritmica);
  }
}

function extremoAnterior(velas: readonly Vela[], periodo: number, maximo: boolean): Serie {
  // Ventana deslizante con cola monótona: O(n) aunque el periodo sea de 252 velas.
  const salida: (number | null)[] = velas.map(() => null);
  const cola: number[] = [];
  const valor = (i: number) => (maximo ? velas[i]!.high : velas[i]!.low);
  const mejor = (a: number, b: number) => (maximo ? a >= b : a <= b);
  for (let i = 0; i < velas.length; i += 1) {
    // En la vela i, la ventana son las velas [i - periodo, i - 1].
    while (cola.length && cola[0]! < i - periodo) cola.shift();
    if (i >= periodo && cola.length) salida[i] = valor(cola[0]!);
    while (cola.length && mejor(valor(i), valor(cola[cola.length - 1]!))) cola.pop();
    cola.push(i);
  }
  return salida;
}

/**
 * Precio de una línea de dos puntos en cada vela. Como en el gráfico, la recta
 * va por índice de vela (no por tiempo), así que los fines de semana no la
 * tuercen; con escala logarítmica la recta se traza sobre el logaritmo.
 */
export function serieLinea(velas: readonly Vela[], puntos: readonly PuntoDibujo[], logaritmica = false): Serie {
  const [a, b] = puntos;
  if (!a) return velas.map(() => null);
  if (!b || a.time === b.time) return velas.map(() => a.price);
  const tiempos = velas.map((vela) => Number(vela.time));
  const pasos = pasosExtremos(tiempos);
  const xa = logicoDeTiempo(tiempos, pasos, a.time);
  const xb = logicoDeTiempo(tiempos, pasos, b.time);
  if (xa === null || xb === null || xa === xb) return velas.map(() => null);
  const ya = logaritmica && a.price > 0 && b.price > 0 ? Math.log(a.price) : a.price;
  const yb = logaritmica && a.price > 0 && b.price > 0 ? Math.log(b.price) : b.price;
  const usarLog = logaritmica && a.price > 0 && b.price > 0;
  const pendiente = (yb - ya) / (xb - xa);
  return velas.map((_, indice) => {
    const y = ya + pendiente * (indice - xa);
    return usarLog ? Math.exp(y) : y;
  });
}

/** Calcula series una sola vez aunque varias condiciones usen el mismo indicador. */
export class Evaluador {
  private readonly series = new Map<string, Serie>();

  constructor(readonly velas: readonly Vela[]) {}

  serie(operando: Operando): Serie {
    const clave = claveOperando(operando);
    let serie = this.series.get(clave);
    if (!serie) {
      serie = serieOperando(this.velas, operando);
      this.series.set(clave, serie);
    }
    return serie;
  }

  valor(operando: Operando, indice = this.velas.length - 1): number | null {
    return this.serie(operando)[indice] ?? null;
  }

  cumple(condicion: Condicion, indice = this.velas.length - 1): boolean {
    if (indice < 0) return false;
    if (condicion.tipo === "patron") return esPatron(this.velas, indice, condicion.patron);
    const factor = condicion.factor ?? 1;
    const a = this.valor(condicion.a, indice);
    const bBase = this.valor(condicion.b, indice);
    if (a === null || bBase === null) return false;
    const b = bBase * factor;
    if (condicion.op === "mayor") return a > b;
    if (condicion.op === "menor") return a < b;
    const aPrev = this.valor(condicion.a, indice - 1);
    const bPrevBase = this.valor(condicion.b, indice - 1);
    if (aPrev === null || bPrevBase === null) return false;
    const bPrev = bPrevBase * factor;
    const alza = aPrev <= bPrev && a > b;
    const baja = aPrev >= bPrev && a < b;
    if (condicion.op === "cruzaArriba") return alza;
    if (condicion.op === "cruzaAbajo") return baja;
    return alza || baja;
  }

  /** Todas las condiciones a la vez (Y lógico). Sin condiciones no se cumple nada. */
  cumpleTodas(condiciones: readonly Condicion[], indice = this.velas.length - 1): boolean {
    return condiciones.length > 0 && condiciones.every((condicion) => this.cumple(condicion, indice));
  }
}

// ── Patrones de velas ────────────────────────────────────────────────────

function cuerpo(vela: Vela) {
  return Math.abs(vela.close - vela.open);
}

function rango(vela: Vela) {
  return vela.high - vela.low;
}

const alcista = (vela: Vela) => vela.close > vela.open;
const bajista = (vela: Vela) => vela.close < vela.open;

export function esPatron(velas: readonly Vela[], indice: number, patron: PatronVela): boolean {
  const v = velas[indice];
  const p = velas[indice - 1];
  const pp = velas[indice - 2];
  if (!v || rango(v) <= 0) return false;
  const sombraSup = v.high - Math.max(v.open, v.close);
  const sombraInf = Math.min(v.open, v.close) - v.low;
  switch (patron) {
    case "doji":
      return cuerpo(v) <= rango(v) * 0.1;
    case "martillo":
      return cuerpo(v) > 0 && sombraInf >= cuerpo(v) * 2 && sombraSup <= cuerpo(v) * 0.5 && !!p && p.close < (pp?.close ?? p.open);
    case "estrellaFugaz":
      return cuerpo(v) > 0 && sombraSup >= cuerpo(v) * 2 && sombraInf <= cuerpo(v) * 0.5 && !!p && p.close > (pp?.close ?? p.open);
    case "envolventeAlcista":
      return !!p && bajista(p) && alcista(v) && v.open <= p.close && v.close >= p.open && cuerpo(v) > cuerpo(p);
    case "envolventeBajista":
      return !!p && alcista(p) && bajista(v) && v.open >= p.close && v.close <= p.open && cuerpo(v) > cuerpo(p);
    case "estrellaManana":
      return (
        !!p && !!pp && bajista(pp) && cuerpo(pp) > rango(pp) * 0.5 && cuerpo(p) <= cuerpo(pp) * 0.3 &&
        alcista(v) && v.close >= (pp.open + pp.close) / 2
      );
    case "estrellaTarde":
      return (
        !!p && !!pp && alcista(pp) && cuerpo(pp) > rango(pp) * 0.5 && cuerpo(p) <= cuerpo(pp) * 0.3 &&
        bajista(v) && v.close <= (pp.open + pp.close) / 2
      );
  }
}

// ── Filtros rápidos para el escáner ──────────────────────────────────────

export interface FiltroRapido {
  id: string;
  etiqueta: string;
  condiciones: Condicion[];
}

const precio: Operando = { tipo: "precio" };
const valor = (n: number): Operando => ({ tipo: "valor", valor: n });

export const FILTROS_RAPIDOS: FiltroRapido[] = [
  { id: "rsi-sobreventa", etiqueta: "RSI(14) < 30 (sobreventa)", condiciones: [{ tipo: "comparar", a: { tipo: "rsi", periodo: 14 }, op: "menor", b: valor(30) }] },
  { id: "rsi-sobrecompra", etiqueta: "RSI(14) > 70 (sobrecompra)", condiciones: [{ tipo: "comparar", a: { tipo: "rsi", periodo: 14 }, op: "mayor", b: valor(70) }] },
  { id: "sobre-sma200", etiqueta: tr("Precio sobre SMA 200"), condiciones: [{ tipo: "comparar", a: precio, op: "mayor", b: { tipo: "sma", periodo: 200 } }] },
  { id: "bajo-sma200", etiqueta: tr("Precio bajo SMA 200"), condiciones: [{ tipo: "comparar", a: precio, op: "menor", b: { tipo: "sma", periodo: 200 } }] },
  { id: "sobre-sma50", etiqueta: tr("Precio sobre SMA 50"), condiciones: [{ tipo: "comparar", a: precio, op: "mayor", b: { tipo: "sma", periodo: 50 } }] },
  { id: "cruce-dorado", etiqueta: tr("Cruce dorado (SMA 50 cruza al alza SMA 200)"), condiciones: [{ tipo: "comparar", a: { tipo: "sma", periodo: 50 }, op: "cruzaArriba", b: { tipo: "sma", periodo: 200 } }] },
  { id: "cruce-muerte", etiqueta: tr("Cruce de la muerte (SMA 50 cruza a la baja SMA 200)"), condiciones: [{ tipo: "comparar", a: { tipo: "sma", periodo: 50 }, op: "cruzaAbajo", b: { tipo: "sma", periodo: 200 } }] },
  { id: "tendencia-alcista", etiqueta: "Tendencia alcista (precio > SMA 50 > SMA 200)", condiciones: [
    { tipo: "comparar", a: precio, op: "mayor", b: { tipo: "sma", periodo: 50 } },
    { tipo: "comparar", a: { tipo: "sma", periodo: 50 }, op: "mayor", b: { tipo: "sma", periodo: 200 } },
  ] },
  { id: "max-52", etiqueta: tr("Nuevo máximo de 52 semanas"), condiciones: [{ tipo: "comparar", a: precio, op: "mayor", b: { tipo: "maximo", periodo: 252 } }] },
  { id: "min-52", etiqueta: tr("Nuevo mínimo de 52 semanas"), condiciones: [{ tipo: "comparar", a: precio, op: "menor", b: { tipo: "minimo", periodo: 252 } }] },
  { id: "max-20", etiqueta: tr("Rompe el máximo de 20 velas"), condiciones: [{ tipo: "comparar", a: precio, op: "mayor", b: { tipo: "maximo", periodo: 20 } }] },
  { id: "macd-alza", etiqueta: tr("MACD cruza al alza su señal"), condiciones: [{ tipo: "comparar", a: { tipo: "macd" }, op: "cruzaArriba", b: { tipo: "macdSenal" } }] },
  { id: "macd-baja", etiqueta: tr("MACD cruza a la baja su señal"), condiciones: [{ tipo: "comparar", a: { tipo: "macd" }, op: "cruzaAbajo", b: { tipo: "macdSenal" } }] },
  { id: "volumen-2x", etiqueta: "Volumen > 2 × su media de 20", condiciones: [{ tipo: "comparar", a: { tipo: "volumen" }, op: "mayor", b: { tipo: "volumenMedio", periodo: 20 }, factor: 2 }] },
  { id: "sube-3", etiqueta: tr("Sube más de un 3 %"), condiciones: [{ tipo: "comparar", a: { tipo: "variacion", periodo: 1 }, op: "mayor", b: valor(3) }] },
  { id: "baja-3", etiqueta: tr("Baja más de un 3 %"), condiciones: [{ tipo: "comparar", a: { tipo: "variacion", periodo: 1 }, op: "menor", b: valor(-3) }] },
  { id: "adx-fuerte", etiqueta: "Tendencia fuerte (ADX > 25)", condiciones: [{ tipo: "comparar", a: { tipo: "adx", periodo: 14 }, op: "mayor", b: valor(25) }] },
  ...PATRONES_VELA.map((patron) => ({
    id: `patron-${patron.id}`,
    etiqueta: tr("Vela: {0}", patron.etiqueta.toLowerCase()),
    condiciones: [{ tipo: "patron", patron: patron.id } as Condicion],
  })),
];
