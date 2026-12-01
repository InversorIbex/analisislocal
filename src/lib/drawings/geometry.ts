import type { HerramientaId } from "@/types/chart";
import type { Dibujo, EstiloDibujo, PuntoDibujo } from "@/types/drawing";

export interface XY {
  x: number;
  y: number;
}

export interface Impacto {
  id: string;
  parte: "cuerpo" | number;
}

const UMBRAL = 6;
const UMBRAL_ASA = 8;

const DIBUJO = new Set<HerramientaId>([
  "trendline",
  "ray",
  "horizontal",
  "vertical",
  "channel",
  "fib-retracement",
  "fib-extension",
  "rectangle",
  "triangle",
  "ellipse",
  "text",
  "note",
  "long",
  "short",
  "measure",
  "extended",
  "info-line",
  "horizontal-ray",
  "crossline",
  "pitchfork",
  "fib-channel",
  "fib-timezone",
  "circle",
  "arrow",
  "price-label",
  "arrow-up",
  "arrow-down",
  "price-range",
  "date-range",
  "date-price-range",
  "gann-fan",
  "flag",
  "abcd",
  "xabcd",
  "elliott",
  "head-shoulders",
]);

/** Patrones de varios puntos que se dibujan como una polilínea con etiquetas. */
export const PATRONES: Partial<Record<HerramientaId, { puntos: number; etiquetas: string[] }>> = {
  abcd: { puntos: 4, etiquetas: ["A", "B", "C", "D"] },
  xabcd: { puntos: 5, etiquetas: ["X", "A", "B", "C", "D"] },
  elliott: { puntos: 6, etiquetas: ["0", "1", "2", "3", "4", "5"] },
  "head-shoulders": { puntos: 7, etiquetas: ["", "Hombro izq.", "", "Cabeza", "", "Hombro der.", ""] },
};

/** Rayos del abanico de Gann: salen de A y pasan por la caja definida por A y B. */
export function rayosGann(a: XY, b: XY): { hacia: XY; etiqueta: string }[] {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const salida: { hacia: XY; etiqueta: string }[] = [];
  for (const r of [8, 4, 3, 2]) salida.push({ hacia: { x: a.x + dx / r, y: a.y + dy }, etiqueta: `${r}x1` });
  salida.push({ hacia: b, etiqueta: "1x1" });
  for (const r of [2, 3, 4, 8]) salida.push({ hacia: { x: a.x + dx, y: a.y + dy / r }, etiqueta: `1x${r}` });
  return salida;
}

export const NIVELES_RETROCESO = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1] as const;
export const NIVELES_EXTENSION = [0, 0.618, 1, 1.618, 2.618] as const;

export function esHerramientaDibujo(id: HerramientaId): boolean {
  return DIBUJO.has(id);
}

export function puntosNecesarios(tipo: HerramientaId): number {
  const patron = PATRONES[tipo];
  if (patron) return patron.puntos;
  if (
    tipo === "channel" ||
    tipo === "fib-extension" ||
    tipo === "triangle" ||
    tipo === "pitchfork" ||
    tipo === "fib-channel"
  ) {
    return 3;
  }
  if (
    tipo === "horizontal" ||
    tipo === "vertical" ||
    tipo === "text" ||
    tipo === "note" ||
    tipo === "horizontal-ray" ||
    tipo === "crossline" ||
    tipo === "price-label" ||
    tipo === "arrow-up" ||
    tipo === "arrow-down" ||
    tipo === "flag"
  ) {
    return 1;
  }
  return 2;
}

