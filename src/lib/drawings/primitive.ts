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
  Time,
  UTCTimestamp,
} from "lightweight-charts";
import { formatoCambio, formatoPrecio } from "@/lib/chart/format";
import type { EscalaId } from "@/types/chart";
import type { Dibujo, EstiloDibujo, PuntoDibujo } from "@/types/drawing";
import {
  extremoRayo,
  PATRONES,
  rayosGann,
  NIVELES_EXTENSION,
  NIVELES_RETROCESO,
  nivelesPosicion,
  precioExtension,
  precioRetroceso,
  impactar as buscarImpacto,
  type Impacto,
  type XY,
} from "@/lib/drawings/geometry";

export interface EscenaDibujo {
  dibujos: readonly Dibujo[];
  ocultos: boolean;
  seleccionado: string | null;
  indice: ReadonlyMap<number, number>;
  escala: EscalaId;
}

const VACIA: EscenaDibujo = {
  dibujos: [],
  ocultos: false,
  seleccionado: null,
  indice: new Map(),
  escala: "normal",
};

const FUENTE = "12px Trebuchet MS, Roboto, sans-serif";

export class CapaDibujos implements ISeriesPrimitive<Time> {
  private grafico: IChartApiBase<Time> | null = null;
  private serie: ISeriesApi<SeriesType, Time> | null = null;
  private pedir: () => void = () => undefined;
  private escena: EscenaDibujo = VACIA;
  private rango: { min: number; max: number } | null = null;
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
    let min = Number.POSITIVE_INFINITY;
    let max = Number.NEGATIVE_INFINITY;
    for (const dibujo of escena.dibujos) {
      if (dibujo.id === "preview") continue;
      for (const punto of dibujo.puntos) {
        if (escena.escala === "logarithmic" && punto.price <= 0) continue;
        min = Math.min(min, punto.price);
        max = Math.max(max, punto.price);
      }
    }
    this.rango = Number.isFinite(min) ? { min, max } : null;
    this.pedir();
  }

  proyectar(punto: PuntoDibujo): XY | null {
    if (!this.grafico || !this.serie) return null;
    const x = this.grafico.timeScale().timeToCoordinate(punto.time as UTCTimestamp);
    const y = this.serie.priceToCoordinate(punto.price);
    if (x === null || y === null) return null;
    return { x: Number(x), y: Number(y) };
  }

  leer(x: number, y: number): PuntoDibujo | null {
    if (!this.grafico || !this.serie) return null;
    const tiempo = this.grafico.timeScale().coordinateToTime(x);
    const precio = this.serie.coordinateToPrice(y);
    if (typeof tiempo !== "number" || precio === null) return null;
    return { time: tiempo, price: Number(precio) };
  }

  impactar(x: number, y: number, ancho: number, alto: number): Impacto | null {
    const visibles = this.escena.ocultos
      ? this.escena.dibujos.filter((dibujo) => dibujo.id === "preview")
      : this.escena.dibujos;
    return buscarImpacto(x, y, visibles, this.escena.seleccionado, (punto) => this.proyectar(punto), ancho, alto);
  }

  private pintar(ctx: CanvasRenderingContext2D, ancho: number, alto: number): void {
    for (const dibujo of this.escena.dibujos) {
      if ((this.escena.ocultos || dibujo.oculto) && dibujo.id !== "preview") continue;
      ctx.save();
      preparar(ctx, dibujo.estilo);
      pintarForma(ctx, dibujo, (punto) => this.proyectar(punto), ancho, alto, this.escena.indice);
      ctx.restore();
      if (dibujo.id === this.escena.seleccionado) pintarAsas(ctx, dibujo, (punto) => this.proyectar(punto));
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

function pintarForma(
  ctx: CanvasRenderingContext2D,
  dibujo: Dibujo,
  proyectar: (punto: PuntoDibujo) => XY | null,
  ancho: number,
  alto: number,
  indice: ReadonlyMap<number, number>,
): void {
  const puntos = dibujo.puntos;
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
  if (dibujo.tipo === "trendline" || dibujo.tipo === "ray") {
    if (!b) {
      marca(ctx, a, dibujo.estilo.color);
      return;
    }
    const fin = dibujo.tipo === "ray" ? extremoRayo(a, b, ancho, alto) : b;
    trazo(ctx, a, fin);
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
    pintarCaja(ctx, a, b, true);
    return;
  }
  if (dibujo.tipo === "ellipse" && b) {
    const rx = Math.max(1, Math.abs(b.x - a.x) / 2);
    const ry = Math.max(1, Math.abs(b.y - a.y) / 2);
    ctx.save();
    ctx.globalAlpha *= 0.12;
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
    ctx.globalAlpha *= 0.12;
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
    pintarMedida(ctx, a, b, puntos[0], puntos[1], indice);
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
  if (pintarNuevo(ctx, dibujo, a, b, c, proyectar, ancho, alto, indice)) return;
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
  indice: ReadonlyMap<number, number>,
): boolean {
  const puntos = dibujo.puntos;
  if (dibujo.tipo === "extended") {
    if (!b) marca(ctx, a, dibujo.estilo.color);
    else trazo(ctx, extremoRayo(b, a, ancho, alto), extremoRayo(a, b, ancho, alto));
    return true;
  }
  if (dibujo.tipo === "info-line") {
    if (!b || !puntos[0] || !puntos[1]) marca(ctx, a, dibujo.estilo.color);
    else {
      trazo(ctx, a, b);
      globo(ctx, textoMedida(puntos[0], puntos[1], indice), (a.x + b.x) / 2, (a.y + b.y) / 2, dibujo.estilo.color);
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
  if (dibujo.tipo === "pitchfork") {
    if (!b) marca(ctx, a, dibujo.estilo.color);
    else if (!c) trazo(ctx, a, b);
    else {
      const medio = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const dx = medio.x - c.x;
      const dy = medio.y - c.y;
      const rayo = (origen: XY) => extremoRayo(origen, { x: origen.x + dx, y: origen.y + dy }, ancho, alto);
      trazo(ctx, a, b);
      trazo(ctx, c, rayo(c));
      trazo(ctx, a, rayo(a));
      trazo(ctx, b, rayo(b));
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
      ctx.globalAlpha *= 0.12;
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
      globo(ctx, textoMedida(puntos[0], puntos[1], indice), (a.x + b.x) / 2, Math.max(a.y, b.y) + 16, dibujo.estilo.color);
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
        ? textoMedida(puntos[0], puntos[1], indice).split(" · ")[0] ?? ""
        : textoMedida(puntos[0], puntos[1], indice).split(" · ").slice(1).join(" · ");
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
    dibujo.tipo === "xabcd"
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
  ctx.globalAlpha *= 0.12;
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
  if (dibujo.tipo === "xabcd") {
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
  for (const ratio of NIVELES_RETROCESO) {
    const p1 = proyectar({ time: origen.time, price: origen.price + desplazamiento * ratio });
    const p2 = proyectar({ time: medio.time, price: medio.price + desplazamiento * ratio });
    if (!p1 || !p2) continue;
    trazo(ctx, p1, p2);
    etiqueta(ctx, `${(ratio * 100).toLocaleString("es-ES", { maximumFractionDigits: 1 })}%`, ancho - 4, p2.y, dibujo.estilo.color);
  }
}

function textoMedida(origen: PuntoDibujo, destino: PuntoDibujo, indice: ReadonlyMap<number, number>): string {
  const diff = destino.price - origen.price;
  const pct = origen.price === 0 ? 0 : (diff / origen.price) * 100;
  const ia = indice.get(origen.time);
  const ib = indice.get(destino.time);
  const barras = ia !== undefined && ib !== undefined ? Math.abs(ib - ia) : 0;
  const segundos = Math.abs(destino.time - origen.time);
  const lapso =
    segundos >= 86400
      ? `${Math.round(segundos / 86400)} d`
      : segundos >= 3600
        ? `${Math.round(segundos / 3600)} h`
        : `${Math.max(1, Math.round(segundos / 60))} min`;
  return `${formatoCambio.format(diff)} (${formatoCambio.format(pct)}%) · ${barras} barras · ${lapso}`;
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
  ctx.globalAlpha *= 0.14;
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
  const niveles = dibujo.tipo === "fib-extension" ? NIVELES_EXTENSION : NIVELES_RETROCESO;
  const x1 = Math.min(a.x, b.x);
  for (const ratio of niveles) {
    const precio =
      dibujo.tipo === "fib-extension" && tercero
        ? precioExtension(origen.price, destino.price, tercero.price, ratio)
        : precioRetroceso(origen.price, destino.price, ratio);
    const proy = proyectar({ time: origen.time, price: precio });
    if (!proy) continue;
    trazo(ctx, { x: x1, y: proy.y }, { x: ancho, y: proy.y });
    const texto = `${(ratio * 100).toLocaleString("es-ES", { maximumFractionDigits: 1 })}%  ${formatoPrecio.format(precio)}`;
    etiqueta(ctx, texto, ancho - 4, proy.y, dibujo.estilo.color);
  }
}

function pintarMedida(
  ctx: CanvasRenderingContext2D,
  a: XY,
  b: XY,
  origen: PuntoDibujo,
  destino: PuntoDibujo,
  indice: ReadonlyMap<number, number>,
): void {
  pintarCaja(ctx, a, b, false);
  trazo(ctx, a, b);
  const diff = destino.price - origen.price;
  const pct = origen.price === 0 ? 0 : (diff / origen.price) * 100;
  const ia = indice.get(origen.time);
  const ib = indice.get(destino.time);
  const barras = ia !== undefined && ib !== undefined ? Math.abs(ib - ia) : 0;
  const segundos = Math.abs(destino.time - origen.time);
  const lapso =
    segundos >= 86400
      ? `${Math.round(segundos / 86400)} d`
      : segundos >= 3600
        ? `${Math.round(segundos / 3600)} h`
        : `${Math.max(1, Math.round(segundos / 60))} min`;
  const texto = `${formatoCambio.format(diff)} (${formatoCambio.format(pct)}%) · ${barras} barras · ${lapso}`;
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
  ctx.save();
  ctx.font = FUENTE;
  ctx.textAlign = "left";
  ctx.textBaseline = "bottom";
  ctx.setLineDash([]);
  if (dibujo.tipo === "note") {
    const ancho = Math.max(88, ctx.measureText(texto).width + 16);
    ctx.fillStyle = "#1e222d";
    ctx.globalAlpha = 0.94;
    ctx.beginPath();
    ctx.roundRect(a.x, a.y - 26, ancho, 30, 4);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = dibujo.estilo.color;
    ctx.stroke();
    ctx.fillStyle = dibujo.estilo.color;
    ctx.fillText(texto, a.x + 8, a.y - 6);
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
    ctx.globalAlpha *= 0.12;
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

function pintarAsas(ctx: CanvasRenderingContext2D, dibujo: Dibujo, proyectar: (punto: PuntoDibujo) => XY | null): void {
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
