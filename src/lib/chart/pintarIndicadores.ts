import {
  HistogramSeries,
  LineSeries,
  LineStyle,
  LineType,
  type AutoscaleInfo,
  type IChartApi,
  type ISeriesApi,
  type SeriesType,
} from "lightweight-charts";
import { PerfilVolumen } from "@/lib/chart/perfilVolumen";
import {
  adx,
  aPuntos,
  atr,
  donchian,
  keltner,
  mfi,
  momentum,
  pivotes,
  psar,
  roc,
  williamsR,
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

const OSCILADORES = new Set(["rsi", "macd", "stoch", "cci", "obv", "atr", "adx", "williams", "mfi", "momentum", "roc"]);

export function esOscilador(tipo: string): boolean {
  return OSCILADORES.has(tipo);
}

/** Perfil de volumen enganchado a cada serie auxiliar (para darle velas nuevas al refrescar). */
const PERFILES = new WeakMap<ISeriesApi<SeriesType>, PerfilVolumen>();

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
  /**
   * Oscilador con líneas de nivel (RSI, estocástico, CCI). La escala se ajusta a
   * los datos, pero siempre deja ver los niveles (p. ej. 70 y 30), como en TradingView.
   */
  const conNiveles = (serie: ISeriesApi<SeriesType> | null, valores: number[]) => {
    if (!serie) return;
    serie.applyOptions({
      autoscaleInfoProvider: (base: () => AutoscaleInfo | null) => {
        const info = base();
        if (!info?.priceRange) return info;
        return {
          ...info,
          priceRange: {
            minValue: Math.min(info.priceRange.minValue, ...valores),
            maxValue: Math.max(info.priceRange.maxValue, ...valores),
          },
        };
      },
    });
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
    conNiveles(trazar(rsi(origen, entero("periodo")), "linea"), [p("sobrecompra"), p("sobreventa")]);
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
    conNiveles(trazar(estudio.k, "k"), [p("sobrecompra"), p("sobreventa")]);
    anadir(trazar(estudio.d, "d"));
  }
  if (indicador.tipo === "cci") conNiveles(trazar(cci(velas, entero("periodo")), "linea"), [100, -100]);
  if (indicador.tipo === "obv") anadir(trazar(obv(velas), "linea"));
  if (indicador.tipo === "atr") anadir(trazar(atr(velas, entero("periodo")), "linea"));
  if (indicador.tipo === "adx") {
    const estudio = adx(velas, entero("periodo"));
    anadir(trazar(estudio.adx, "adx"));
    anadir(trazar(estudio.pdi, "pdi"));
    anadir(trazar(estudio.mdi, "mdi"));
  }
  if (indicador.tipo === "psar") {
    const puntos = psar(velas, p("inicio"), p("incremento"), p("maximo"));
    for (const [id, alcista] of [["alcista", true], ["bajista", false]] as const) {
      const serie = trazar(puntos.map((punto) => (punto.alcista === alcista ? punto.valor : null)), id);
      if (serie && !reciclaje) {
        serie.applyOptions({ lineVisible: false, pointMarkersVisible: true, pointMarkersRadius: Math.max(1.5, e(id).grosor) });
      }
      anadir(serie);
    }
  }
  if (indicador.tipo === "pivotes") {
    const niveles = pivotes(velas);
    for (const id of ["p", "r1", "r2", "r3", "s1", "s2", "s3"] as const) {
      const serie = trazar(niveles[id], id);
      if (serie && !reciclaje) serie.applyOptions({ lineType: LineType.WithSteps });
      anadir(serie);
    }
  }
  if (indicador.tipo === "williams") {
    conNiveles(trazar(williamsR(velas, entero("periodo")), "linea"), [p("sobrecompra"), p("sobreventa")]);
  }
  if (indicador.tipo === "mfi") {
    conNiveles(trazar(mfi(velas, entero("periodo")), "linea"), [p("sobrecompra"), p("sobreventa")]);
  }
  if (indicador.tipo === "momentum") conNiveles(trazar(momentum(origen, entero("periodo")), "linea"), [0]);
  if (indicador.tipo === "roc") conNiveles(trazar(roc(origen, entero("periodo")), "linea"), [0]);
  if (indicador.tipo === "keltner") {
    const canal = keltner(velas, entero("periodo"), p("multiplicador"), entero("periodoAtr"));
    anadir(trazar(canal.superior, "superior"));
    anadir(trazar(canal.media, "base"));
    anadir(trazar(canal.inferior, "inferior"));
  }
  if (indicador.tipo === "donchian") {
    const canal = donchian(velas, entero("periodo"));
    anadir(trazar(canal.superior, "superior"));
    anadir(trazar(canal.media, "base"));
    anadir(trazar(canal.inferior, "inferior"));
  }
  if (indicador.tipo === "vprofile") {
    // Serie invisible que solo sirve para enganchar el dibujo del perfil al panel de precios.
    const datos = velas.map((vela) => ({ time: vela.time, value: vela.close }));
    const opciones = {
      filas: entero("filas"),
      colorSube: e("sube").color,
      colorBaja: e("baja").color,
      colorPoc: e("poc").color,
      grosorPoc: e("poc").visible ? e("poc").grosor : 0,
      verSube: e("sube").visible,
      verBaja: e("baja").visible,
    };
    if (reciclaje) {
      const serie = reciclar(datos);
      if (serie) {
        PERFILES.get(serie)?.actualizar(velas);
        creadas.push(serie);
      }
    } else if (datos.length > 0) {
      const serie = grafico.addSeries(
        LineSeries,
        {
          color: "rgba(0,0,0,0)",
          lineVisible: false,
          priceLineVisible: false,
          lastValueVisible: false,
          crosshairMarkerVisible: false,
          autoscaleInfoProvider: () => null,
        },
        pane,
      );
      serie.setData(datos);
      const perfil = new PerfilVolumen(velas, opciones);
      serie.attachPrimitive(perfil);
      PERFILES.set(serie, perfil);
      creadas.push(serie);
    }
  }
  // Eje vertical fijo elegido por el usuario: todas las series del panel comparten ese rango.
  const eje = indicador.eje;
  if (eje && pane > 0) {
    for (const serie of creadas) {
      serie.applyOptions({ autoscaleInfoProvider: () => ({ priceRange: { minValue: eje.min, maxValue: eje.max } }) });
    }
  }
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
  // Los osciladores se reparten más altura cuantos más haya (hasta un 45 %).
  const osciladores = paneles.length - 2;
  const total = Math.min(0.45, 0.24 + 0.07 * (osciladores - 1));
  paneles[0]?.setStretchFactor(1 - total - 0.12);
  paneles[1]?.setStretchFactor(0.12);
  const resto = total / osciladores;
  for (let indice = 2; indice < paneles.length; indice += 1) paneles[indice]?.setStretchFactor(resto);
}