export function estiloInicial(tipo: HerramientaId): EstiloDibujo {
  let color = "#2962ff";
  if (
    tipo === "fib-retracement" ||
    tipo === "fib-extension" ||
    tipo === "fib-channel" ||
    tipo === "fib-timezone" ||
    tipo === "pitchfork" ||
    tipo === "gann-fan"
  ) {
    color = "#ff9800";
  } else if (tipo === "flag") color = "#f23645";
  else if (PATRONES[tipo]) color = "#2962ff"; else if (tipo === "long" || tipo === "arrow-up") color = "#089981";
  else if (tipo === "short" || tipo === "arrow-down") color = "#f23645";
  else if (tipo === "measure") color = "#b2b5be";
  else if (tipo === "text" || tipo === "note") color = "#d1d4dc";
  return { color, grosor: 2, estilo: "solid", opacidad: 100 };
}

export function crearDibujo(tipo: HerramientaId, puntos: PuntoDibujo[], texto?: string): Dibujo {
  return {
    id: crypto.randomUUID(),
    tipo,
    puntos,
    texto,
    estilo: estiloInicial(tipo),
    bloqueado: false,
  };
}

export function precioRetroceso(origen: number, destino: number, ratio: number): number {
  return destino + (origen - destino) * ratio;
}

export function precioExtension(a: number, b: number, c: number, ratio: number): number {
  return c + (b - a) * ratio;
}

export function nivelesPosicion(entrada: number, objetivo: number): { entrada: number; objetivo: number; stop: number } {
  return { entrada, objetivo, stop: entrada - (objetivo - entrada) };
}

export function impactar(
  x: number,
  y: number,
  dibujos: readonly Dibujo[],
  seleccionado: string | null,
  proyectar: (punto: PuntoDibujo) => XY | null,
  ancho: number,
  alto: number,
): Impacto | null {
  for (let indice = dibujos.length - 1; indice >= 0; indice -= 1) {
    const dibujo = dibujos[indice];
    if (!dibujo || dibujo.id === "preview" || dibujo.oculto) continue;
    const puntos = dibujo.puntos
      .map((punto) => proyectar(punto))
      .filter((punto): punto is XY => punto !== null);
    if (puntos.length === 0) continue;
    if (dibujo.id === seleccionado) {
      const asa = puntos.findIndex((punto) => Math.hypot(x - punto.x, y - punto.y) <= UMBRAL_ASA);
      if (asa >= 0) return { id: dibujo.id, parte: asa };
    }
    if (tocaCuerpo(dibujo, puntos, x, y, ancho, alto, proyectar)) return { id: dibujo.id, parte: "cuerpo" };
  }
  return null;
}

