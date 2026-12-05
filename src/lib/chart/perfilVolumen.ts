import type { CanvasRenderingTarget2D } from "fancy-canvas";
import type {
  IChartApiBase,
  IPrimitivePaneRenderer,
  IPrimitivePaneView,
  ISeriesApi,
  ISeriesPrimitive,
  SeriesAttachedParameter,
  SeriesType,
  Time,
} from "lightweight-charts";
import type { Vela } from "@/types/market";

export interface Perfil {
  minimo: number;
  /** Alto de cada franja de precio. */
  alto: number;
  filas: number;
  sube: number[];
  baja: number[];
  /** Franja con más volumen (Point of Control). */
  poc: number;
  /** Volumen de la franja del POC. */
  mayor: number;
  /** Zona de valor: franjas [desde, hasta] con el 70 % del volumen alrededor del POC. */
  zonaValor: { desde: number; hasta: number };
}

/**
 * Reparte el volumen de las velas [desde, hasta] en franjas de precio
 * (alcista / bajista según la vela). El volumen de cada vela se reparte por
 * igual entre las franjas que toca su rango.
 */
export function calcularPerfil(velas: readonly Vela[], desde: number, hasta: number, filasPedidas: number): Perfil | null {
  let minimo = Number.POSITIVE_INFINITY;
  let maximo = Number.NEGATIVE_INFINITY;
  for (let i = desde; i <= hasta; i += 1) {
    const vela = velas[i];
    if (!vela) continue;
    minimo = Math.min(minimo, vela.low);
    maximo = Math.max(maximo, vela.high);
  }
  if (!(maximo > minimo)) return null;
  const filas = Math.max(6, Math.round(filasPedidas));
  const alto = (maximo - minimo) / filas;
  const sube = new Array<number>(filas).fill(0);
  const baja = new Array<number>(filas).fill(0);
  for (let i = desde; i <= hasta; i += 1) {
    const vela = velas[i];
    if (!vela || vela.volume <= 0) continue;
    const f0 = Math.min(filas - 1, Math.floor((vela.low - minimo) / alto));
    const f1 = Math.min(filas - 1, Math.floor((vela.high - minimo) / alto));
    const parte = vela.volume / (f1 - f0 + 1);
    const destino = vela.close >= vela.open ? sube : baja;
    for (let f = f0; f <= f1; f += 1) destino[f] = (destino[f] ?? 0) + parte;
  }
  let mayor = 0;
  let poc = 0;
  let total = 0;
  const volumen = (f: number) => (sube[f] ?? 0) + (baja[f] ?? 0);
  for (let f = 0; f < filas; f += 1) {
    total += volumen(f);
    if (volumen(f) > mayor) {
      mayor = volumen(f);
      poc = f;
    }
  }
  if (mayor === 0) return null;
  // Zona de valor: se amplía desde el POC hacia el lado con más volumen hasta llegar al 70 %.
  let bajo = poc;
  let altoZona = poc;
  let acumulado = mayor;
  while (acumulado < total * 0.7 && (bajo > 0 || altoZona < filas - 1)) {
    const abajo = bajo > 0 ? volumen(bajo - 1) : -1;
    const arriba = altoZona < filas - 1 ? volumen(altoZona + 1) : -1;
    if (arriba >= abajo) {
      altoZona += 1;
      acumulado += arriba;
    } else {
      bajo -= 1;
      acumulado += abajo;
    }
  }
  return { minimo, alto, filas, sube, baja, poc, mayor, zonaValor: { desde: bajo, hasta: altoZona } };
}

export interface OpcionesPerfil {
  filas: number;
  colorSube: string;
  colorBaja: string;
  colorPoc: string;
  /** Grosor de la línea del POC; 0 la oculta. */
  grosorPoc: number;
  verSube: boolean;
  verBaja: boolean;
}

/**
 * Perfil de volumen de la zona visible (como el «VPVR» de TradingView): barras
 * horizontales pegadas a la derecha con el volumen negociado en cada franja de
 * precio, separando comprador (vela alcista) y vendedor, y la línea del POC.
 * Se recalcula al desplazarse o hacer zoom.
 */
export class PerfilVolumen implements ISeriesPrimitive<Time> {
  private grafico: IChartApiBase<Time> | null = null;
  private serie: ISeriesApi<SeriesType, Time> | null = null;
  private readonly vistas: readonly IPrimitivePaneView[];

  constructor(
    private velas: readonly Vela[],
    private opciones: OpcionesPerfil,
  ) {
    const renderizador: IPrimitivePaneRenderer = {
      draw: (target: CanvasRenderingTarget2D) => {
        target.useMediaCoordinateSpace(({ context, mediaSize }) => this.pintar(context, mediaSize.width));
      },
    };
    this.vistas = [{ zOrder: () => "bottom", renderer: () => renderizador }];
  }

  attached(param: SeriesAttachedParameter<Time>): void {
    this.grafico = param.chart;
    this.serie = param.series;
  }

  detached(): void {
    this.grafico = null;
    this.serie = null;
  }

  paneViews(): readonly IPrimitivePaneView[] {
    return this.vistas;
  }

  actualizar(velas: readonly Vela[]): void {
    this.velas = velas;
  }

  private pintar(ctx: CanvasRenderingContext2D, ancho: number): void {
    const grafico = this.grafico;
    const serie = this.serie;
    if (!grafico || !serie || this.velas.length === 0) return;
    const rango = grafico.timeScale().getVisibleLogicalRange();
    if (!rango) return;
    const desde = Math.max(0, Math.floor(rango.from));
    const hasta = Math.min(this.velas.length - 1, Math.ceil(rango.to));
    if (hasta <= desde) return;

    const perfil = calcularPerfil(this.velas, desde, hasta, this.opciones.filas);
    if (!perfil) return;
    const { minimo, alto, sube, baja, poc, mayor, filas } = perfil;
    const anchoMax = ancho * 0.28;
    ctx.save();
    for (let f = 0; f < filas; f += 1) {
      const y1 = serie.priceToCoordinate(minimo + alto * (f + 1));
      const y0 = serie.priceToCoordinate(minimo + alto * f);
      if (y1 === null || y0 === null) continue;
      const top = Math.min(Number(y0), Number(y1)) + 1;
      const h = Math.max(1, Math.abs(Number(y0) - Number(y1)) - 2);
      const anchoSube = this.opciones.verSube ? ((sube[f] ?? 0) / mayor) * anchoMax : 0;
      const anchoBaja = this.opciones.verBaja ? ((baja[f] ?? 0) / mayor) * anchoMax : 0;
      ctx.globalAlpha = f === poc ? 0.55 : 0.32;
      ctx.fillStyle = this.opciones.colorSube;
      ctx.fillRect(ancho - anchoSube - anchoBaja, top, anchoSube, h);
      ctx.fillStyle = this.opciones.colorBaja;
      ctx.fillRect(ancho - anchoBaja, top, anchoBaja, h);
    }
    if (this.opciones.grosorPoc > 0) {
      const y = serie.priceToCoordinate(minimo + alto * (poc + 0.5));
      if (y !== null) {
        ctx.globalAlpha = 0.9;
        ctx.strokeStyle = this.opciones.colorPoc;
        ctx.lineWidth = this.opciones.grosorPoc;
        ctx.beginPath();
        ctx.moveTo(0, Number(y));
        ctx.lineTo(ancho, Number(y));
        ctx.stroke();
      }
    }
    ctx.restore();
  }
}
