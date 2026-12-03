import { GLIFOS_ICONO } from "@/data/tools";
import { predeterminado } from "@/lib/drawings/predeterminados";
import type { HerramientaId } from "@/types/chart";
import type { Dibujo, EstiloDibujo, NivelDibujo, PuntoDibujo } from "@/types/drawing";

export interface XY {
  x: number;
  y: number;
}

export interface Impacto {
  id: string;
  parte: "cuerpo" | number;
}

/** Datos de la serie que algunas herramientas necesitan (regresión). */
export interface DatosSerie {
  tiempos: readonly number[];
  cierres: readonly number[];
}

const UMBRAL = 6;
const UMBRAL_ASA = 8;

/** Herramientas de varios puntos sin número fijo: se terminan con doble clic o Intro. */
export const MULTIPUNTO = new Set<HerramientaId>(["path", "polyline"]);
/** Herramientas a mano alzada: se dibujan arrastrando con el botón pulsado. */
export const TRAZO_LIBRE = new Set<HerramientaId>(["brush", "highlighter"]);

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
  "brush",
  "highlighter",
  "arrow-marker",
  "rotated-rectangle",
  "path",
  "polyline",
  "arc",
  "curve",
  "double-curve",
  "trend-angle",
  "flat-top-bottom",
  "disjoint-channel",
  "regression",
  "schiff-pitchfork",
  "modified-schiff",
  "fib-fan",
  "fib-circles",
  "fib-arcs",
  "gann-box",
  "cypher",
  "three-drives",
  "triangle-pattern",
  "elliott-correction",
  "elliott-triangle",
  "elliott-combo",
  "callout",
  ...(Object.keys(GLIFOS_ICONO) as HerramientaId[]),
]);

/** Patrones de varios puntos que se dibujan como una polilínea con etiquetas. */
export const PATRONES: Partial<Record<HerramientaId, { puntos: number; etiquetas: string[] }>> = {
  abcd: { puntos: 4, etiquetas: ["A", "B", "C", "D"] },
  xabcd: { puntos: 5, etiquetas: ["X", "A", "B", "C", "D"] },
  cypher: { puntos: 5, etiquetas: ["X", "A", "B", "C", "D"] },
  "triangle-pattern": { puntos: 4, etiquetas: ["A", "B", "C", "D"] },
  "three-drives": { puntos: 6, etiquetas: ["", "1", "A", "2", "B", "3"] },
  elliott: { puntos: 6, etiquetas: ["0", "1", "2", "3", "4", "5"] },
  "elliott-correction": { puntos: 4, etiquetas: ["0", "A", "B", "C"] },
  "elliott-triangle": { puntos: 6, etiquetas: ["0", "A", "B", "C", "D", "E"] },
  "elliott-combo": { puntos: 4, etiquetas: ["0", "W", "X", "Y"] },
  "head-shoulders": { puntos: 7, etiquetas: ["", "Hombro izq.", "", "Cabeza", "", "Hombro der.", ""] },
};

export const HORQUILLAS = new Set<HerramientaId>(["pitchfork", "schiff-pitchfork", "modified-schiff"]);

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
export const NIVELES_ABANICO = [0.236, 0.382, 0.5, 0.618, 0.786, 1] as const;
export const NIVELES_CIRCULOS = [0.382, 0.5, 0.618, 1, 1.618, 2.618] as const;
export const NIVELES_GANN = [0.25, 0.382, 0.5, 0.618, 0.75] as const;

/**
 * Niveles por defecto de cada herramienta que los tiene (visibles y ocultos).
 * El usuario puede activarlos, desactivarlos, cambiar su valor o su color.
 */
const NIVELES_DEFECTO: Partial<Record<HerramientaId, { valores: readonly number[]; ocultos: readonly number[] }>> = {
  "fib-retracement": { valores: NIVELES_RETROCESO, ocultos: [1.272, 1.618, 2.618] },
  "fib-extension": { valores: NIVELES_EXTENSION, ocultos: [0.382, 0.5, 1.272, 3.618] },
  "fib-channel": { valores: NIVELES_RETROCESO, ocultos: [1.618, 2.618] },
  "fib-fan": { valores: NIVELES_ABANICO, ocultos: [] },
  "fib-circles": { valores: NIVELES_CIRCULOS, ocultos: [0.236, 0.786, 3.618] },
  "fib-arcs": { valores: NIVELES_CIRCULOS, ocultos: [0.236, 0.786, 3.618] },
  "gann-box": { valores: NIVELES_GANN, ocultos: [0.125, 0.875] },
};

