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
import type { IndicadorActivo } from "@/types/chart";
import type { Vela } from "@/types/market";

const COLOR: Record<string, string> = {
  sma: "#2962ff",
  ema: "#f2a900",
  vwap: "#ab47bc",
  vwma: "#42a5f5",
  bb: "#7e57c2",
  rsi: "#7e57c2",
  macd: "#2962ff",
  stoch: "#2962ff",
  cci: "#f2a900",
  obv: "#26a69a",
  atr: "#f23645",
  supertrend: "#089981",
  ichimoku: "#2962ff",
};

export function colorIndicador(tipo: string): string {
  return COLOR[tipo] ?? "#2962ff";
}

export function montarIndicadores(
  grafico: IChartApi,
  velas: Vela[],
  lista: readonly IndicadorActivo[],
): ISeriesApi<SeriesType>[] {
  const series: ISeriesApi<SeriesType>[] = [];
  const cierres = velas.map((vela) => vela.close);
  let panel = 2;
  for (const indicador of lista) {
    if (indicador.tipo === "volume") continue;
    const oscilador = esOscilador(indicador.tipo);
    const pane = oscilador ? panel++ : 0;
    series.push(...seriesDe(grafico, velas, cierres, indicador, pane));
  }
  return series;
}

function esOscilador(tipo: string): boolean {
  return tipo === "rsi" || tipo === "macd" || tipo === "stoch" || tipo === "cci" || tipo === "obv" || tipo === "atr";
}

function linea(
  grafico: IChartApi,
  velas: Vela[],
  valores: readonly (number | null)[],
  color: string,
  pane: number,
  estilo: "solid" | "dashed" = "solid",
): ISeriesApi<SeriesType> | null {
  const datos = aPuntos(velas, valores);
  if (datos.length === 0) return null;
  const serie = grafico.addSeries(
    LineSeries,
    {
      color,
      lineWidth: 2,
      lineStyle: estilo === "dashed" ? LineStyle.Dashed : LineStyle.Solid,
      priceLineVisible: false,
      lastValueVisible: pane === 0,
      crosshairMarkerVisible: false,
    },
    pane,
  );
  serie.setData(datos);
  return serie;
}

function seriesDe(
  grafico: IChartApi,
  velas: Vela[],
  cierres: number[],
  indicador: IndicadorActivo,
  pane: number,
): ISeriesApi<SeriesType>[] {
  const periodo = Math.max(2, indicador.periodo);
  const color = colorIndicador(indicador.tipo);
  const creadas: ISeriesApi<SeriesType>[] = [];
  const anadir = (serie: ISeriesApi<SeriesType> | null) => {
    if (serie) creadas.push(serie);
  };

  if (indicador.tipo === "sma") anadir(linea(grafico, velas, sma(cierres, periodo), color, pane));
  if (indicador.tipo === "ema") anadir(linea(grafico, velas, ema(cierres, periodo), color, pane));
  if (indicador.tipo === "vwap") anadir(linea(grafico, velas, vwap(velas), color, pane));
  if (indicador.tipo === "vwma") anadir(linea(grafico, velas, vwma(velas, periodo), color, pane));
  if (indicador.tipo === "bb") {
    const bandas = bandasBollinger(cierres, periodo);
    anadir(linea(grafico, velas, bandas.superior, color, pane, "dashed"));
    anadir(linea(grafico, velas, bandas.media, color, pane));
    anadir(linea(grafico, velas, bandas.inferior, color, pane, "dashed"));
  }
  if (indicador.tipo === "supertrend") {
    const tendencia = supertrend(velas, periodo, 3);
    anadir(linea(grafico, velas, tendencia.map((punto) => (punto.alcista ? punto.valor : null)), "#089981", pane));
    anadir(linea(grafico, velas, tendencia.map((punto) => (punto.alcista ? null : punto.valor)), "#f23645", pane));
  }
  if (indicador.tipo === "ichimoku") {
    const nube = ichimoku(velas);
    anadir(linea(grafico, velas, nube.tenkan, "#2962ff", pane));
    anadir(linea(grafico, velas, nube.kijun, "#b71c1c", pane));
    anadir(linea(grafico, velas, nube.spanA, "#089981", pane));
    anadir(linea(grafico, velas, nube.spanB, "#f23645", pane));
    anadir(linea(grafico, velas, nube.chikou, "#ab47bc", pane));
  }
  if (indicador.tipo === "rsi") {
    const serie = linea(grafico, velas, rsi(cierres, periodo), color, pane);
    if (serie) {
      serie.applyOptions({
        autoscaleInfoProvider: () => ({ priceRange: { minValue: 0, maxValue: 100 } }),
      });
      serie.createPriceLine({ price: 70, color: "#787b86", lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: false });
      serie.createPriceLine({ price: 30, color: "#787b86", lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: false });
      creadas.push(serie);
    }
  }
  if (indicador.tipo === "macd") {
    const estudio = macd(cierres);
    const histograma = aPuntos(velas, estudio.histograma).map((punto) => ({
      ...punto,
      color: punto.value >= 0 ? "rgba(8, 153, 129, 0.7)" : "rgba(242, 54, 69, 0.7)",
    }));
    if (histograma.length > 0) {
      const barras = grafico.addSeries(HistogramSeries, { priceLineVisible: false, lastValueVisible: false }, pane);
      barras.setData(histograma);
      creadas.push(barras);
    }
    anadir(linea(grafico, velas, estudio.linea, "#2962ff", pane));
    anadir(linea(grafico, velas, estudio.senal, "#f2a900", pane));
  }
  if (indicador.tipo === "stoch") {
    const estudio = estocastico(velas, periodo, 3);
    anadir(linea(grafico, velas, estudio.k, "#2962ff", pane));
    anadir(linea(grafico, velas, estudio.d, "#f2a900", pane));
  }
  if (indicador.tipo === "cci") anadir(linea(grafico, velas, cci(velas, periodo), color, pane));
  if (indicador.tipo === "obv") anadir(linea(grafico, velas, obv(velas), color, pane));
  if (indicador.tipo === "atr") anadir(linea(grafico, velas, atr(velas, periodo), color, pane));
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
