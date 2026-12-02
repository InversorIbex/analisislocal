import {
  HistogramSeries,
  LineSeries,
  LineStyle,
  type IChartApi,
  type ISeriesApi,
  type SeriesType,
} from "lightweight-charts";
import {
  aPuntos,
  atr,
  bandasBollinger,
  cci,
  ema,
  estocastico,
  ichimoku,
  macd,
  obv,
  rsi,
  sma,
  supertrend,
  vwap,
  vwma,
} from "@/lib/chart/calcular";
import { estiloLinea, valorParametro } from "@/data/indicators";
import type { EstiloLineaIndicador, FuentePrecio, IndicadorActivo, TrazoLinea } from "@/types/chart";
import type { Vela } from "@/types/market";

export { colorIndicador } from "@/data/indicators";

/**
 * Modo «reciclar»: en vez de crear series nuevas se reutilizan las que ya están
 * en el gráfico, en el mismo orden, y solo se les cambian los datos. Así una
 * actualización de precios no borra paneles ni cambia su altura.
 */
let reciclaje: { series: readonly ISeriesApi<SeriesType>[]; indice: number } | null = null;

class Desajuste extends Error {}

function reciclar(datos: Parameters<ISeriesApi<SeriesType>["setData"]>[0]): ISeriesApi<SeriesType> | null {
  if (!reciclaje) return null;
  const serie = reciclaje.series[reciclaje.indice];
  if (!serie) throw new Desajuste();
  reciclaje.indice += 1;
  serie.setData(datos);
  return serie;
}

/**
 * Actualiza los datos de los indicadores ya pintados. Devuelve false si las
 * series no encajan (p. ej. ahora hay datos donde antes no) y hay que repintarlos.
 */
export function actualizarIndicadores(
  grafico: IChartApi,
  velas: Vela[],
  lista: readonly IndicadorActivo[],
  previas: readonly ISeriesApi<SeriesType>[],
): boolean {
  reciclaje = { series: previas, indice: 0 };
  try {
    montarIndicadores(grafico, velas, lista);
    return reciclaje.indice === previas.length;
  } catch (error) {
    if (error instanceof Desajuste) return false;
    throw error;
  } finally {
    reciclaje = null;
  }
}

/** Qué indicador y qué línea pinta cada serie (para el menú del botón derecho). */
const META = new WeakMap<ISeriesApi<SeriesType>, { uid: string; linea: string }>();

export function metaSerie(serie: ISeriesApi<SeriesType>): { uid: string; linea: string } | undefined {
  return META.get(serie);
}

export function montarIndicadores(
  grafico: IChartApi,
  velas: Vela[],
  lista: readonly IndicadorActivo[],
): ISeriesApi<SeriesType>[] {
  const series: ISeriesApi<SeriesType>[] = [];
  let panel = 2;
  for (const indicador of lista) {
    if (indicador.tipo === "volume" || indicador.oculto) continue;
    const oscilador = esOscilador(indicador.tipo);
    const pane = oscilador ? panel++ : 0;
    series.push(...seriesDe(grafico, velas, indicador, pane));
  }
  return series;
}

export function esOscilador(tipo: string): boolean {
  return tipo === "rsi" || tipo === "macd" || tipo === "stoch" || tipo === "cci" || tipo === "obv" || tipo === "atr";
}

function precios(velas: Vela[], fuente: FuentePrecio | undefined): number[] {
  switch (fuente) {
    case "open":
      return velas.map((vela) => vela.open);
    case "high":
      return velas.map((vela) => vela.high);
    case "low":
      return velas.map((vela) => vela.low);
    case "hl2":
      return velas.map((vela) => (vela.high + vela.low) / 2);
    case "hlc3":
      return velas.map((vela) => (vela.high + vela.low + vela.close) / 3);
    case "ohlc4":
      return velas.map((vela) => (vela.open + vela.high + vela.low + vela.close) / 4);
    default:
      return velas.map((vela) => vela.close);
  }
}

const ESTILO_LW: Record<TrazoLinea, LineStyle> = {
  solid: LineStyle.Solid,
  dashed: LineStyle.Dashed,
  dotted: LineStyle.Dotted,
};

function ancho(grosor: number): 1 | 2 | 3 | 4 {
  return Math.min(4, Math.max(1, Math.round(grosor))) as 1 | 2 | 3 | 4;
}

function linea(
  grafico: IChartApi,
  velas: Vela[],
  valores: readonly (number | null)[],
  estilo: EstiloLineaIndicador,
  pane: number,
): ISeriesApi<SeriesType> | null {
  if (!estilo.visible) return null;
  const datos = aPuntos(velas, valores);
  if (datos.length === 0) return null;
  if (reciclaje) return reciclar(datos);
  const serie = grafico.addSeries(
    LineSeries,
    {
      color: estilo.color,
      lineWidth: ancho(estilo.grosor),
      lineStyle: ESTILO_LW[estilo.trazo] ?? LineStyle.Solid,
      priceLineVisible: false,
      lastValueVisible: pane === 0,
      crosshairMarkerVisible: false,
    },
    pane,
  );
  serie.setData(datos);
  return serie;
}

function niveles(serie: ISeriesApi<SeriesType>, precios: number[], estilo: EstiloLineaIndicador) {
  // Al reciclar, la serie ya tiene sus líneas de nivel.
  if (!estilo.visible || reciclaje) return;
  for (const precio of precios) {
    serie.createPriceLine({
      price: precio,
      color: estilo.color,
      lineWidth: ancho(estilo.grosor),
      lineStyle: ESTILO_LW[estilo.trazo] ?? LineStyle.Dashed,
      axisLabelVisible: false,
    });
  }
}

