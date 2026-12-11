import type { CanvasRenderingTarget2D } from "fancy-canvas";
import type {
  AutoscaleInfo,
  IChartApiBase,
  IPrimitivePaneRenderer,
  IPrimitivePaneView,
  ISeriesApi,
  ISeriesPrimitive,
  SeriesAttachedParameter,
  SeriesType,
  Logical,
  Time,
} from "lightweight-charts";
import { formatoCambio, formatoPrecio } from "@/lib/chart/format";
import type { EscalaId } from "@/types/chart";
import type { Dibujo, EstiloDibujo, PuntoDibujo } from "@/types/drawing";
import type { Vela } from "@/types/market";
import { GLIFOS_ICONO } from "@/data/tools";
import {
  esquinasGirado,
  extremoRayo,
  HORQUILLAS,
  lineasHorquilla,
  PATRONES,
  puntosCurva,
  puntosCurvaDoble,
  rayosAbanicoFib,
  rayosGann,
  regresion,
  nivelesDe,
  nivelesPosicion,
  precioExtension,
  precioRetroceso,
  TRAZO_LIBRE,
  impactar as buscarImpacto,
  type DatosSerie,
  type Impacto,
  type XY,
  logicoDeTiempo,
  pasosExtremos,
  tiempoDeLogico,
  type Pasos,
  ajustarAVelas,
  lineaVwapAnclado,
  perfilRangoFijo,
  cajaIcono,
  TAM_ICONO,
  tieneFlechaFin,
} from "@/lib/drawings/geometry";

import { LOCALE, tr } from "@/i18n";

export interface EscenaDibujo {
  dibujos: readonly Dibujo[];
  ocultos: boolean;
  seleccionado: string | null;
  /** Tiempo (s) y cierre de cada vela, en orden. */
  tiempos: readonly number[];
  cierres: readonly number[];
  /** Velas completas (VWAP anclado y perfil de volumen de rango fijo). */
  velas?: readonly Vela[];
  escala: EscalaId;
}

const VACIA: EscenaDibujo = {
  dibujos: [],
  ocultos: false,
  seleccionado: null,
  tiempos: [],
  cierres: [],
  escala: "normal",
};

/** Lo que necesita cada función de pintado además del dibujo. */
interface Entorno {
  proyectar: (punto: PuntoDibujo) => XY | null;
  ancho: number;
  alto: number;
  /** Número de velas entre dos tiempos. */
  barras: (desde: number, hasta: number) => number;
  datos: DatosSerie;
}

const FUENTE = "12px Trebuchet MS, Roboto, sans-serif";
const fuente = (px: number) => `${px}px Trebuchet MS, Roboto, sans-serif`;

/** Relleno elegido en «Propiedades» del dibujo que se está pintando (o el automático). */
let rellenoActual: Dibujo["relleno"];

/** Prepara el relleno de una forma: el color/opacidad del usuario o el color del borde muy suave. */
function aplicarRelleno(ctx: CanvasRenderingContext2D, suave: number): void {
  if (!rellenoActual) {
    ctx.globalAlpha *= suave;
    return;
  }
  ctx.fillStyle = rellenoActual.color;
  ctx.globalAlpha *= Math.max(0, Math.min(100, rellenoActual.opacidad)) / 100;
}

/** Extremos de una línea prolongada a izquierda y/o derecha hasta el borde del gráfico. */
function extremosExtendidos(dibujo: Dibujo, a: XY, b: XY, ancho: number, alto: number): [XY, XY] {
  const [p, q] = a.x <= b.x ? [a, b] : [b, a];
  const inicio = dibujo.extenderIzquierda ? extremoRayo(q, p, ancho, alto) : p;
  const fin = dibujo.extenderDerecha ? extremoRayo(p, q, ancho, alto) : q;
  return [inicio, fin];
}

/** Como `extremosExtendidos`, pero el primero es siempre el lado del punto A (para las flechas). */
function extremosEnOrden(dibujo: Dibujo, a: XY, b: XY, ancho: number, alto: number): [XY, XY] {
  const [inicio, fin] = extremosExtendidos(dibujo, a, b, ancho, alto);
  return a.x <= b.x ? [inicio, fin] : [fin, inicio];
}

/** Traza la línea `desde → hasta` con puntas de flecha rellenas, del color de la línea, si se pidieron. */
function lineaConFlechas(ctx: CanvasRenderingContext2D, dibujo: Dibujo, desde: XY, hasta: XY): void {
  const largo = Math.hypot(hasta.x - desde.x, hasta.y - desde.y);
  const punta = 8 + ctx.lineWidth * 3;
  const inicio = !!dibujo.flechaInicio && largo > punta * 1.5;
  const fin = tieneFlechaFin(dibujo) && largo > punta * 1.5;
  if (!inicio && !fin) {
    trazo(ctx, desde, hasta);
    return;
  }
  // La línea se acorta un poco para que no asome por la punta.
  const ux = (hasta.x - desde.x) / largo;
  const uy = (hasta.y - desde.y) / largo;
  const recorte = dibujo.flechaEstilo === "abierta" ? 0 : punta * 0.6;
  trazo(
    ctx,
    inicio ? { x: desde.x + ux * recorte, y: desde.y + uy * recorte } : desde,
    fin ? { x: hasta.x - ux * recorte, y: hasta.y - uy * recorte } : hasta,
  );
  if (fin) dibujarPunta(ctx, dibujo, desde, hasta, punta);
  if (inicio) dibujarPunta(ctx, dibujo, hasta, desde, punta);
}

function dibujarPunta(ctx: CanvasRenderingContext2D, dibujo: Dibujo, desde: XY, punta: XY, largo: number): void {
  if (dibujo.flechaEstilo !== "abierta") {
    puntaFlecha(ctx, desde, punta, largo);
    return;
  }
  const angulo = Math.atan2(punta.y - desde.y, punta.x - desde.x);
  ctx.save();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(punta.x - largo * Math.cos(angulo - 0.5), punta.y - largo * Math.sin(angulo - 0.5));
  ctx.lineTo(punta.x, punta.y);
  ctx.lineTo(punta.x - largo * Math.cos(angulo + 0.5), punta.y - largo * Math.sin(angulo + 0.5));
  ctx.stroke();
  ctx.restore();
}