function tocaCuerpo(
  dibujo: Dibujo,
  puntos: XY[],
  x: number,
  y: number,
  ancho: number,
  alto: number,
  proyectar: (punto: PuntoDibujo) => XY | null,
): boolean {
  const [a, b, c] = puntos;
  if (!a) return false;
  switch (dibujo.tipo) {
    case "horizontal":
      return Math.abs(y - a.y) <= UMBRAL && x >= 0 && x <= ancho;
    case "vertical":
      return Math.abs(x - a.x) <= UMBRAL && y >= 0 && y <= alto;
    case "ray":
      return b ? distancia(x, y, a, b, "rayo") <= UMBRAL : cerca(x, y, a);
    case "trendline":
    case "measure":
      return b ? distancia(x, y, a, b, "segmento") <= UMBRAL || (dibujo.tipo === "measure" && enRecta(x, y, a, b, UMBRAL)) : cerca(x, y, a);
    case "rectangle":
    case "ellipse":
      return b ? (dibujo.tipo === "ellipse" ? enElipse(x, y, a, b) : enRecta(x, y, a, b, UMBRAL)) : cerca(x, y, a);
    case "channel":
      return tocaCanal(dibujo, a, b, c, x, y, proyectar);
    case "triangle":
      return c ? enTriangulo(x, y, a, b ?? a, c) || distancia(x, y, a, b ?? a, "segmento") <= UMBRAL : b ? distancia(x, y, a, b, "segmento") <= UMBRAL : cerca(x, y, a);
    case "fib-retracement":
      return b ? tocaFibra(dibujo, x, y, ancho, proyectar) : cerca(x, y, a);
    case "fib-extension":
      return c ? tocaFibra(dibujo, x, y, ancho, proyectar) : b ? distancia(x, y, a, b, "segmento") <= UMBRAL : cerca(x, y, a);
    case "text":
    case "note":
      return enCajaTexto(dibujo, a, x, y);
    case "long":
    case "short":
      return b ? tocaPosicion(dibujo, a, b, x, y, proyectar) : cerca(x, y, a);
    case "extended":
      return b ? distancia(x, y, a, b, "recta") <= UMBRAL : cerca(x, y, a);
    case "info-line":
    case "arrow":
    case "price-range":
    case "date-range":
      return b ? distancia(x, y, a, b, "segmento") <= UMBRAL || enRecta(x, y, a, b, UMBRAL) : cerca(x, y, a);
    case "horizontal-ray":
      return Math.abs(y - a.y) <= UMBRAL && x >= a.x - UMBRAL && x <= ancho;
    case "crossline":
      return (
        (Math.abs(y - a.y) <= UMBRAL && x >= 0 && x <= ancho) ||
        (Math.abs(x - a.x) <= UMBRAL && y >= 0 && y <= alto)
      );
    case "pitchfork":
      return tocaHorquilla(a, b, c, x, y, ancho, alto);
    case "fib-channel":
      return tocaCanalFib(dibujo, a, b, x, y, proyectar);
    case "fib-timezone":
      return b ? tocaZonas(a, b, x, y, alto) : cerca(x, y, a);
    case "circle":
      return b ? Math.hypot(x - a.x, y - a.y) <= Math.hypot(b.x - a.x, b.y - a.y) + UMBRAL : cerca(x, y, a);
    case "price-label":
      return Math.hypot(x - a.x, y - a.y) <= 28;
    case "arrow-up":
    case "arrow-down":
      return Math.hypot(x - a.x, y - a.y) <= 16;
    case "date-price-range":
      return b ? enRecta(x, y, a, b, UMBRAL) : cerca(x, y, a);
    case "flag":
      return x >= a.x - 4 && x <= a.x + 22 && y >= a.y - 26 && y <= a.y + 4;
    case "gann-fan":
      return b
        ? rayosGann(a, b).some(({ hacia }) => distancia(x, y, a, extremoRayo(a, hacia, ancho, alto), "segmento") <= UMBRAL)
        : cerca(x, y, a);
    case "abcd":
    case "xabcd":
    case "elliott":
    case "head-shoulders":
      return tocaPolilinea(puntos, x, y) || (dibujo.tipo === "xabcd" && tocaRellenoXabcd(puntos, x, y));
    default:
      return false;
  }
}

function tocaPolilinea(puntos: XY[], x: number, y: number): boolean {
  if (puntos.length === 1 && puntos[0]) return cerca(x, y, puntos[0]);
  for (let indice = 1; indice < puntos.length; indice += 1) {
    const a = puntos[indice - 1];
    const b = puntos[indice];
    if (a && b && distancia(x, y, a, b, "segmento") <= UMBRAL) return true;
  }
  return false;
}

function tocaRellenoXabcd(puntos: XY[], x: number, y: number): boolean {
  const [px, pa, pb, pc, pd] = puntos;
  if (px && pa && pb && enTriangulo(x, y, px, pa, pb)) return true;
  return !!(pb && pc && pd && enTriangulo(x, y, pb, pc, pd));
}