/** Convierte "#rrggbb" en rgba con la opacidad dada (para las barras del histograma). */
function translucido(color: string, alfa: number): string {
  const hex = /^#([0-9a-f]{6})$/i.exec(color)?.[1];
  if (!hex) return color;
  const n = Number.parseInt(hex, 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alfa})`;
}

function seriesDe(
  grafico: IChartApi,
  velas: Vela[],
  indicador: IndicadorActivo,
  pane: number,
): ISeriesApi<SeriesType>[] {
  const p = (id: string) => valorParametro(indicador, id);
  const entero = (id: string) => Math.max(1, Math.round(p(id)));
  const e = (id: string) => estiloLinea(indicador, id);
  const origen = precios(velas, indicador.fuente);
  const creadas: ISeriesApi<SeriesType>[] = [];
  const anadir = (serie: ISeriesApi<SeriesType> | null) => {
    if (serie) creadas.push(serie);
  };
  const trazar = (valores: readonly (number | null)[], id: string) => {
    const serie = linea(grafico, velas, valores, e(id), pane);
    if (serie) META.set(serie, { uid: indicador.uid, linea: id });
    return serie;
  };
  /** Oscilador con escala fija y líneas de nivel (RSI, estocástico, CCI). */
  const conNiveles = (serie: ISeriesApi<SeriesType> | null, valores: number[], rango?: [number, number]) => {
    if (!serie) return;
    if (rango) {
      serie.applyOptions({ autoscaleInfoProvider: () => ({ priceRange: { minValue: rango[0], maxValue: rango[1] } }) });
    }
    niveles(serie, valores, e("niveles"));
    creadas.push(serie);
  };

  if (indicador.tipo === "sma") anadir(trazar(sma(origen, entero("periodo")), "linea"));
  if (indicador.tipo === "ema") anadir(trazar(ema(origen, entero("periodo")), "linea"));
  if (indicador.tipo === "vwap") anadir(trazar(vwap(velas), "linea"));
  if (indicador.tipo === "vwma") anadir(trazar(vwma(velas, entero("periodo")), "linea"));
  if (indicador.tipo === "bb") {
    const bandas = bandasBollinger(origen, entero("periodo"), p("desviaciones"));
    anadir(trazar(bandas.superior, "superior"));
    anadir(trazar(bandas.media, "base"));
    anadir(trazar(bandas.inferior, "inferior"));
  }
  if (indicador.tipo === "supertrend") {
    const tendencia = supertrend(velas, entero("periodo"), p("multiplicador"));
    anadir(trazar(tendencia.map((punto) => (punto.alcista ? punto.valor : null)), "alcista"));
    anadir(trazar(tendencia.map((punto) => (punto.alcista ? null : punto.valor)), "bajista"));
  }
  if (indicador.tipo === "ichimoku") {
    const nube = ichimoku(velas, entero("tenkan"), entero("kijun"), entero("senkou"), Math.round(p("desplazamiento")));
    anadir(trazar(nube.tenkan, "tenkan"));
    anadir(trazar(nube.kijun, "kijun"));
    anadir(trazar(nube.spanA, "spanA"));
    anadir(trazar(nube.spanB, "spanB"));
    anadir(trazar(nube.chikou, "chikou"));
  }
  if (indicador.tipo === "rsi") {
    conNiveles(trazar(rsi(origen, entero("periodo")), "linea"), [p("sobrecompra"), p("sobreventa")], [0, 100]);
  }
  if (indicador.tipo === "macd") {
    const estudio = macd(origen, entero("rapida"), entero("lenta"), entero("senal"));
    const sube = e("histSube");
    const baja = e("histBaja");
    const histograma = aPuntos(velas, estudio.histograma)
      .filter((punto) => (punto.value >= 0 ? sube.visible : baja.visible))
      .map((punto) => ({
        ...punto,
        color: translucido(punto.value >= 0 ? sube.color : baja.color, 0.7),
      }));
    if (histograma.length > 0 && reciclaje) {
      const barras = reciclar(histograma);
      if (barras) creadas.push(barras);
    } else if (histograma.length > 0) {
      const barras = grafico.addSeries(HistogramSeries, { priceLineVisible: false, lastValueVisible: false }, pane);
      barras.setData(histograma);
      creadas.push(barras);
    }
    anadir(trazar(estudio.linea, "macd"));
    anadir(trazar(estudio.senal, "senal"));
  }
  if (indicador.tipo === "stoch") {
    const estudio = estocastico(velas, entero("periodo"), entero("suavizado"));
    conNiveles(trazar(estudio.k, "k"), [p("sobrecompra"), p("sobreventa")], [0, 100]);
    anadir(trazar(estudio.d, "d"));
  }
  if (indicador.tipo === "cci") conNiveles(trazar(cci(velas, entero("periodo")), "linea"), [100, -100]);
  if (indicador.tipo === "obv") anadir(trazar(obv(velas), "linea"));
  if (indicador.tipo === "atr") anadir(trazar(atr(velas, entero("periodo")), "linea"));
  return creadas;
}

export function estirarPaneles(grafico: IChartApi) {
  const paneles = grafico.panes();
  if (paneles.length <= 1) {
    paneles[0]?.setStretchFactor(1);
    return;
  }
  if (paneles.length === 2) {
    paneles[0]?.setStretchFactor(0.78);
    paneles[1]?.setStretchFactor(0.22);
    return;
  }
  paneles[0]?.setStretchFactor(0.58);
  paneles[1]?.setStretchFactor(0.14);
  const resto = 0.28 / (paneles.length - 2);
  for (let indice = 2; indice < paneles.length; indice += 1) paneles[indice]?.setStretchFactor(resto);
}