function puntaFlecha(ctx: CanvasRenderingContext2D, desde: XY, punta: XY, largo: number): void {
  const angulo = Math.atan2(punta.y - desde.y, punta.x - desde.x);
  ctx.save();
  ctx.setLineDash([]);
  ctx.fillStyle = ctx.strokeStyle;
  ctx.beginPath();
  ctx.moveTo(punta.x, punta.y);
  ctx.lineTo(punta.x - largo * Math.cos(angulo - 0.42), punta.y - largo * Math.sin(angulo - 0.42));
  ctx.lineTo(punta.x - largo * Math.cos(angulo + 0.42), punta.y - largo * Math.sin(angulo + 0.42));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Etiquetas de precio en los extremos y globo de estadísticas, si se pidieron en «Propiedades». */
function extrasLinea(ctx: CanvasRenderingContext2D, dibujo: Dibujo, a: XY, b: XY, barras: Entorno["barras"]): void {
  const [p0, p1] = dibujo.puntos;
  if (!p0 || !p1) return;
  if (dibujo.mostrarPrecios) {
    globo(ctx, formatoPrecio.format(p0.price), a.x, a.y + (a.y <= b.y ? -16 : 16), dibujo.estilo.color);
    globo(ctx, formatoPrecio.format(p1.price), b.x, b.y + (b.y < a.y ? -16 : 16), dibujo.estilo.color);
  }
  if (dibujo.mostrarInfo) {
    const angulo = (Math.atan2(a.y - b.y, b.x - a.x) * 180) / Math.PI;
    const texto = `${textoMedida(p0, p1, barras)} · ${angulo.toLocaleString(LOCALE, { maximumFractionDigits: 1 })}°`;
    globo(ctx, texto, (a.x + b.x) / 2, (a.y + b.y) / 2 + 18, dibujo.estilo.color);
  }
}

export class CapaDibujos implements ISeriesPrimitive<Time> {
  private grafico: IChartApiBase<Time> | null = null;
  private serie: ISeriesApi<SeriesType, Time> | null = null;
  private pedir: () => void = () => undefined;
  private escena: EscenaDibujo = VACIA;
  private rango: { min: number; max: number } | null = null;
  private pasos: Pasos = { inicio: 86400, fin: 86400, ciclo: 86400, plantilla: [86400], mensual: false };
  private readonly vistas: readonly IPrimitivePaneView[];
  private readonly renderizador: IPrimitivePaneRenderer = {
    draw: (target: CanvasRenderingTarget2D) => {
      target.useMediaCoordinateSpace(({ context, mediaSize }) => {
        this.pintar(context, mediaSize.width, mediaSize.height);
      });
    },
  };

  constructor() {
    const vista: IPrimitivePaneView = {
      zOrder: () => "top",
      renderer: () => this.renderizador,
    };
    this.vistas = [vista];
  }

  attached(param: SeriesAttachedParameter<Time>): void {
    this.grafico = param.chart;
    this.serie = param.series;
    this.pedir = param.requestUpdate;
  }

  detached(): void {
    this.grafico = null;
    this.serie = null;
    this.pedir = () => undefined;
  }

  paneViews(): readonly IPrimitivePaneView[] {
    return this.vistas;
  }

  autoscaleInfo(): AutoscaleInfo | null {
    if (!this.rango) return null;
    return { priceRange: { minValue: this.rango.min, maxValue: this.rango.max } };
  }

  fijar(escena: EscenaDibujo): void {
    this.escena = escena;
    this.pasos = pasosExtremos(escena.tiempos);
    let min = Number.POSITIVE_INFINITY;
    let max = Number.NEGATIVE_INFINITY;
    for (const dibujo of escena.dibujos) {
      if (dibujo.id === "preview" || dibujo.tipo === "zoom") continue;
      for (const punto of dibujo.puntos) {
        if (escena.escala === "logarithmic" && punto.price <= 0) continue;
        min = Math.min(min, punto.price);
        max = Math.max(max, punto.price);
      }
    }
    this.rango = Number.isFinite(min) ? { min, max } : null;
    this.pedir();
  }

  /**
   * Posición lógica (índice de vela, con decimales) de un tiempo. Fuera de los
   * datos se extrapola con el paso habitual entre velas, así se puede dibujar
   * en la zona vacía de la derecha (el futuro), como en TradingView.
   */
  logico(tiempo: number): number | null {
    return logicoDeTiempo(this.escena.tiempos, this.pasos, tiempo);
  }

  /** Inverso de `logico`: el tiempo que corresponde a una posición lógica. */
  tiempoDe(logico: number): number | null {
    return tiempoDeLogico(this.escena.tiempos, this.pasos, logico);
  }

  proyectar(punto: PuntoDibujo): XY | null {
    if (!this.grafico || !this.serie) return null;
    const logico = this.logico(punto.time);
    if (logico === null) return null;
    const x = this.grafico.timeScale().logicalToCoordinate(logico as Logical);
    const y = this.serie.priceToCoordinate(punto.price);
    if (x === null || y === null) return null;
    return { x: Number(x), y: Number(y) };
  }

  /**
   * Punto del gráfico bajo unas coordenadas. Con `continuo` el tiempo no se
   * ajusta a la vela más cercana (pinceles); sin él cae justo en una vela.
   */
  leer(x: number, y: number, continuo = false): PuntoDibujo | null {
    if (!this.grafico || !this.serie) return null;
    const logico = this.grafico.timeScale().coordinateToLogical(x);
    const precio = this.serie.coordinateToPrice(y);
    if (logico === null || precio === null) return null;
    const tiempo = this.tiempoDe(continuo ? Number(logico) : Math.round(Number(logico)));
    if (tiempo === null) return null;
    return { time: continuo ? tiempo : Math.round(tiempo), price: Number(precio) };
  }

  /** Amplía el gráfico al tramo horizontal entre dos coordenadas x. */
  ampliar(x1: number, x2: number): void {
    if (!this.grafico) return;
    const escala = this.grafico.timeScale();
    const desde = escala.coordinateToLogical(Math.min(x1, x2));
    const hasta = escala.coordinateToLogical(Math.max(x1, x2));
    if (desde === null || hasta === null || Number(hasta) - Number(desde) < 2) return;
    escala.setVisibleLogicalRange({ from: desde, to: hasta });
  }

  impactar(x: number, y: number, ancho: number, alto: number): Impacto | null {
    const visibles = (
      this.escena.ocultos ? this.escena.dibujos.filter((dibujo) => dibujo.id === "preview") : this.escena.dibujos
    ).map((dibujo) => ajustarAVelas(dibujo, this.escena));
    return buscarImpacto(
      x,
      y,
      visibles,
      this.escena.seleccionado,
      (punto) => this.proyectar(punto),
      ancho,
      alto,
      this.escena,
    );
  }

  private pintar(ctx: CanvasRenderingContext2D, ancho: number, alto: number): void {
    const entorno: Entorno = {
      proyectar: (punto) => this.proyectar(punto),
      ancho,
      alto,
      barras: (desde, hasta) => {
        const a = this.logico(desde);
        const b = this.logico(hasta);
        return a === null || b === null ? 0 : Math.round(Math.abs(b - a));
      },
      datos: this.escena,
    };
    for (const original of this.escena.dibujos) {
      if ((this.escena.ocultos || original.oculto) && original.id !== "preview") continue;
      const dibujo = ajustarAVelas(original, this.escena);
      ctx.save();
      preparar(ctx, dibujo.estilo);
      pintarForma(ctx, dibujo, entorno);
      ctx.restore();
      if (dibujo.id === this.escena.seleccionado) pintarAsas(ctx, dibujo, entorno.proyectar);
    }
  }
}

function preparar(ctx: CanvasRenderingContext2D, estilo: EstiloDibujo): void {
  ctx.globalAlpha = Math.max(0.05, Math.min(1, estilo.opacidad / 100));
  ctx.strokeStyle = estilo.color;
  ctx.fillStyle = estilo.color;
  ctx.lineWidth = estilo.grosor;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.setLineDash(estilo.estilo === "dashed" ? [7, 5] : estilo.estilo === "dotted" ? [1.5, 4] : []);
}

function pintarForma(ctx: CanvasRenderingContext2D, dibujo: Dibujo, entorno: Entorno): void {
  const { proyectar, ancho, alto, barras } = entorno;
  const puntos = dibujo.puntos;
  rellenoActual = dibujo.relleno;
  const a = puntos[0] ? proyectar(puntos[0]) : null;
  const b = puntos[1] ? proyectar(puntos[1]) : null;
  const c = puntos[2] ? proyectar(puntos[2]) : null;
  if (!a || !puntos[0]) return;

  if (dibujo.tipo === "horizontal") {
    trazo(ctx, { x: 0, y: a.y }, { x: ancho, y: a.y });
    etiqueta(ctx, formatoPrecio.format(puntos[0].price), ancho - 4, a.y, dibujo.estilo.color);
    return;
  }
  if (dibujo.tipo === "vertical") {
    trazo(ctx, { x: a.x, y: 0 }, { x: a.x, y: alto });
    return;
  }
  if (dibujo.tipo === "anchored-vwap") {
    pintarVwapAnclado(ctx, dibujo, a, entorno);
    return;
  }
  if (dibujo.tipo === "fixed-volume-profile") {
    if (b) pintarPerfilFijo(ctx, dibujo, a, b, entorno);
    else marca(ctx, a, dibujo.estilo.color);
    return;
  }
  if (dibujo.tipo === "trendline" || dibujo.tipo === "ray") {
    if (!b) {
      marca(ctx, a, dibujo.estilo.color);
      return;
    }
    if (dibujo.tipo === "ray") lineaConFlechas(ctx, dibujo, a, extremoRayo(a, b, ancho, alto));
    else lineaConFlechas(ctx, dibujo, ...extremosEnOrden(dibujo, a, b, ancho, alto));
    extrasLinea(ctx, dibujo, a, b, barras);
    return;
  }
  if (dibujo.tipo === "channel") {
    pintarCanal(ctx, dibujo, a, b, proyectar);
    return;
  }
  if (dibujo.tipo === "fib-retracement" || dibujo.tipo === "fib-extension") {
    pintarFibonacci(ctx, dibujo, a, b, c, proyectar, ancho);
    return;
  }
  if (dibujo.tipo === "rectangle" && b) {
    pintarCaja(
      ctx,
      { x: dibujo.extenderIzquierda ? 0 : Math.min(a.x, b.x), y: a.y },
      { x: dibujo.extenderDerecha ? ancho : Math.max(a.x, b.x), y: b.y },
      true,
    );
    if (dibujo.mostrarPrecios && puntos[0] && puntos[1]) {
      etiqueta(ctx, formatoPrecio.format(puntos[0].price), ancho - 4, a.y, dibujo.estilo.color);
      etiqueta(ctx, formatoPrecio.format(puntos[1].price), ancho - 4, b.y, dibujo.estilo.color);
    }
    return;
  }
  if (dibujo.tipo === "ellipse" && b) {
    const rx = Math.max(1, Math.abs(b.x - a.x) / 2);
    const ry = Math.max(1, Math.abs(b.y - a.y) / 2);
    ctx.save();
    aplicarRelleno(ctx, 0.12);
    ctx.beginPath();
    ctx.ellipse((a.x + b.x) / 2, (a.y + b.y) / 2, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.beginPath();
    ctx.ellipse((a.x + b.x) / 2, (a.y + b.y) / 2, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
    return;
  }
  if (dibujo.tipo === "triangle") {
    if (!b) {
      marca(ctx, a, dibujo.estilo.color);
      return;
    }
    if (!c) {
      trazo(ctx, a, b);
      return;
    }
    ctx.save();
    aplicarRelleno(ctx, 0.12);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.lineTo(c.x, c.y);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.lineTo(c.x, c.y);
    ctx.closePath();
    ctx.stroke();
    return;
  }
  if (dibujo.tipo === "measure" && b && puntos[1]) {
    pintarMedida(ctx, a, b, puntos[0], puntos[1], barras);
    return;
  }
  if ((dibujo.tipo === "long" || dibujo.tipo === "short") && b && puntos[1]) {
    pintarPosicion(ctx, dibujo, a, b, proyectar);
    return;
  }
  if (dibujo.tipo === "text" || dibujo.tipo === "note") {
    pintarTexto(ctx, dibujo, a);
    return;
  }
  if (pintarNuevo(ctx, dibujo, a, b, c, proyectar, ancho, alto, barras)) return;
  if (pintarAvanzado(ctx, dibujo, a, b, c, entorno)) return;
  marca(ctx, a, dibujo.estilo.color);
}

function pintarNuevo(
  ctx: CanvasRenderingContext2D,
  dibujo: Dibujo,
  a: XY,
  b: XY | null,
  c: XY | null,
  proyectar: (punto: PuntoDibujo) => XY | null,
  ancho: number,
  alto: number,
  barras: Entorno["barras"],
): boolean {
  const puntos = dibujo.puntos;
  if (dibujo.tipo === "extended") {
    if (!b) marca(ctx, a, dibujo.estilo.color);
    else lineaConFlechas(ctx, dibujo, extremoRayo(b, a, ancho, alto), extremoRayo(a, b, ancho, alto));
    return true;
  }
  if (dibujo.tipo === "info-line") {
    if (!b || !puntos[0] || !puntos[1]) marca(ctx, a, dibujo.estilo.color);
    else {
      lineaConFlechas(ctx, dibujo, ...extremosEnOrden(dibujo, a, b, ancho, alto));
      globo(ctx, textoMedida(puntos[0], puntos[1], barras), (a.x + b.x) / 2, (a.y + b.y) / 2, dibujo.estilo.color);
      if (dibujo.mostrarPrecios) extrasLinea(ctx, { ...dibujo, mostrarInfo: false }, a, b, barras);
    }
    return true;
  }
  if (dibujo.tipo === "horizontal-ray" && puntos[0]) {
    trazo(ctx, a, { x: ancho, y: a.y });
    etiqueta(ctx, formatoPrecio.format(puntos[0].price), ancho - 4, a.y, dibujo.estilo.color);
    return true;
  }
  if (dibujo.tipo === "crossline") {
    trazo(ctx, { x: 0, y: a.y }, { x: ancho, y: a.y });
    trazo(ctx, { x: a.x, y: 0 }, { x: a.x, y: alto });
    return true;
  }
  if (HORQUILLAS.has(dibujo.tipo)) {
    if (!b) marca(ctx, a, dibujo.estilo.color);
    else if (!c) trazo(ctx, a, b);
    else {
      const lineas = lineasHorquilla(dibujo.tipo, a, b, c, ancho, alto);
      const [mediana] = lineas;
      trazo(ctx, a, b);
      for (const [p, q] of lineas) trazo(ctx, p, q);
      if (mediana && (mediana[0].x !== c.x || mediana[0].y !== c.y)) {
        ctx.save();
        ctx.setLineDash([4, 4]);
        trazo(ctx, c, mediana[0]);
        ctx.restore();
      }
    }
    return true;
  }
  if (dibujo.tipo === "fib-channel") {
    pintarCanalFib(ctx, dibujo, a, b, proyectar, ancho);
    return true;
  }
  if (dibujo.tipo === "fib-timezone") {
    if (!b) marca(ctx, a, dibujo.estilo.color);
    else {
      for (const ratio of [0, 1, 2, 3, 5, 8]) {
        const x = a.x + (b.x - a.x) * ratio;
        if (x < -20 || x > ancho + 20) continue;
        trazo(ctx, { x, y: 0 }, { x, y: alto });
        etiqueta(ctx, String(ratio), x + 28, 16, dibujo.estilo.color);
      }
    }
    return true;
  }
  if (dibujo.tipo === "circle") {
    if (!b) marca(ctx, a, dibujo.estilo.color);
    else {
      const radio = Math.max(1, Math.hypot(b.x - a.x, b.y - a.y));
      ctx.save();
      aplicarRelleno(ctx, 0.12);
      ctx.beginPath();
      ctx.arc(a.x, a.y, radio, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.beginPath();
      ctx.arc(a.x, a.y, radio, 0, Math.PI * 2);
      ctx.stroke();
    }
    return true;
  }
  if (dibujo.tipo === "arrow") {
    if (!b) marca(ctx, a, dibujo.estilo.color);
    else {
      trazo(ctx, a, b);
      cabeza(ctx, a, b);
    }
    return true;
  }
  if (dibujo.tipo === "price-label" && puntos[0]) {
    globo(ctx, formatoPrecio.format(puntos[0].price), a.x, a.y, dibujo.estilo.color);
    return true;
  }
  if (dibujo.tipo === "arrow-up" || dibujo.tipo === "arrow-down") {
    flechaMarca(ctx, a, dibujo.tipo === "arrow-up", dibujo.estilo.color);
    return true;
  }
  if (dibujo.tipo === "date-price-range") {
    if (!b || !puntos[1]) marca(ctx, a, dibujo.estilo.color);
    else {
      pintarCaja(ctx, a, b, true);
      ctx.save();
      ctx.setLineDash([4, 4]);
      trazo(ctx, { x: (a.x + b.x) / 2, y: a.y }, { x: (a.x + b.x) / 2, y: b.y });
      trazo(ctx, { x: a.x, y: (a.y + b.y) / 2 }, { x: b.x, y: (a.y + b.y) / 2 });
      ctx.restore();
      globo(ctx, textoMedida(puntos[0], puntos[1], barras), (a.x + b.x) / 2, Math.max(a.y, b.y) + 16, dibujo.estilo.color);
    }
    return true;
  }
  if (dibujo.tipo === "gann-fan") {
    if (!b) marca(ctx, a, dibujo.estilo.color);
    else {
      for (const rayo of rayosGann(a, b)) {
        const fin = extremoRayo(a, rayo.hacia, ancho, alto);
        ctx.save();
        if (rayo.etiqueta !== "1x1") ctx.globalAlpha *= 0.75;
        trazo(ctx, a, fin);
        ctx.restore();
        textoSuelto(ctx, rayo.etiqueta, rayo.hacia.x, rayo.hacia.y, dibujo.estilo.color);
      }
    }
    return true;
  }
  if (dibujo.tipo === "flag") {
    ctx.save();
    ctx.setLineDash([]);
    ctx.lineWidth = 2;
    trazo(ctx, a, { x: a.x, y: a.y - 24 });
    ctx.beginPath();
    ctx.moveTo(a.x, a.y - 24);
    ctx.lineTo(a.x + 18, a.y - 24);
    ctx.lineTo(a.x + 13, a.y - 19);
    ctx.lineTo(a.x + 18, a.y - 14);
    ctx.lineTo(a.x, a.y - 14);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    return true;
  }
  if (PATRONES[dibujo.tipo]) {
    pintarPatron(ctx, dibujo, proyectar);
    return true;
  }
  if ((dibujo.tipo === "price-range" || dibujo.tipo === "date-range") && b && puntos[0] && puntos[1]) {
    pintarCaja(ctx, a, b, false);
    const texto =
      dibujo.tipo === "price-range"
        ? textoMedida(puntos[0], puntos[1], barras).split(" · ")[0] ?? ""
        : textoMedida(puntos[0], puntos[1], barras).split(" · ").slice(1).join(" · ");
    globo(ctx, texto, (a.x + b.x) / 2, (a.y + b.y) / 2, dibujo.estilo.color);
    return true;
  }
  return false;
}

function pintarPatron(
  ctx: CanvasRenderingContext2D,
  dibujo: Dibujo,
  proyectar: (punto: PuntoDibujo) => XY | null,
): void {
  const definicion = PATRONES[dibujo.tipo];
  if (!definicion) return;
  const pts = dibujo.puntos.map((punto) => proyectar(punto));
  const xy = pts.filter((punto): punto is XY => punto !== null);
  if (xy.length === 0) return;
  if (xy.length === 1 && xy[0]) {
    marca(ctx, xy[0], dibujo.estilo.color);
    return;
  }
  const precios = dibujo.puntos.map((punto) => punto.price);

  // Relleno suave en los armónicos y en el hombro-cabeza-hombro.
  const triangulos: [number, number, number][] =
    dibujo.tipo === "xabcd" || dibujo.tipo === "cypher"
      ? [
          [0, 1, 2],
          [2, 3, 4],
        ]
      : dibujo.tipo === "head-shoulders"
        ? [
            [0, 1, 2],
            [2, 3, 4],
            [4, 5, 6],
          ]
        : [];
  ctx.save();
  aplicarRelleno(ctx, 0.12);
  for (const [i, j, k] of triangulos) {
    const p = pts[i];
    const q = pts[j];
    const r = pts[k];
    if (!p || !q || !r) continue;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(q.x, q.y);
    ctx.lineTo(r.x, r.y);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  ctx.beginPath();
  xy.forEach((punto, indice) => (indice === 0 ? ctx.moveTo(punto.x, punto.y) : ctx.lineTo(punto.x, punto.y)));
  ctx.stroke();

  // Ratios de Fibonacci entre tramos (armónicos) y línea de cuello (HCH).
  const tramo = (i: number, j: number) => Math.abs((precios[j] ?? 0) - (precios[i] ?? 0));
  const ratio = (num: number, den: number) => (den === 0 ? "—" : (num / den).toFixed(3));
  const guia = (i: number, j: number, texto: string) => {
    const p = pts[i];
    const q = pts[j];
    if (!p || !q) return;
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.globalAlpha *= 0.7;
    trazo(ctx, p, q);
    ctx.restore();
    if (texto) globo(ctx, texto, (p.x + q.x) / 2, (p.y + q.y) / 2, dibujo.estilo.color);
  };
  if (dibujo.tipo === "abcd") {
    guia(0, 2, ratio(tramo(1, 2), tramo(0, 1)));
    guia(1, 3, ratio(tramo(2, 3), tramo(1, 2)));
  }
  if (dibujo.tipo === "xabcd" || dibujo.tipo === "cypher") {
    guia(0, 2, ratio(tramo(1, 2), tramo(0, 1)));
    guia(1, 3, ratio(tramo(2, 3), tramo(1, 2)));
    guia(2, 4, ratio(tramo(3, 4), tramo(2, 3)));
    guia(0, 4, ratio(tramo(1, 4), tramo(0, 1)));
  }
  if (dibujo.tipo === "head-shoulders") {
    const p = pts[2];
    const q = pts[4];
    if (p && q) {
      const izquierda = pts[0]?.x ?? p.x;
      const derecha = pts[6]?.x ?? q.x;
      const pendiente = q.x === p.x ? 0 : (q.y - p.y) / (q.x - p.x);
      ctx.save();
      ctx.setLineDash([6, 4]);
      trazo(
        ctx,
        { x: izquierda, y: p.y + pendiente * (izquierda - p.x) },
        { x: derecha, y: p.y + pendiente * (derecha - p.x) },
      );
      ctx.restore();
    }
  }

  // Etiquetas de cada vértice: encima si es un máximo local, debajo si es un mínimo.
  pts.forEach((punto, indice) => {
    const texto = definicion.etiquetas[indice];
    if (!punto || !texto) return;
    const previo = precios[indice - 1] ?? precios[indice + 1] ?? 0;
    const siguiente = precios[indice + 1] ?? previo;
    const actual = precios[indice] ?? 0;
    const maximo = actual >= previo && actual >= siguiente;
    globo(ctx, texto, punto.x, punto.y + (maximo ? -16 : 16), dibujo.estilo.color);
  });
}

function textoSuelto(ctx: CanvasRenderingContext2D, texto: string, x: number, y: number, color: string): void {
  ctx.save();
  ctx.font = FUENTE;
  ctx.globalAlpha = 1;
  ctx.setLineDash([]);
  ctx.fillStyle = color;
  ctx.textAlign = "left";
  ctx.textBaseline = "bottom";
  ctx.fillText(texto, x + 4, y - 2);
  ctx.restore();
}

function pintarCanalFib(
  ctx: CanvasRenderingContext2D,
  dibujo: Dibujo,
  a: XY,
  b: XY | null,
  proyectar: (punto: PuntoDibujo) => XY | null,
  ancho: number,
): void {
  const origen = dibujo.puntos[0];
  const medio = dibujo.puntos[1];
  const guia = dibujo.puntos[2];
  if (!b || !origen || !medio) {
    marca(ctx, a, dibujo.estilo.color);
    return;
  }
  if (!guia) {
    trazo(ctx, a, b);
    return;
  }
  const desplazamiento = guia.price - medio.price;
  for (const { valor: ratio, color } of nivelesDe(dibujo)) {
    const p1 = proyectar({ time: origen.time, price: origen.price + desplazamiento * ratio });
    const p2 = proyectar({ time: medio.time, price: medio.price + desplazamiento * ratio });
    if (!p1 || !p2) continue;
    ctx.save();
    if (color) ctx.strokeStyle = color;
    trazo(ctx, p1, p2);
    ctx.restore();
    etiqueta(ctx, `${(ratio * 100).toLocaleString(LOCALE, { maximumFractionDigits: 1 })}%`, ancho - 4, p2.y, color ?? dibujo.estilo.color);
  }
}

function textoMedida(origen: PuntoDibujo, destino: PuntoDibujo, contar: Entorno["barras"]): string {
  const diff = destino.price - origen.price;
  const pct = origen.price === 0 ? 0 : (diff / origen.price) * 100;
  const barras = contar(origen.time, destino.time);
  const segundos = Math.abs(destino.time - origen.time);
  const lapso =
    segundos >= 86400
      ? `${Math.round(segundos / 86400)} d`
      : segundos >= 3600
        ? `${Math.round(segundos / 3600)} h`
        : `${Math.max(1, Math.round(segundos / 60))} min`;
  return tr("{0} ({1}%) · {2} barras · {3}", formatoCambio.format(diff), formatoCambio.format(pct), barras, lapso);
}

function cabeza(ctx: CanvasRenderingContext2D, a: XY, b: XY): void {
  const angulo = Math.atan2(b.y - a.y, b.x - a.x);
  const largo = 12;
  ctx.beginPath();
  ctx.moveTo(b.x, b.y);
  ctx.lineTo(b.x - largo * Math.cos(angulo - 0.4), b.y - largo * Math.sin(angulo - 0.4));
  ctx.moveTo(b.x, b.y);
  ctx.lineTo(b.x - largo * Math.cos(angulo + 0.4), b.y - largo * Math.sin(angulo + 0.4));
  ctx.stroke();
}

function flechaMarca(ctx: CanvasRenderingContext2D, a: XY, arriba: boolean, color: string): void {
  ctx.save();
  ctx.fillStyle = color;
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  const base = arriba ? 14 : -14;
  ctx.lineTo(a.x - 7, a.y + base);
  ctx.lineTo(a.x + 7, a.y + base);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function pintarCanal(
  ctx: CanvasRenderingContext2D,
  dibujo: Dibujo,
  a: XY,
  b: XY | null,
  proyectar: (punto: PuntoDibujo) => XY | null,
): void {
  const origen = dibujo.puntos[0];
  const medio = dibujo.puntos[1];
  const guia = dibujo.puntos[2];
  if (!b || !origen || !medio) {
    marca(ctx, a, dibujo.estilo.color);
    return;
  }
  if (!guia) {
    trazo(ctx, a, b);
    return;
  }
  const desplazamiento = guia.price - medio.price;
  const a2 = proyectar({ time: origen.time, price: origen.price + desplazamiento });
  const b2 = proyectar({ time: medio.time, price: medio.price + desplazamiento });
  if (!a2 || !b2) {
    trazo(ctx, a, b);
    return;
  }
  ctx.save();
  aplicarRelleno(ctx, 0.14);
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.lineTo(b2.x, b2.y);
  ctx.lineTo(a2.x, a2.y);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  trazo(ctx, a, b);
  trazo(ctx, a2, b2);
  trazo(ctx, a, a2);
  trazo(ctx, b, b2);
}

function pintarFibonacci(
  ctx: CanvasRenderingContext2D,
  dibujo: Dibujo,
  a: XY,
  b: XY | null,
  c: XY | null,
  proyectar: (punto: PuntoDibujo) => XY | null,
  ancho: number,
): void {
  const origen = dibujo.puntos[0];
  const destino = dibujo.puntos[1];
  const tercero = dibujo.puntos[2];
  if (!origen) return;
  if (!b || !destino) {
    marca(ctx, a, dibujo.estilo.color);
    return;
  }
  ctx.save();
  ctx.globalAlpha *= 0.45;
  trazo(ctx, a, b);
  if (c) trazo(ctx, b, c);
  ctx.restore();
  if (dibujo.tipo === "fib-extension" && !tercero) return;
  // Por defecto los niveles se prolongan a la derecha; en «Propiedades» se puede cambiar.
  const x1 = dibujo.extenderIzquierda ? 0 : Math.min(a.x, b.x);
  const x2 = dibujo.extenderDerecha === false ? Math.max(a.x, b.x) : ancho;
  for (const { valor: ratio, color } of nivelesDe(dibujo)) {
    const precio =
      dibujo.tipo === "fib-extension" && tercero
        ? precioExtension(origen.price, destino.price, tercero.price, ratio)
        : precioRetroceso(origen.price, destino.price, ratio);
    const proy = proyectar({ time: origen.time, price: precio });
    if (!proy) continue;
    ctx.save();
    if (color) ctx.strokeStyle = color;
    trazo(ctx, { x: x1, y: proy.y }, { x: x2, y: proy.y });
    ctx.restore();
    const texto = `${(ratio * 100).toLocaleString(LOCALE, { maximumFractionDigits: 1 })}%  ${formatoPrecio.format(precio)}`;
    etiqueta(ctx, texto, x2 - 4, proy.y, color ?? dibujo.estilo.color);
  }
}

function pintarMedida(
  ctx: CanvasRenderingContext2D,
  a: XY,
  b: XY,
  origen: PuntoDibujo,
  destino: PuntoDibujo,
  contar: Entorno["barras"],
): void {
  pintarCaja(ctx, a, b, false);
  trazo(ctx, a, b);
  const diff = destino.price - origen.price;
  const texto = textoMedida(origen, destino, contar);
  const color = diff >= 0 ? "#089981" : "#f23645";
  const medio = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  globo(ctx, texto, medio.x, medio.y, color);
}

function pintarPosicion(
  ctx: CanvasRenderingContext2D,
  dibujo: Dibujo,
  a: XY,
  b: XY,
  proyectar: (punto: PuntoDibujo) => XY | null,
): void {
  const entrada = dibujo.puntos[0];
  const objetivo = dibujo.puntos[1];
  if (!entrada || !objetivo) return;
  const { stop } = nivelesPosicion(entrada.price, objetivo.price);
  const parada = proyectar({ time: entrada.time, price: stop });
  const x2 = Math.abs(b.x - a.x) < 48 ? a.x + 84 : b.x;
  relleno(ctx, a.x, x2, a.y, b.y, "#089981");
  if (parada) relleno(ctx, a.x, x2, a.y, parada.y, "#f23645");
  ctx.save();
  ctx.strokeStyle = "#089981";
  ctx.setLineDash([]);
  trazo(ctx, { x: a.x, y: a.y }, { x: x2, y: a.y });
  trazo(ctx, { x: a.x, y: b.y }, { x: x2, y: b.y });
  if (parada) {
    ctx.strokeStyle = "#f23645";
    trazo(ctx, { x: a.x, y: parada.y }, { x: x2, y: parada.y });
  }
  ctx.restore();
  const nombre = dibujo.tipo === "long" ? "Largo" : "Corto";
  globo(ctx, `${nombre} 1:1`, (a.x + x2) / 2, (a.y + b.y) / 2, dibujo.tipo === "long" ? "#089981" : "#f23645");
}

function pintarTexto(ctx: CanvasRenderingContext2D, dibujo: Dibujo, a: XY): void {
  const texto = dibujo.texto?.trim() ?? "";
  if (!texto) {
    marca(ctx, a, dibujo.estilo.color);
    return;
  }
  const tam = dibujo.tamTexto ?? 12;
  const escala = tam / 12;
  ctx.save();
  ctx.font = fuente(tam);
  ctx.textAlign = "left";
  ctx.textBaseline = "bottom";
  ctx.setLineDash([]);
  if (dibujo.tipo === "note") {
    const ancho = Math.max(88, ctx.measureText(texto).width + 16);
    ctx.fillStyle = dibujo.relleno?.color ?? "#1e222d";
    ctx.globalAlpha = dibujo.relleno ? dibujo.relleno.opacidad / 100 : 0.94;
    ctx.beginPath();
    ctx.roundRect(a.x, a.y - 26 * escala, ancho, 30 * escala, 4);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = dibujo.estilo.color;
    ctx.stroke();
    ctx.fillStyle = dibujo.estilo.color;
    ctx.fillText(texto, a.x + 8, a.y - 6 * escala);
  } else {
    ctx.fillStyle = dibujo.estilo.color;
    ctx.fillText(texto, a.x, a.y);
  }
  ctx.restore();
}

function pintarCaja(ctx: CanvasRenderingContext2D, a: XY, b: XY, rellenar: boolean): void {
  const x = Math.min(a.x, b.x);
  const y = Math.min(a.y, b.y);
  const ancho = Math.abs(b.x - a.x);
  const alto = Math.abs(b.y - a.y);
  if (rellenar) {
    ctx.save();
    aplicarRelleno(ctx, 0.12);
    ctx.fillRect(x, y, ancho, alto);
    ctx.restore();
  }
  ctx.strokeRect(x, y, ancho, alto);
}

function relleno(ctx: CanvasRenderingContext2D, x1: number, x2: number, y1: number, y2: number, color: string): void {
  ctx.save();
  ctx.globalAlpha = 0.18;
  ctx.fillStyle = color;
  ctx.fillRect(Math.min(x1, x2), Math.min(y1, y2), Math.abs(x2 - x1), Math.abs(y2 - y1));
  ctx.restore();
}

function trazo(ctx: CanvasRenderingContext2D, a: XY, b: XY): void {
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
}

function marca(ctx: CanvasRenderingContext2D, punto: XY, color: string): void {
  ctx.save();
  ctx.fillStyle = color;
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.arc(punto.x, punto.y, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function etiqueta(ctx: CanvasRenderingContext2D, texto: string, x: number, y: number, color: string): void {
  ctx.save();
  ctx.font = FUENTE;
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  const ancho = ctx.measureText(texto).width;
  ctx.fillStyle = "rgba(19, 23, 34, 0.82)";
  ctx.fillRect(x - ancho - 8, y - 8, ancho + 8, 16);
  ctx.fillStyle = color;
  ctx.fillText(texto, x, y);
  ctx.restore();
}

function globo(ctx: CanvasRenderingContext2D, texto: string, x: number, y: number, color: string): void {
  ctx.save();
  ctx.font = FUENTE;
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const ancho = ctx.measureText(texto).width + 14;
  ctx.fillStyle = "#1e222d";
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x - ancho / 2, y - 11, ancho, 22, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.fillText(texto, x, y);
  ctx.restore();
}

/** VWAP anclado: línea desde la vela del ancla hasta la última, con su valor a la derecha. */
function pintarVwapAnclado(ctx: CanvasRenderingContext2D, dibujo: Dibujo, a: XY, entorno: Entorno): void {
  const valores = lineaVwapAnclado(dibujo, entorno.datos);
  const linea = valores.map((punto) => entorno.proyectar(punto)).filter((punto): punto is XY => punto !== null);
  marca(ctx, a, dibujo.estilo.color);
  if (linea.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(linea[0]!.x, linea[0]!.y);
  for (let i = 1; i < linea.length; i += 1) ctx.lineTo(linea[i]!.x, linea[i]!.y);
  ctx.stroke();
  const ultimo = valores[valores.length - 1];
  const fin = linea[linea.length - 1]!;
  if (ultimo) etiqueta(ctx, `VWAP ${formatoPrecio.format(ultimo.price)}`, entorno.ancho - 4, fin.y, dibujo.estilo.color);
}

/**
 * Perfil de volumen de rango fijo: caja entre los dos puntos con el volumen de
 * cada franja de precio (más intenso en la zona de valor del 70 %) y el POC.
 */
function pintarPerfilFijo(ctx: CanvasRenderingContext2D, dibujo: Dibujo, a: XY, b: XY, entorno: Entorno): void {
  const perfil = perfilRangoFijo(dibujo, entorno.datos);
  const izquierda = Math.min(a.x, b.x);
  const derecha = Math.max(a.x, b.x);
  const color = dibujo.estilo.color;
  ctx.save();
  ctx.globalAlpha *= 0.06;
  ctx.fillRect(izquierda, Math.min(a.y, b.y), derecha - izquierda, Math.abs(b.y - a.y));
  ctx.restore();
  if (!perfil) return;
  const anchoMax = Math.max(20, (derecha - izquierda) * 0.6);
  const y = (precio: number) => entorno.proyectar({ time: dibujo.puntos[0]!.time, price: precio })?.y ?? null;
  ctx.save();
  ctx.setLineDash([]);
  for (let f = 0; f < perfil.filas; f += 1) {
    const y0 = y(perfil.minimo + perfil.alto * f);
    const y1 = y(perfil.minimo + perfil.alto * (f + 1));
    if (y0 === null || y1 === null) continue;
    const arriba = Math.min(y0, y1) + 0.5;
    const alto = Math.max(1, Math.abs(y0 - y1) - 1);
    const total = (perfil.sube[f] ?? 0) + (perfil.baja[f] ?? 0);
    const enZona = f >= perfil.zonaValor.desde && f <= perfil.zonaValor.hasta;
    const anchoSube = ((perfil.sube[f] ?? 0) / perfil.mayor) * anchoMax;
    const anchoTotal = (total / perfil.mayor) * anchoMax;
    ctx.globalAlpha = enZona ? 0.6 : 0.25;
    ctx.fillStyle = "#089981";
    ctx.fillRect(izquierda, arriba, anchoSube, alto);
    ctx.fillStyle = "#f23645";
    ctx.fillRect(izquierda + anchoSube, arriba, anchoTotal - anchoSube, alto);
  }
  const yPoc = y(perfil.minimo + perfil.alto * (perfil.poc + 0.5));
  if (yPoc !== null) {
    ctx.globalAlpha = 1;
    ctx.strokeStyle = "#ff9800";
    ctx.lineWidth = 2;
    trazo(ctx, { x: izquierda, y: yPoc }, { x: derecha, y: yPoc });
    textoSuelto(ctx, "POC", derecha + 4, yPoc + 4, "#ff9800");
  }
  ctx.restore();
  ctx.save();
  ctx.setLineDash([4, 3]);
  ctx.globalAlpha *= 0.7;
  ctx.strokeStyle = color;
  ctx.strokeRect(izquierda, Math.min(a.y, b.y), derecha - izquierda, Math.abs(b.y - a.y));
  ctx.restore();
}

function pintarAsas(ctx: CanvasRenderingContext2D, dibujo: Dibujo, proyectar: (punto: PuntoDibujo) => XY | null): void {
  if (TRAZO_LIBRE.has(dibujo.tipo)) {
    // En los pinceles no hay asas: se marca el recuadro que ocupa el trazo.
    const pts = dibujo.puntos.map(proyectar).filter((punto): punto is XY => punto !== null);
    if (pts.length === 0) return;
    const xs = pts.map((punto) => punto.x);
    const ys = pts.map((punto) => punto.y);
    const margen = dibujo.tipo === "highlighter" ? dibujo.estilo.grosor * 3 : 4;
    ctx.save();
    ctx.globalAlpha = 0.8;
    ctx.lineWidth = 1;
    ctx.strokeStyle = "#2962ff";
    ctx.setLineDash([4, 3]);
    ctx.strokeRect(
      Math.min(...xs) - margen,
      Math.min(...ys) - margen,
      Math.max(...xs) - Math.min(...xs) + margen * 2,
      Math.max(...ys) - Math.min(...ys) + margen * 2,
    );
    ctx.restore();
    return;
  }
  ctx.save();
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;
  ctx.lineWidth = 1;
  ctx.fillStyle = "#131722";
  ctx.strokeStyle = "#d1d4dc";
  for (const punto of dibujo.puntos) {
    const proy = proyectar(punto);
    if (!proy) continue;
    ctx.beginPath();
    ctx.rect(proy.x - 4, proy.y - 4, 8, 8);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

/** Herramientas de las secciones «Pinceles», «Flechas», «Formas», canales, Gann, iconos… */
function pintarAvanzado(
  ctx: CanvasRenderingContext2D,
  dibujo: Dibujo,
  a: XY,
  b: XY | null,
  c: XY | null,
  entorno: Entorno,
): boolean {
  const { proyectar, ancho, alto } = entorno;
  const color = dibujo.estilo.color;
  const glifo = GLIFOS_ICONO[dibujo.tipo];
  if (glifo) {
    const caja = cajaIcono(dibujo, a);
    const tam = dibujo.tamIcono ?? TAM_ICONO;
    ctx.save();
    ctx.setLineDash([]);
    if (dibujo.iconoColor) {
      const imagen = iconoTintado(glifo, color, tam);
      const lado = imagen.width / imagen.escala;
      ctx.drawImage(imagen.lienzo, caja.x - lado / 2, caja.y - lado / 2, lado, lado);
    } else {
      ctx.font = fuenteEmoji(tam);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(glifo, caja.x, caja.y);
    }
    const etiquetaIcono = dibujo.texto?.trim();
    if (etiquetaIcono) {
      ctx.font = fuente(Math.max(10, Math.round(tam * 0.42)));
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.lineWidth = 3;
      ctx.strokeStyle = "rgba(19, 23, 34, 0.85)";
      ctx.strokeText(etiquetaIcono, caja.x, caja.y + caja.radio * 0.85);
      ctx.fillStyle = color;
      ctx.fillText(etiquetaIcono, caja.x, caja.y + caja.radio * 0.85);
    }
    ctx.restore();
    return true;
  }
  if (dibujo.tipo === "zoom") {
    if (!b) return true;
    ctx.save();
    ctx.globalAlpha = 0.12;
    ctx.fillStyle = "#2962ff";
    ctx.fillRect(Math.min(a.x, b.x), 0, Math.abs(b.x - a.x), alto);
    ctx.restore();
    ctx.save();
    ctx.lineWidth = 1;
    ctx.strokeStyle = "#2962ff";
    ctx.setLineDash([4, 4]);
    trazo(ctx, { x: a.x, y: 0 }, { x: a.x, y: alto });
    trazo(ctx, { x: b.x, y: 0 }, { x: b.x, y: alto });
    ctx.restore();
    return true;
  }
  if (dibujo.tipo === "brush" || dibujo.tipo === "highlighter") {
    const pts = dibujo.puntos.map(proyectar).filter((punto): punto is XY => punto !== null);
    ctx.setLineDash([]);
    if (dibujo.tipo === "highlighter") {
      ctx.lineWidth = dibujo.estilo.grosor * 5;
      ctx.lineCap = "round";
    }
    trazoSuave(ctx, pts);
    return true;
  }
  if (!b) {
    marca(ctx, a, color);
    return true;
  }
  const puntos = dibujo.puntos;

  if (dibujo.tipo === "path" || dibujo.tipo === "polyline") {
    const pts = puntos.map(proyectar).filter((punto): punto is XY => punto !== null);
    if (pts.length < 2) return true;
    ctx.beginPath();
    pts.forEach((punto, i) => (i === 0 ? ctx.moveTo(punto.x, punto.y) : ctx.lineTo(punto.x, punto.y)));
    if (dibujo.tipo === "polyline" && dibujo.cerrado) {
      ctx.closePath();
      ctx.save();
      aplicarRelleno(ctx, 0.12);
      ctx.fill();
      ctx.restore();
    }
    ctx.stroke();
    if (!(dibujo.tipo === "polyline" && dibujo.cerrado)) {
      const [primero, segundo] = pts;
      const ultimo = pts[pts.length - 1];
      const penultimo = pts[pts.length - 2];
      const punta = 8 + ctx.lineWidth * 3;
      if (tieneFlechaFin(dibujo) && ultimo && penultimo) dibujarPunta(ctx, dibujo, penultimo, ultimo, punta);
      if (dibujo.flechaInicio && primero && segundo) dibujarPunta(ctx, dibujo, segundo, primero, punta);
    }
    return true;
  }
  if (dibujo.tipo === "arrow-marker") {
    flechaGruesa(ctx, a, b, 4 + dibujo.estilo.grosor * 2);
    return true;
  }
  if (dibujo.tipo === "trend-angle") {
    lineaConFlechas(ctx, dibujo, ...extremosEnOrden(dibujo, a, b, ancho, alto));
    const angulo = Math.atan2(a.y - b.y, b.x - a.x);
    const radio = Math.min(40, Math.max(18, Math.hypot(b.x - a.x, b.y - a.y) / 3));
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1;
    trazo(ctx, a, { x: a.x + radio + 14, y: a.y });
    ctx.beginPath();
    ctx.arc(a.x, a.y, radio, 0, -angulo, angulo > 0);
    ctx.stroke();
    ctx.restore();
    textoSuelto(ctx, `${((angulo * 180) / Math.PI).toLocaleString(LOCALE, { maximumFractionDigits: 1 })}°`, a.x + radio + 2, a.y - 2, color);
    return true;
  }
  if (dibujo.tipo === "callout") {
    const texto = dibujo.texto?.trim() || "Texto";
    const tam = dibujo.tamTexto ?? 12;
    ctx.save();
    ctx.font = fuente(tam);
    ctx.setLineDash([]);
    const anchoCaja = Math.max(88, ctx.measureText(texto).width + 16);
    const caja = { x: b.x, y: b.y - 26 * (tam / 12), w: anchoCaja, h: 30 * (tam / 12) };
    const centro = { x: caja.x + caja.w / 2, y: caja.y + caja.h / 2 };
    ctx.lineWidth = 1;
    ctx.fillStyle = dibujo.relleno?.color ?? "#1e222d";
    ctx.globalAlpha = dibujo.relleno ? dibujo.relleno.opacidad / 100 : 0.94;
    ctx.beginPath();
    ctx.moveTo(centro.x - 8, centro.y);
    ctx.lineTo(a.x, a.y);
    ctx.lineTo(centro.x + 8, centro.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(caja.x, caja.y, caja.w, caja.h, 4);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.textBaseline = "middle";
    ctx.fillText(texto, caja.x + 8, centro.y);
    ctx.restore();
    return true;
  }
  if (dibujo.tipo === "fib-fan") {
    for (const { hacia, ratio } of rayosAbanicoFib(a, b, nivelesDe(dibujo).map((nivel) => nivel.valor))) {
      trazo(ctx, a, extremoRayo(a, hacia, ancho, alto));
      textoSuelto(ctx, ratio.toString(), hacia.x, hacia.y, color);
    }
    ctx.save();
    ctx.globalAlpha *= 0.4;
    ctx.setLineDash([4, 4]);
    pintarCaja(ctx, a, b, false);
    ctx.restore();
    return true;
  }
  if (dibujo.tipo === "fib-circles" || dibujo.tipo === "fib-arcs") {
    const radio = Math.hypot(b.x - a.x, b.y - a.y);
    const direccion = Math.atan2(b.y - a.y, b.x - a.x);
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.globalAlpha *= 0.5;
    trazo(ctx, a, b);
    ctx.restore();
    for (const { valor: ratio } of nivelesDe(dibujo)) {
      const r = radio * ratio;
      ctx.beginPath();
      if (dibujo.tipo === "fib-circles") ctx.arc(a.x, a.y, r, 0, Math.PI * 2);
      else ctx.arc(a.x, a.y, r, direccion - Math.PI / 2, direccion + Math.PI / 2);
      ctx.stroke();
      textoSuelto(ctx, ratio.toString(), a.x + Math.cos(direccion) * r, a.y + Math.sin(direccion) * r, color);
    }
    return true;
  }
  if (dibujo.tipo === "gann-box") {
    pintarCaja(ctx, a, b, true);
    ctx.save();
    ctx.globalAlpha *= 0.6;
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    const nivelesGann = nivelesDe(dibujo)
      .map((nivel) => nivel.valor)
      .filter((valor) => valor > 0 && valor < 1);
    for (const ratio of nivelesGann) {
      const x = a.x + (b.x - a.x) * ratio;
      const y = a.y + (b.y - a.y) * ratio;
      trazo(ctx, { x, y: a.y }, { x, y: b.y });
      trazo(ctx, { x: a.x, y }, { x: b.x, y });
    }
    ctx.restore();
    // Etiquetas de cada nivel encima de la caja, saltando las que no caben.
    let ultimaX = Number.NEGATIVE_INFINITY;
    const niveles = [0, ...nivelesGann, 1];
    for (const ratio of b.x >= a.x ? niveles : [...niveles].reverse()) {
      const x = a.x + (b.x - a.x) * ratio;
      if (x - ultimaX < 34 && ratio !== 1) continue;
      ultimaX = x;
      textoSuelto(ctx, ratio.toString(), x - 8, Math.min(a.y, b.y) - 2, color);
    }
    return true;
  }
  if (dibujo.tipo === "regression") {
    const reg = regresion(dibujo, entorno.datos);
    if (!reg) {
      trazo(ctx, a, b);
      return true;
    }
    const linea = (desplazamiento: number) => {
      const p = proyectar({ time: reg.desde, price: reg.base(reg.desde) + desplazamiento });
      const q = proyectar({ time: reg.hasta, price: reg.base(reg.hasta) + desplazamiento });
      return p && q ? ([p, q] as const) : null;
    };
    const sup = linea(2 * reg.desviacion);
    const inf = linea(-2 * reg.desviacion);
    const centro = linea(0);
    if (sup && inf) {
      ctx.save();
      aplicarRelleno(ctx, 0.1);
      ctx.beginPath();
      ctx.moveTo(sup[0].x, sup[0].y);
      ctx.lineTo(sup[1].x, sup[1].y);
      ctx.lineTo(inf[1].x, inf[1].y);
      ctx.lineTo(inf[0].x, inf[0].y);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.setLineDash([6, 4]);
      trazo(ctx, sup[0], sup[1]);
      trazo(ctx, inf[0], inf[1]);
      ctx.restore();
    }
    if (centro) trazo(ctx, centro[0], centro[1]);
    return true;
  }
  if (!c) {
    trazo(ctx, a, b);
    return true;
  }
  if (dibujo.tipo === "rotated-rectangle") {
    poligono(ctx, esquinasGirado(a, b, c), true);
    return true;
  }
  if (dibujo.tipo === "arc" || dibujo.tipo === "curve") {
    const pts = puntosCurva(a, b, c);
    if (dibujo.tipo === "arc") poligono(ctx, pts, true, false);
    else linea(ctx, pts);
    return true;
  }
  if (dibujo.tipo === "double-curve") {
    linea(ctx, puntosCurvaDoble(a, b, c));
    return true;
  }
  if (dibujo.tipo === "flat-top-bottom") {
    const a2 = { x: a.x, y: c.y };
    const b2 = { x: b.x, y: c.y };
    poligono(ctx, [a, b, b2, a2], true, false);
    trazo(ctx, a, b);
    trazo(ctx, a2, b2);
    return true;
  }
  if (dibujo.tipo === "disjoint-channel") {
    const inicio = { x: a.x, y: c.y };
    const fin = { x: b.x, y: c.y - (b.y - a.y) };
    poligono(ctx, [a, b, fin, inicio], true, false);
    trazo(ctx, a, b);
    trazo(ctx, inicio, fin);
    return true;
  }
  return false;
}

function linea(ctx: CanvasRenderingContext2D, pts: readonly XY[]): void {
  ctx.beginPath();
  pts.forEach((punto, i) => (i === 0 ? ctx.moveTo(punto.x, punto.y) : ctx.lineTo(punto.x, punto.y)));
  ctx.stroke();
}

/** Polígono con relleno suave; `borde=false` solo rellena. */
function poligono(ctx: CanvasRenderingContext2D, pts: readonly XY[], rellenar: boolean, borde = true): void {
  ctx.beginPath();
  pts.forEach((punto, i) => (i === 0 ? ctx.moveTo(punto.x, punto.y) : ctx.lineTo(punto.x, punto.y)));
  ctx.closePath();
  if (rellenar) {
    ctx.save();
    aplicarRelleno(ctx, 0.12);
    ctx.fill();
    ctx.restore();
  }
  if (borde) ctx.stroke();
  else if (pts.length > 0) {
    // Solo el contorno curvo (sin la cuerda de cierre) para el arco.
    linea(ctx, pts);
  }
}

/** Trazo a mano alzada suavizado con curvas entre los puntos medios. */
function trazoSuave(ctx: CanvasRenderingContext2D, pts: readonly XY[]): void {
  const primero = pts[0];
  if (!primero) return;
  if (pts.length === 1) {
    ctx.beginPath();
    ctx.arc(primero.x, primero.y, Math.max(1, ctx.lineWidth / 2), 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  ctx.beginPath();
  ctx.moveTo(primero.x, primero.y);
  for (let i = 1; i < pts.length - 1; i += 1) {
    const p = pts[i];
    const q = pts[i + 1];
    if (!p || !q) continue;
    ctx.quadraticCurveTo(p.x, p.y, (p.x + q.x) / 2, (p.y + q.y) / 2);
  }
  const ultimo = pts[pts.length - 1];
  if (ultimo) ctx.lineTo(ultimo.x, ultimo.y);
  ctx.stroke();
}

/** Flecha rellena de cuerpo grueso (el «marcador de flecha» de TradingView). */
function flechaGruesa(ctx: CanvasRenderingContext2D, a: XY, b: XY, grosor: number): void {
  const largo = Math.hypot(b.x - a.x, b.y - a.y);
  if (largo < 1) return;
  const ux = (b.x - a.x) / largo;
  const uy = (b.y - a.y) / largo;
  const nx = -uy;
  const ny = ux;
  const cabezaLargo = Math.min(largo * 0.6, grosor * 3.2);
  const cabezaAncho = grosor * 1.6;
  const base = { x: b.x - ux * cabezaLargo, y: b.y - uy * cabezaLargo };
  const m = grosor / 2;
  ctx.save();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(a.x + nx * m * 0.4, a.y + ny * m * 0.4);
  ctx.lineTo(base.x + nx * m, base.y + ny * m);
  ctx.lineTo(base.x + nx * cabezaAncho, base.y + ny * cabezaAncho);
  ctx.lineTo(b.x, b.y);
  ctx.lineTo(base.x - nx * cabezaAncho, base.y - ny * cabezaAncho);
  ctx.lineTo(base.x - nx * m, base.y - ny * m);
  ctx.lineTo(a.x - nx * m * 0.4, a.y - ny * m * 0.4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// ── Iconos con el color del dibujo ───────────────────────────────────────

function fuenteEmoji(tam: number): string {
  return `${tam}px 'Segoe UI Emoji', 'Apple Color Emoji', 'Noto Color Emoji', sans-serif`;
}

interface IconoPintado {
  lienzo: HTMLCanvasElement;
  width: number;
  escala: number;
}

const cacheIconos = new Map<string, IconoPintado>();

/**
 * El emoji pintado con un color: se pasa a gris (para conservar el relieve),
 * se mezcla con el color en modo «superponer» y se recorta con la silueta
 * del emoji. Se guarda en caché por glifo, color y tamaño.
 */
function iconoTintado(glifo: string, color: string, tam: number): IconoPintado {
  const escala = Math.max(1, Math.min(3, window.devicePixelRatio || 1));
  const clave = `${glifo}|${color}|${tam}|${escala}`;
  const guardado = cacheIconos.get(clave);
  if (guardado) return guardado;
  const lado = Math.ceil(tam * 1.4 * escala);
  const lienzo = document.createElement("canvas");
  lienzo.width = lado;
  lienzo.height = lado;
  const c = lienzo.getContext("2d");
  const resultado = { lienzo, width: lado, escala };
  if (!c) return resultado;
  const emoji = (filtro: string) => {
    c.filter = filtro;
    c.font = fuenteEmoji(tam * escala);
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(glifo, lado / 2, lado / 2);
    c.filter = "none";
  };
  emoji("grayscale(1) contrast(0.75) brightness(1.3)");
  c.globalCompositeOperation = "overlay";
  c.fillStyle = color;
  c.fillRect(0, 0, lado, lado);
  c.globalCompositeOperation = "destination-in";
  emoji("none");
  c.globalCompositeOperation = "source-over";
  if (cacheIconos.size > 200) cacheIconos.clear();
  cacheIconos.set(clave, resultado);
  return resultado;
}