function tocaCanal(
  dibujo: Dibujo,
  a: XY,
  b: XY | undefined,
  c: XY | undefined,
  x: number,
  y: number,
  proyectar: (punto: PuntoDibujo) => XY | null,
): boolean {
  if (!b) return cerca(x, y, a);
  const origen = dibujo.puntos[0];
  const medio = dibujo.puntos[1];
  const guia = dibujo.puntos[2];
  if (!c || !origen || !medio || !guia) return distancia(x, y, a, b, "segmento") <= UMBRAL;
  const desplazamiento = guia.price - medio.price;
  const a2 = proyectar({ time: origen.time, price: origen.price + desplazamiento });
  const b2 = proyectar({ time: medio.time, price: medio.price + desplazamiento });
  if (!a2 || !b2) return distancia(x, y, a, b, "segmento") <= UMBRAL;
  return (
    distancia(x, y, a, b, "segmento") <= UMBRAL ||
    distancia(x, y, a2, b2, "segmento") <= UMBRAL ||
    enTriangulo(x, y, a, b, b2) ||
    enTriangulo(x, y, a, b2, a2)
  );
}

function tocaFibra(
  dibujo: Dibujo,
  x: number,
  y: number,
  ancho: number,
  proyectar: (punto: PuntoDibujo) => XY | null,
): boolean {
  const origen = dibujo.puntos[0];
  const destino = dibujo.puntos[1];
  const tercero = dibujo.puntos[2];
  if (!origen || !destino) return false;
  const ancla = proyectar(origen);
  const fin = proyectar(destino);
  if (!ancla || !fin) return false;
  const niveles = dibujo.tipo === "fib-extension" && tercero ? NIVELES_EXTENSION : NIVELES_RETROCESO;
  const x1 = Math.min(ancla.x, fin.x);
  for (const ratio of niveles) {
    const precio =
      dibujo.tipo === "fib-extension" && tercero
        ? precioExtension(origen.price, destino.price, tercero.price, ratio)
        : precioRetroceso(origen.price, destino.price, ratio);
    const proy = proyectar({ time: origen.time, price: precio });
    if (!proy) continue;
    if (Math.abs(y - proy.y) <= UMBRAL && x >= x1 - UMBRAL && x <= ancho) return true;
  }
  return false;
}

function tocaPosicion(
  dibujo: Dibujo,
  a: XY,
  b: XY,
  x: number,
  y: number,
  proyectar: (punto: PuntoDibujo) => XY | null,
): boolean {
  const entrada = dibujo.puntos[0];
  const objetivo = dibujo.puntos[1];
  if (!entrada || !objetivo) return false;
  const { stop } = nivelesPosicion(entrada.price, objetivo.price);
  const yStop = proyectar({ time: entrada.time, price: stop })?.y ?? a.y;
  const x2 = Math.abs(b.x - a.x) < 40 ? a.x + 40 : b.x;
  return enRecta(x, y, a, { x: x2, y: b.y }, 0) || enRecta(x, y, a, { x: x2, y: yStop }, 0);
}

function enCajaTexto(dibujo: Dibujo, a: XY, x: number, y: number): boolean {
  const texto = dibujo.texto?.length ? dibujo.texto : "Texto";
  const ancho = Math.max(dibujo.tipo === "note" ? 88 : 28, texto.length * 7.2);
  const alto = dibujo.tipo === "note" ? 36 : 18;
  return x >= a.x - 4 && x <= a.x + ancho + 8 && y >= a.y - alto && y <= a.y + 6;
}

function cerca(x: number, y: number, punto: XY): boolean {
  return Math.hypot(x - punto.x, y - punto.y) <= UMBRAL;
}

function distancia(x: number, y: number, a: XY, b: XY, modo: "segmento" | "rayo" | "recta"): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const largo = dx * dx + dy * dy;
  if (largo === 0) return Math.hypot(x - a.x, y - a.y);
  let t = ((x - a.x) * dx + (y - a.y) * dy) / largo;
  if (modo === "segmento") t = Math.max(0, Math.min(1, t));
  else if (modo === "rayo") t = Math.max(0, t);
  return Math.hypot(x - (a.x + t * dx), y - (a.y + t * dy));
}