export function tieneNiveles(tipo: HerramientaId): boolean {
  return tipo in NIVELES_DEFECTO;
}

/** Lista completa de niveles para el editor (los del dibujo o los de por defecto). */
export function nivelesEditables(dibujo: Pick<Dibujo, "tipo" | "niveles">): NivelDibujo[] {
  if (dibujo.niveles && dibujo.niveles.length > 0) return dibujo.niveles;
  const defecto = NIVELES_DEFECTO[dibujo.tipo];
  if (!defecto) return [];
  return [
    ...defecto.valores.map((valor) => ({ valor, visible: true })),
    ...defecto.ocultos.map((valor) => ({ valor, visible: false })),
  ].sort((a, b) => a.valor - b.valor);
}

/** Niveles visibles de un dibujo, en orden. */
export function nivelesDe(dibujo: Pick<Dibujo, "tipo" | "niveles">): NivelDibujo[] {
  return nivelesEditables(dibujo).filter((nivel) => nivel.visible);
}

export function esHerramientaDibujo(id: HerramientaId): boolean {
  return DIBUJO.has(id);
}

export function esIcono(id: HerramientaId): boolean {
  return id in GLIFOS_ICONO;
}

export function puntosNecesarios(tipo: HerramientaId): number {
  const patron = PATRONES[tipo];
  if (patron) return patron.puntos;
  if (MULTIPUNTO.has(tipo)) return Number.POSITIVE_INFINITY;
  if (
    tipo === "channel" ||
    tipo === "fib-extension" ||
    tipo === "triangle" ||
    HORQUILLAS.has(tipo) ||
    tipo === "fib-channel" ||
    tipo === "rotated-rectangle" ||
    tipo === "arc" ||
    tipo === "curve" ||
    tipo === "double-curve" ||
    tipo === "flat-top-bottom" ||
    tipo === "disjoint-channel"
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
    tipo === "flag" ||
    esIcono(tipo)
  ) {
    return 1;
  }
  return 2;
}

export function estiloInicial(tipo: HerramientaId): EstiloDibujo {
  let color = "#2962ff";
  let grosor = 2;
  let opacidad = 100;
  if (
    tipo === "fib-retracement" ||
    tipo === "fib-extension" ||
    tipo === "fib-channel" ||
    tipo === "fib-timezone" ||
    tipo === "fib-fan" ||
    tipo === "fib-circles" ||
    tipo === "fib-arcs" ||
    HORQUILLAS.has(tipo) ||
    tipo === "gann-fan" ||
    tipo === "gann-box"
  ) {
    color = "#ff9800";
  } else if (tipo === "flag") color = "#f23645";
  else if (tipo === "long" || tipo === "arrow-up") color = "#089981";
  else if (tipo === "short" || tipo === "arrow-down") color = "#f23645";
  else if (tipo === "measure") color = "#b2b5be";
  else if (tipo === "text" || tipo === "note" || tipo === "callout") color = "#d1d4dc";
  else if (tipo === "highlighter") {
    color = "#ffeb3b";
    grosor = 3;
    opacidad = 45;
  } else if (tipo === "brush") color = "#f23645";
  else if (tipo === "arrow-marker") color = "#2962ff";
  return { color, grosor, estilo: "solid", opacidad };
}

export function crearDibujo(tipo: HerramientaId, puntos: PuntoDibujo[], texto?: string): Dibujo {
  // Si el usuario guardó un estilo predeterminado para esta herramienta, se usa.
  const { estilo, ...opciones } = predeterminado(tipo) ?? {};
  return {
    ...opciones,
    id: crypto.randomUUID(),
    tipo,
    puntos,
    texto,
    estilo: { ...estiloInicial(tipo), ...estilo },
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

// ── Geometría compartida entre el pintado y la detección de clics ─────────

/** Esquinas del rectángulo girado: A-B es un lado y C marca el ancho perpendicular. */
export function esquinasGirado(a: XY, b: XY, c: XY): [XY, XY, XY, XY] {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const largo = Math.hypot(dx, dy) || 1;
  const nx = -dy / largo;
  const ny = dx / largo;
  const h = (c.x - a.x) * nx + (c.y - a.y) * ny;
  return [a, b, { x: b.x + nx * h, y: b.y + ny * h }, { x: a.x + nx * h, y: a.y + ny * h }];
}

/** Puntos de una curva cuadrática que pasa por A, por C (en su mitad) y por B. */
export function puntosCurva(a: XY, b: XY, c: XY, pasos = 32): XY[] {
  const control = { x: 2 * c.x - (a.x + b.x) / 2, y: 2 * c.y - (a.y + b.y) / 2 };
  return bezier(a, control, b, pasos);
}

/** Curva doble (en S): de A al punto medio con control C, y del medio a B con el control reflejado. */
export function puntosCurvaDoble(a: XY, b: XY, c: XY, pasos = 24): XY[] {
  const medio = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  const reflejo = { x: 2 * medio.x - c.x, y: 2 * medio.y - c.y };
  return [...bezier(a, c, medio, pasos), ...bezier(medio, reflejo, b, pasos).slice(1)];
}

function bezier(p0: XY, p1: XY, p2: XY, pasos: number): XY[] {
  const salida: XY[] = [];
  for (let i = 0; i <= pasos; i += 1) {
    const t = i / pasos;
    const u = 1 - t;
    salida.push({ x: u * u * p0.x + 2 * u * t * p1.x + t * t * p2.x, y: u * u * p0.y + 2 * u * t * p1.y + t * t * p2.y });
  }
  return salida;
}

/** Origen de la mediana según el tipo de horquilla (Andrews, Schiff o Schiff modificada). */
export function origenHorquilla(tipo: HerramientaId, a: XY, c: XY): XY {
  if (tipo === "schiff-pitchfork") return { x: c.x, y: (c.y + a.y) / 2 };
  if (tipo === "modified-schiff") return { x: (c.x + a.x) / 2, y: (c.y + a.y) / 2 };
  return c;
}

/** Líneas de la horquilla: mediana y las dos paralelas, ya recortadas al lienzo. */
export function lineasHorquilla(tipo: HerramientaId, a: XY, b: XY, c: XY, ancho: number, alto: number): [XY, XY][] {
  const medio = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  const origen = origenHorquilla(tipo, a, c);
  const dx = medio.x - origen.x;
  const dy = medio.y - origen.y;
  const rayo = (p: XY) => extremoRayo(p, { x: p.x + dx, y: p.y + dy }, ancho, alto);
  return [
    [origen, rayo(origen)],
    [a, rayo(a)],
    [b, rayo(b)],
  ];
}

/** Rayos del abanico de Fibonacci: salen de A hacia la vertical de B, a cada nivel de precio. */
export function rayosAbanicoFib(a: XY, b: XY, niveles: readonly number[] = NIVELES_ABANICO): { hacia: XY; ratio: number }[] {
  return niveles.map((ratio) => ({ hacia: { x: b.x, y: b.y + (a.y - b.y) * (1 - ratio) }, ratio }));
}

/** Recta de regresión de los cierres entre A y B, con canal de ±2 desviaciones. */
export function regresion(
  dibujo: Dibujo,
  datos: DatosSerie,
): { desde: number; hasta: number; base: (t: number) => number; desviacion: number } | null {
  const [p, q] = dibujo.puntos;
  if (!p || !q) return null;
  const desde = Math.min(p.time, q.time);
  const hasta = Math.max(p.time, q.time);
  const xs: number[] = [];
  const ys: number[] = [];
  datos.tiempos.forEach((tiempo, indice) => {
    const cierre = datos.cierres[indice];
    if (tiempo >= desde && tiempo <= hasta && cierre !== undefined) {
      xs.push(indice);
      ys.push(cierre);
    }
  });
  if (xs.length < 2) return null;
  const n = xs.length;
  const mx = xs.reduce((s, v) => s + v, 0) / n;
  const my = ys.reduce((s, v) => s + v, 0) / n;
  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i += 1) {
    num += ((xs[i] ?? 0) - mx) * ((ys[i] ?? 0) - my);
    den += ((xs[i] ?? 0) - mx) ** 2;
  }
  const pendiente = den === 0 ? 0 : num / den;
  const corte = my - pendiente * mx;
  let suma = 0;
  for (let i = 0; i < n; i += 1) suma += ((ys[i] ?? 0) - (corte + pendiente * (xs[i] ?? 0))) ** 2;
  const desviacion = Math.sqrt(suma / n);
  const primero = xs[0] ?? 0;
  const ultimo = xs[n - 1] ?? 0;
  const t0 = datos.tiempos[primero] ?? desde;
  const t1 = datos.tiempos[ultimo] ?? hasta;
  // Interpolación lineal en el tiempo entre la primera y la última vela incluidas.
  const base = (t: number) => {
    const fraccion = t1 === t0 ? 0 : (t - t0) / (t1 - t0);
    return corte + pendiente * (primero + fraccion * (ultimo - primero));
  };
  return { desde: t0, hasta: t1, base, desviacion };
}

export function impactar(
  x: number,
  y: number,
  dibujos: readonly Dibujo[],
  seleccionado: string | null,
  proyectar: (punto: PuntoDibujo) => XY | null,
  ancho: number,
  alto: number,
  datos: DatosSerie,
): Impacto | null {
  for (let indice = dibujos.length - 1; indice >= 0; indice -= 1) {
    const dibujo = dibujos[indice];
    if (!dibujo || dibujo.id === "preview" || dibujo.oculto) continue;
    const puntos = dibujo.puntos
      .map((punto) => proyectar(punto))
      .filter((punto): punto is XY => punto !== null);
    if (puntos.length === 0) continue;
    if (dibujo.id === seleccionado && !TRAZO_LIBRE.has(dibujo.tipo)) {
      const asa = puntos.findIndex((punto) => Math.hypot(x - punto.x, y - punto.y) <= UMBRAL_ASA);
      if (asa >= 0) return { id: dibujo.id, parte: asa };
    }
    if (tocaCuerpo(dibujo, puntos, x, y, ancho, alto, proyectar, datos)) return { id: dibujo.id, parte: "cuerpo" };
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
  datos: DatosSerie,
): boolean {
  const [a, b, c] = puntos;
  if (!a) return false;
  if (esIcono(dibujo.tipo)) return Math.hypot(x - a.x, y - (a.y - 12)) <= 16;
  switch (dibujo.tipo) {
    case "horizontal":
      return Math.abs(y - a.y) <= UMBRAL && x >= 0 && x <= ancho;
    case "vertical":
      return Math.abs(x - a.x) <= UMBRAL && y >= 0 && y <= alto;
    case "ray":
      return b ? distancia(x, y, a, b, "rayo") <= UMBRAL : cerca(x, y, a);
    case "trendline":
    case "trend-angle":
      return b ? distanciaExtendida(dibujo, x, y, a, b) <= UMBRAL : cerca(x, y, a);
    case "measure":
      return b ? distancia(x, y, a, b, "segmento") <= UMBRAL || enRecta(x, y, a, b, UMBRAL) : cerca(x, y, a);
    case "rectangle":
    case "ellipse":
    case "gann-box":
      if (!b) return cerca(x, y, a);
      if (dibujo.tipo === "ellipse") return enElipse(x, y, a, b);
      return enRecta(
        x,
        y,
        { x: dibujo.extenderIzquierda ? 0 : Math.min(a.x, b.x), y: a.y },
        { x: dibujo.extenderDerecha ? ancho : Math.max(a.x, b.x), y: b.y },
        UMBRAL,
      );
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
    case "callout":
      return b ? enCajaTexto(dibujo, b, x, y, true) || distancia(x, y, a, b, "segmento") <= UMBRAL : cerca(x, y, a);
    case "long":
    case "short":
      return b ? tocaPosicion(dibujo, a, b, x, y, proyectar) : cerca(x, y, a);
    case "extended":
      return b ? distancia(x, y, a, b, "recta") <= UMBRAL : cerca(x, y, a);
    case "info-line":
      return b ? distanciaExtendida(dibujo, x, y, a, b) <= UMBRAL : cerca(x, y, a);
    case "arrow":
    case "price-range":
    case "date-range":
      return b ? distancia(x, y, a, b, "segmento") <= UMBRAL || enRecta(x, y, a, b, UMBRAL) : cerca(x, y, a);
    case "arrow-marker":
      return b ? distancia(x, y, a, b, "segmento") <= 12 : cerca(x, y, a);
    case "horizontal-ray":
      return Math.abs(y - a.y) <= UMBRAL && x >= a.x - UMBRAL && x <= ancho;
    case "crossline":
      return (
        (Math.abs(y - a.y) <= UMBRAL && x >= 0 && x <= ancho) ||
        (Math.abs(x - a.x) <= UMBRAL && y >= 0 && y <= alto)
      );
    case "pitchfork":
    case "schiff-pitchfork":
    case "modified-schiff":
      if (!b) return cerca(x, y, a);
      if (!c) return distancia(x, y, a, b, "segmento") <= UMBRAL;
      return (
        distancia(x, y, a, b, "segmento") <= UMBRAL ||
        lineasHorquilla(dibujo.tipo, a, b, c, ancho, alto).some(([p, q]) => distancia(x, y, p, q, "segmento") <= UMBRAL)
      );
    case "fib-channel":
      return tocaCanalFib(dibujo, a, b, x, y, proyectar);
    case "fib-timezone":
      return b ? tocaZonas(a, b, x, y, alto) : cerca(x, y, a);
    case "fib-fan":
      return b
        ? rayosAbanicoFib(a, b, nivelesDe(dibujo).map((n) => n.valor)).some(({ hacia }) => distancia(x, y, a, extremoRayo(a, hacia, ancho, alto), "segmento") <= UMBRAL)
        : cerca(x, y, a);
    case "fib-circles":
    case "fib-arcs": {
      if (!b) return cerca(x, y, a);
      const radio = Math.hypot(b.x - a.x, b.y - a.y);
      const d = Math.hypot(x - a.x, y - a.y);
      return nivelesDe(dibujo).some(({ valor }) => Math.abs(d - radio * valor) <= UMBRAL) || distancia(x, y, a, b, "segmento") <= UMBRAL;
    }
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
    case "brush":
    case "highlighter":
      return tocaPolilinea(puntos, x, y, Math.max(UMBRAL, dibujo.tipo === "highlighter" ? dibujo.estilo.grosor * 3 : dibujo.estilo.grosor));
    case "path":
      return tocaPolilinea(puntos, x, y);
    case "polyline":
      return (
        tocaPolilinea(dibujo.cerrado && puntos[0] ? [...puntos, puntos[0]] : puntos, x, y) ||
        (!!dibujo.cerrado && enPoligono(x, y, puntos))
      );
    case "rotated-rectangle":
      if (!b) return cerca(x, y, a);
      if (!c) return distancia(x, y, a, b, "segmento") <= UMBRAL;
      return enPoligono(x, y, esquinasGirado(a, b, c)) || tocaPolilinea([...esquinasGirado(a, b, c), a], x, y);
    case "arc":
    case "curve":
      if (!b) return cerca(x, y, a);
      if (!c) return distancia(x, y, a, b, "segmento") <= UMBRAL;
      return tocaPolilinea(puntosCurva(a, b, c), x, y) || (dibujo.tipo === "arc" && enPoligono(x, y, puntosCurva(a, b, c)));
    case "double-curve":
      if (!b) return cerca(x, y, a);
      if (!c) return distancia(x, y, a, b, "segmento") <= UMBRAL;
      return tocaPolilinea(puntosCurvaDoble(a, b, c), x, y);
    case "flat-top-bottom": {
      if (!b) return cerca(x, y, a);
      if (distancia(x, y, a, b, "segmento") <= UMBRAL) return true;
      if (!c) return false;
      const a2 = { x: a.x, y: c.y };
      const b2 = { x: b.x, y: c.y };
      return distancia(x, y, a2, b2, "segmento") <= UMBRAL || enPoligono(x, y, [a, b, b2, a2]);
    }
    case "disjoint-channel": {
      if (!b) return cerca(x, y, a);
      if (distancia(x, y, a, b, "segmento") <= UMBRAL) return true;
      if (!c) return false;
      const fin = { x: b.x, y: c.y - (b.y - a.y) };
      const inicio = { x: a.x, y: c.y };
      return distancia(x, y, inicio, fin, "segmento") <= UMBRAL || enPoligono(x, y, [a, b, fin, inicio]);
    }
    case "regression": {
      if (!b) return cerca(x, y, a);
      const reg = regresion(dibujo, datos);
      if (!reg) return distancia(x, y, a, b, "segmento") <= UMBRAL;
      const linea = (desplazamiento: number) => {
        const p = proyectar({ time: reg.desde, price: reg.base(reg.desde) + desplazamiento });
        const q = proyectar({ time: reg.hasta, price: reg.base(reg.hasta) + desplazamiento });
        return p && q ? ([p, q] as const) : null;
      };
      const sup = linea(2 * reg.desviacion);
      const inf = linea(-2 * reg.desviacion);
      const centro = linea(0);
      if (centro && distancia(x, y, centro[0], centro[1], "segmento") <= UMBRAL) return true;
      return !!(sup && inf && enPoligono(x, y, [sup[0], sup[1], inf[1], inf[0]]));
    }
    default:
      if (PATRONES[dibujo.tipo]) {
        return tocaPolilinea(puntos, x, y) || ((dibujo.tipo === "xabcd" || dibujo.tipo === "cypher") && tocaRellenoXabcd(puntos, x, y));
      }
      return false;
  }
}

/** Distancia a una línea teniendo en cuenta si se prolonga a izquierda y/o derecha. */
function distanciaExtendida(dibujo: Dibujo, x: number, y: number, a: XY, b: XY): number {
  const izquierda = !!dibujo.extenderIzquierda;
  const derecha = !!dibujo.extenderDerecha;
  if (izquierda && derecha) return distancia(x, y, a, b, "recta");
  // El extremo de la izquierda es el de menor x.
  const [p, q] = a.x <= b.x ? [a, b] : [b, a];
  if (derecha) return distancia(x, y, p, q, "rayo");
  if (izquierda) return distancia(x, y, q, p, "rayo");
  return distancia(x, y, a, b, "segmento");
}

function tocaPolilinea(puntos: XY[], x: number, y: number, umbral = UMBRAL): boolean {
  if (puntos.length === 1 && puntos[0]) return cerca(x, y, puntos[0]);
  for (let indice = 1; indice < puntos.length; indice += 1) {
    const a = puntos[indice - 1];
    const b = puntos[indice];
    if (a && b && distancia(x, y, a, b, "segmento") <= umbral) return true;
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
  const x1 = dibujo.extenderIzquierda ? 0 : Math.min(ancla.x, fin.x);
  const x2 = dibujo.extenderDerecha === false ? Math.max(ancla.x, fin.x) : ancho;
  for (const { valor: ratio } of nivelesDe(dibujo)) {
    const precio =
      dibujo.tipo === "fib-extension" && tercero
        ? precioExtension(origen.price, destino.price, tercero.price, ratio)
        : precioRetroceso(origen.price, destino.price, ratio);
    const proy = proyectar({ time: origen.time, price: precio });
    if (!proy) continue;
    if (Math.abs(y - proy.y) <= UMBRAL && x >= x1 - UMBRAL && x <= x2 + UMBRAL) return true;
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

function enCajaTexto(dibujo: Dibujo, a: XY, x: number, y: number, globo = false): boolean {
  const texto = dibujo.texto?.length ? dibujo.texto : "Texto";
  const escala = (dibujo.tamTexto ?? 12) / 12;
  const ancho = Math.max(dibujo.tipo === "note" || globo ? 88 : 28, texto.length * 7.2 * escala);
  const alto = (dibujo.tipo === "note" || globo ? 36 : 18) * escala;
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
  return nivelesDe(dibujo).some(({ valor: ratio }) => {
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

/** Punto dentro de un polígono cualquiera (regla del rayo). */
function enPoligono(x: number, y: number, vertices: readonly XY[]): boolean {
  let dentro = false;
  for (let i = 0, j = vertices.length - 1; i < vertices.length; j = i, i += 1) {
    const p = vertices[i];
    const q = vertices[j];
    if (!p || !q) continue;
    if (p.y > y !== q.y > y && x < ((q.x - p.x) * (y - p.y)) / (q.y - p.y || 1e-9) + p.x) dentro = !dentro;
  }
  return dentro;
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