function tocaHorquilla(
  a: XY,
  b: XY | undefined,
  c: XY | undefined,
  x: number,
  y: number,
  ancho: number,
  alto: number,
): boolean {
  if (!b) return cerca(x, y, a);
  if (!c) return distancia(x, y, a, b, "segmento") <= UMBRAL;
  const medio = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  const dx = medio.x - c.x;
  const dy = medio.y - c.y;
  const rayo = (origen: XY) => extremoRayo(origen, { x: origen.x + dx, y: origen.y + dy }, ancho, alto);
  return (
    distancia(x, y, a, b, "segmento") <= UMBRAL ||
    distancia(x, y, c, rayo(c), "segmento") <= UMBRAL ||
    distancia(x, y, a, rayo(a), "segmento") <= UMBRAL ||
    distancia(x, y, b, rayo(b), "segmento") <= UMBRAL
  );
}

function tocaCanalFib(
  dibujo: Dibujo,
  a: XY,
  b: XY | undefined,
  x: number,
  y: number,
  proyectar: (punto: PuntoDibujo) => XY | null,
): boolean {
  if (!b) return cerca(x, y, a);
  const origen = dibujo.puntos[0];
  const medio = dibujo.puntos[1];
  const guia = dibujo.puntos[2];
  if (!origen || !medio || !guia) return distancia(x, y, a, b, "segmento") <= UMBRAL;
  const desplazamiento = guia.price - medio.price;
  return NIVELES_RETROCESO.some((ratio) => {
    const p1 = proyectar({ time: origen.time, price: origen.price + desplazamiento * ratio });
    const p2 = proyectar({ time: medio.time, price: medio.price + desplazamiento * ratio });
    return p1 && p2 ? distancia(x, y, p1, p2, "segmento") <= UMBRAL : false;
  });
}

function tocaZonas(a: XY, b: XY, x: number, y: number, alto: number): boolean {
  const ratios = [0, 1, 2, 3, 5, 8];
  return ratios.some((ratio) => {
    const linea = a.x + (b.x - a.x) * ratio;
    return Math.abs(x - linea) <= UMBRAL && y >= 0 && y <= alto;
  });
}

function enRecta(x: number, y: number, a: XY, b: XY, margen: number): boolean {
  const izquierda = Math.min(a.x, b.x) - margen;
  const derecha = Math.max(a.x, b.x) + margen;
  const arriba = Math.min(a.y, b.y) - margen;
  const abajo = Math.max(a.y, b.y) + margen;
  return x >= izquierda && x <= derecha && y >= arriba && y <= abajo;
}

function enElipse(x: number, y: number, a: XY, b: XY): boolean {
  const rx = Math.max(1, Math.abs(b.x - a.x) / 2);
  const ry = Math.max(1, Math.abs(b.y - a.y) / 2);
  const cx = (a.x + b.x) / 2;
  const cy = (a.y + b.y) / 2;
  const normal = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
  return normal <= 1.18;
}

function enTriangulo(x: number, y: number, a: XY, b: XY, c: XY): boolean {
  const signo = (p: XY, q: XY, r: XY) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
  const punto = { x, y };
  const d1 = signo(punto, a, b);
  const d2 = signo(punto, b, c);
  const d3 = signo(punto, c, a);
  const hayNegativo = d1 < 0 || d2 < 0 || d3 < 0;
  const hayPositivo = d1 > 0 || d2 > 0 || d3 > 0;
  return !(hayNegativo && hayPositivo);
}

export function extremoRayo(a: XY, b: XY, ancho: number, alto: number): XY {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  if (dx === 0 && dy === 0) return b;
  let t = Number.POSITIVE_INFINITY;
  if (dx > 0) t = Math.min(t, (ancho - a.x) / dx);
  else if (dx < 0) t = Math.min(t, (0 - a.x) / dx);
  if (dy > 0) t = Math.min(t, (alto - a.y) / dy);
  else if (dy < 0) t = Math.min(t, (0 - a.y) / dy);
  if (!Number.isFinite(t) || t < 1) t = 1;
  return { x: a.x + dx * t, y: a.y + dy * t };
}
