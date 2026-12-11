import {
  CandlestickSeries,
  HistogramSeries,
  LineSeries,
  LineStyle,
  LineType,
  type AutoscaleInfo,
  type IChartApi,
  type ISeriesApi,
  type ISeriesMarkersPluginApi,
  type SeriesMarker,
  type SeriesType,
  type Time,
  createSeriesMarkers,
} from "lightweight-charts";
import { PerfilVolumen } from "@/lib/chart/perfilVolumen";
import {
  adx,
  aPuntos,
  atr,
  chandelier,
  regresionLineal,
  volumenRelativo,
  zigzag,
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
  alinearTiempos,
  aroon,
  cmf,
  dema,
  divergencias,
  fuerzaRelativa,
  hma,
  mansfield,
  smaSerie,
  squeeze,
  stochRsi,
  tema,
  type Divergencia,
} from "@/lib/chart/calcular";
import { ADMITE_MEDIA, ADMITE_TEMPORALIDAD, estiloLinea, valorParametro } from "@/data/indicators";
import { esPatron, PATRONES_VELA, type PatronVela } from "@/lib/condiciones";
import { esMayor, indiceDeReferencia, velasExternas } from "@/lib/chart/velasExternas";
import type { EstiloLineaIndicador, FuentePrecio, IndicadorActivo, TemporalidadId, TrazoLinea } from "@/types/chart";
import type { Vela } from "@/types/market";

import { tr } from "@/i18n";

export { colorIndicador } from "@/data/indicators";

/** Símbolo y temporalidad del gráfico: hacen falta para pedir velas de otra temporalidad o del índice. */
export interface ContextoIndicadores {
  ticker: string;
  temporalidad: TemporalidadId;
}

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
  contexto?: ContextoIndicadores,
): boolean {
  reciclaje = { series: previas, indice: 0 };
  try {
    montarIndicadores(grafico, velas, lista, contexto);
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
  contexto?: ContextoIndicadores,
): ISeriesApi<SeriesType>[] {
  const series: ISeriesApi<SeriesType>[] = [];
  let panel = 2;
  for (const indicador of lista) {
    if (indicador.tipo === "volume" || indicador.oculto) continue;
    const oscilador = esOscilador(indicador.tipo);
    const pane = oscilador ? panel++ : 0;
    series.push(...seriesDe(grafico, velas, indicador, pane, contexto));
  }
  return series;
}

const OSCILADORES = new Set([
  "rsi", "macd", "stoch", "cci", "obv", "atr", "adx", "williams", "mfi", "momentum", "roc",
  "stochrsi", "aroon", "cmf", "squeeze", "rs", "mansfield", "divergencias", "rvol",
]);

export function esOscilador(tipo: string): boolean {
  return OSCILADORES.has(tipo);
}

/** Marcadores (patrones de velas) enganchados a cada serie auxiliar, para cambiarlos al refrescar. */
const MARCADORES = new WeakMap<ISeriesApi<SeriesType>, ISeriesMarkersPluginApi<Time>>();

/** Etiqueta corta y lado de cada patrón de velas. */
const PATRON_INFO: Record<PatronVela, { texto: string; lado: "alcista" | "bajista" | "neutral" }> = {
  envolventeAlcista: { texto: tr("Env"), lado: "alcista" },
  martillo: { texto: tr("Mart"), lado: "alcista" },
  estrellaManana: { texto: tr("E.mañ"), lado: "alcista" },
  envolventeBajista: { texto: tr("Env"), lado: "bajista" },
  estrellaFugaz: { texto: "E.fug", lado: "bajista" },
  estrellaTarde: { texto: "E.tar", lado: "bajista" },
  doji: { texto: tr("Doji"), lado: "neutral" },
};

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
  contexto?: ContextoIndicadores,
): ISeriesApi<SeriesType>[] {
  const p = (id: string) => valorParametro(indicador, id);
  const entero = (id: string) => Math.max(1, Math.round(p(id)));
  const e = (id: string) => estiloLinea(indicador, id);
  // Multi-temporalidad: se calcula con las velas de la temporalidad mayor y cada
  // vela del gráfico toma el valor de la vela mayor que la contiene (en escalones).
  let base: Vela[] = velas;
  let alinear = (valores: readonly (number | null)[]): readonly (number | null)[] => valores;
  const otraTemporalidad =
    contexto && indicador.temporalidad && ADMITE_TEMPORALIDAD.has(indicador.tipo) && esMayor(indicador.temporalidad, contexto.temporalidad)
      ? indicador.temporalidad
      : null;
  if (contexto && otraTemporalidad) {
    const otras = velasExternas(contexto.ticker, otraTemporalidad);
    if (!otras || otras.length === 0) return [];
    const indices = alinearTiempos(velas, otras);
    base = otras;
    alinear = (valores) => indices.map((i) => (i < 0 ? null : (valores[i] ?? null)));
  }
  const origen = precios(base, indicador.fuente);
  const creadas: ISeriesApi<SeriesType>[] = [];
  const anadir = (serie: ISeriesApi<SeriesType> | null) => {
    if (serie) creadas.push(serie);
  };
  const trazar = (valores: readonly (number | null)[], id: string) => {
    const serie = linea(grafico, velas, alinear(valores), e(id), pane);
    if (serie) META.set(serie, { uid: indicador.uid, linea: id });
    if (serie && otraTemporalidad && !reciclaje) serie.applyOptions({ lineType: LineType.WithSteps });
    return serie;
  };
  /** Media opcional de la línea principal («indicador sobre indicador»). */
  const conMedia = (valores: readonly (number | null)[]) => {
    if (ADMITE_MEDIA.has(indicador.tipo) && p("media") >= 1) anadir(trazar(smaSerie(valores, entero("media")), "media"));
    return valores;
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
  if (indicador.tipo === "vwap") anadir(trazar(vwap(base), "linea"));
  if (indicador.tipo === "vwma") anadir(trazar(vwma(base, entero("periodo")), "linea"));
  if (indicador.tipo === "bb") {
    const bandas = bandasBollinger(origen, entero("periodo"), p("desviaciones"));
    anadir(trazar(bandas.superior, "superior"));
    anadir(trazar(bandas.media, "base"));
    anadir(trazar(bandas.inferior, "inferior"));
  }
  if (indicador.tipo === "supertrend") {
    const tendencia = supertrend(base, entero("periodo"), p("multiplicador"));
    anadir(trazar(tendencia.map((punto) => (punto.alcista ? punto.valor : null)), "alcista"));
    anadir(trazar(tendencia.map((punto) => (punto.alcista ? null : punto.valor)), "bajista"));
  }
  if (indicador.tipo === "ichimoku") {
    const nube = ichimoku(base, entero("tenkan"), entero("kijun"), entero("senkou"), Math.round(p("desplazamiento")));
    anadir(trazar(nube.tenkan, "tenkan"));
    anadir(trazar(nube.kijun, "kijun"));
    anadir(trazar(nube.spanA, "spanA"));
    anadir(trazar(nube.spanB, "spanB"));
    anadir(trazar(nube.chikou, "chikou"));
  }
  if (indicador.tipo === "rsi") {
    conNiveles(trazar(conMedia(rsi(origen, entero("periodo"))), "linea"), [p("sobrecompra"), p("sobreventa")]);
  }
  if (indicador.tipo === "macd") {
    const estudio = macd(origen, entero("rapida"), entero("lenta"), entero("senal"));
    const sube = e("histSube");
    const baja = e("histBaja");
    const histograma = aPuntos(velas, alinear(estudio.histograma))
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
    const estudio = estocastico(base, entero("periodo"), entero("suavizado"));
    conNiveles(trazar(estudio.k, "k"), [p("sobrecompra"), p("sobreventa")]);
    anadir(trazar(estudio.d, "d"));
  }
  if (indicador.tipo === "cci") conNiveles(trazar(conMedia(cci(base, entero("periodo"))), "linea"), [100, -100]);
  if (indicador.tipo === "obv") anadir(trazar(conMedia(obv(base)), "linea"));
  if (indicador.tipo === "atr") anadir(trazar(conMedia(atr(base, entero("periodo"))), "linea"));
  if (indicador.tipo === "adx") {
    const estudio = adx(base, entero("periodo"));
    anadir(trazar(estudio.adx, "adx"));
    anadir(trazar(estudio.pdi, "pdi"));
    anadir(trazar(estudio.mdi, "mdi"));
  }
  if (indicador.tipo === "psar") {
    const puntos = psar(base, p("inicio"), p("incremento"), p("maximo"));
    for (const [id, alcista] of [["alcista", true], ["bajista", false]] as const) {
      const serie = trazar(puntos.map((punto) => (punto.alcista === alcista ? punto.valor : null)), id);
      if (serie && !reciclaje) {
        serie.applyOptions({ lineVisible: false, pointMarkersVisible: true, pointMarkersRadius: Math.max(1.5, e(id).grosor) });
      }
      anadir(serie);
    }
  }
  if (indicador.tipo === "pivotes") {
    const niveles = pivotes(base);
    for (const id of ["p", "r1", "r2", "r3", "s1", "s2", "s3"] as const) {
      const serie = trazar(niveles[id], id);
      if (serie && !reciclaje) serie.applyOptions({ lineType: LineType.WithSteps });
      anadir(serie);
    }
  }
  if (indicador.tipo === "williams") {
    conNiveles(trazar(conMedia(williamsR(base, entero("periodo"))), "linea"), [p("sobrecompra"), p("sobreventa")]);
  }
  if (indicador.tipo === "mfi") {
    conNiveles(trazar(conMedia(mfi(base, entero("periodo"))), "linea"), [p("sobrecompra"), p("sobreventa")]);
  }
  if (indicador.tipo === "momentum") conNiveles(trazar(conMedia(momentum(origen, entero("periodo"))), "linea"), [0]);
  if (indicador.tipo === "roc") conNiveles(trazar(conMedia(roc(origen, entero("periodo"))), "linea"), [0]);
  if (indicador.tipo === "keltner") {
    const canal = keltner(base, entero("periodo"), p("multiplicador"), entero("periodoAtr"));
    anadir(trazar(canal.superior, "superior"));
    anadir(trazar(canal.media, "base"));
    anadir(trazar(canal.inferior, "inferior"));
  }
  if (indicador.tipo === "donchian") {
    const canal = donchian(base, entero("periodo"));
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
  // ── Indicadores avanzados ──────────────────────────────────────────────
  if (indicador.tipo === "hma") anadir(trazar(hma(origen, entero("periodo")), "linea"));
  if (indicador.tipo === "dema") anadir(trazar(dema(origen, entero("periodo")), "linea"));
  if (indicador.tipo === "tema") anadir(trazar(tema(origen, entero("periodo")), "linea"));
  if (indicador.tipo === "stochrsi") {
    const estudio = stochRsi(origen, entero("periodoRsi"), entero("periodo"), entero("k"), entero("d"));
    conNiveles(trazar(estudio.k, "k"), [p("sobrecompra"), p("sobreventa")]);
    anadir(trazar(estudio.d, "d"));
  }
  if (indicador.tipo === "aroon") {
    const estudio = aroon(base, entero("periodo"));
    anadir(trazar(estudio.arriba, "arriba"));
    anadir(trazar(estudio.abajo, "abajo"));
  }
  if (indicador.tipo === "cmf") conNiveles(trazar(conMedia(cmf(base, entero("periodo"))), "linea"), [0]);
  if (indicador.tipo === "squeeze") {
    const estudio = squeeze(base, entero("periodo"), p("multBb"), p("multKc"));
    const momento = alinear(estudio.momento);
    const comprimido = alinear(estudio.comprimido.map((valor) => (valor === null ? null : valor ? 1 : 0)));
    const histograma = aPuntos(velas, momento).map((punto, i, todos) => {
      const previo = todos[i - 1]?.value ?? punto.value;
      const id = punto.value >= 0 ? (punto.value >= previo ? "subeFuerte" : "subeDebil") : punto.value <= previo ? "bajaFuerte" : "bajaDebil";
      return { ...punto, color: e(id).color };
    });
    if (histograma.length > 0) {
      if (reciclaje) anadir(reciclar(histograma));
      else {
        const barras = grafico.addSeries(HistogramSeries, { priceLineVisible: false, lastValueVisible: false }, pane);
        barras.setData(histograma);
        creadas.push(barras);
      }
    }
    const puntos = velas.flatMap((vela, i) => {
      const valor = comprimido[i];
      return valor == null ? [] : [{ time: vela.time, value: 0, color: e(valor ? "comprimido" : "libre").color }];
    });
    if (puntos.length > 0) {
      if (reciclaje) anadir(reciclar(puntos));
      else {
        const serie = grafico.addSeries(
          LineSeries,
          {
            lineVisible: false,
            pointMarkersVisible: true,
            pointMarkersRadius: 2,
            priceLineVisible: false,
            lastValueVisible: false,
            crosshairMarkerVisible: false,
          },
          pane,
        );
        serie.setData(puntos);
        creadas.push(serie);
      }
    }
  }
  if (indicador.tipo === "zigzag") anadir(trazar(zigzag(base, p("desviacion")), "linea"));
  if (indicador.tipo === "linreg") {
    const canal = regresionLineal(base, entero("periodo"), p("desviaciones"));
    anadir(trazar(canal.superior, "superior"));
    anadir(trazar(canal.base, "base"));
    anadir(trazar(canal.inferior, "inferior"));
  }
  if (indicador.tipo === "chandelier") {
    const stops = chandelier(base, entero("periodo"), p("multiplicador"));
    anadir(trazar(stops.map((punto) => (punto?.alcista ? punto.valor : null)), "alcista"));
    anadir(trazar(stops.map((punto) => (punto && !punto.alcista ? punto.valor : null)), "bajista"));
  }
  if (indicador.tipo === "rvol") {
    const umbral = p("umbral");
    const valores = alinear(volumenRelativo(base, entero("periodo")));
    const barras = aPuntos(velas, valores).map((punto) => ({
      ...punto,
      color: e(punto.value >= umbral ? "alto" : "normal").color,
    }));
    if (barras.length > 0) {
      if (reciclaje) anadir(reciclar(barras));
      else {
        const serie = grafico.addSeries(HistogramSeries, { priceLineVisible: false, lastValueVisible: true }, pane);
        serie.setData(barras);
        META.set(serie, { uid: indicador.uid, linea: "normal" });
        niveles(serie, [1, umbral], e("niveles"));
        creadas.push(serie);
      }
    }
  }
  if ((indicador.tipo === "rs" || indicador.tipo === "mansfield") && contexto) {
    const referencia = indicador.simbolo?.trim() || indiceDeReferencia(contexto.ticker);
    const otras = referencia === contexto.ticker ? velas : velasExternas(referencia, contexto.temporalidad);
    if (otras && otras.length > 0) {
      if (indicador.tipo === "rs") anadir(trazar(conMedia(fuerzaRelativa(velas, otras)), "linea"));
      else conNiveles(trazar(conMedia(mansfield(velas, otras, entero("periodo"))), "linea"), [0]);
    }
  }
  /** Velas transparentes encima de las reales que solo llevan marcadores (así quedan sobre la mecha). */
  const conMarcadores = (marcadores: SeriesMarker<Time>[]) => {
    const datos = velas.map((vela) => ({ time: vela.time, open: vela.open, high: vela.high, low: vela.low, close: vela.close }));
    if (reciclaje) {
      const serie = reciclar(datos);
      if (serie) {
        MARCADORES.get(serie)?.setMarkers(marcadores);
        creadas.push(serie);
      }
    } else if (datos.length > 0) {
      const transparente = "rgba(0,0,0,0)";
      const serie = grafico.addSeries(
        CandlestickSeries,
        {
          upColor: transparente,
          downColor: transparente,
          borderVisible: false,
          wickVisible: false,
          priceLineVisible: false,
          lastValueVisible: false,
          autoscaleInfoProvider: () => null,
        },
        0,
      );
      serie.setData(datos);
      MARCADORES.set(serie, createSeriesMarkers(serie, marcadores));
      creadas.push(serie);
    }
  };
  if (indicador.tipo === "cruces") {
    const media = p("exponencial") >= 1 ? ema : sma;
    const rapida = media(origen, entero("rapida"));
    const lenta = media(origen, entero("lenta"));
    anadir(trazar(rapida, "rapida"));
    anadir(trazar(lenta, "lenta"));
    const marcadores: SeriesMarker<Time>[] = [];
    for (let i = 1; i < velas.length; i += 1) {
      const [a0, a1, b0, b1] = [rapida[i - 1], rapida[i], lenta[i - 1], lenta[i]];
      if (a0 == null || a1 == null || b0 == null || b1 == null) continue;
      const alza = a0 <= b0 && a1 > b1;
      const baja = a0 >= b0 && a1 < b1;
      const estilo = e(alza ? "dorado" : "muerte");
      if ((!alza && !baja) || !estilo.visible) continue;
      marcadores.push({
        time: velas[i]!.time,
        position: alza ? "belowBar" : "aboveBar",
        shape: alza ? "arrowUp" : "arrowDown",
        color: estilo.color,
        text: alza ? tr("Cruce dorado") : tr("Cruce muerte"),
      });
    }
    conMarcadores(marcadores);
  }
  if (indicador.tipo === "patrones") {
    const marcadores: SeriesMarker<Time>[] = [];
    const conDoji = p("doji") >= 1;
    const conTexto = p("texto") >= 1;
    for (let i = 2; i < velas.length; i += 1) {
      const vistos = new Set<string>();
      for (const { id } of PATRONES_VELA) {
        const info = PATRON_INFO[id];
        if ((id === "doji" && !conDoji) || vistos.has(info.lado) || !esPatron(velas, i, id)) continue;
        vistos.add(info.lado);
        const estilo = e(info.lado);
        if (!estilo.visible) continue;
        marcadores.push({
          time: velas[i]!.time,
          position: info.lado === "bajista" ? "aboveBar" : "belowBar",
          shape: info.lado === "alcista" ? "arrowUp" : info.lado === "bajista" ? "arrowDown" : "circle",
          color: estilo.color,
          text: conTexto ? info.texto : undefined,
          size: info.lado === "neutral" ? 0.5 : 0.8,
        });
      }
    }
    conMarcadores(marcadores);
  }
  if (indicador.tipo === "divergencias") {
    const valores = rsi(velas.map((vela) => vela.close), entero("periodo"));
    conNiveles(trazar(valores, "linea"), [p("sobrecompra"), p("sobreventa")]);
    const lista = divergencias(velas, valores, entero("lado"), entero("distancia"));
    for (const alcista of [true, false]) {
      const estilo = e(alcista ? "alcista" : "bajista");
      const propias = lista.filter((item) => item.alcista === alcista);
      // La misma divergencia, en el panel del RSI y sobre el precio.
      for (const [panelSerie, valor] of [
        [pane, (i: number) => valores[i] ?? null],
        [0, (i: number) => (alcista ? velas[i]!.low : velas[i]!.high)],
      ] as const) {
        const datos = tramosDivergencia(velas, propias, valor);
        if (!estilo.visible || datos.length === 0) continue;
        if (reciclaje) anadir(reciclar(datos));
        else {
          const serie = grafico.addSeries(
            LineSeries,
            {
              color: estilo.color,
              lineWidth: ancho(estilo.grosor),
              lineStyle: ESTILO_LW[estilo.trazo] ?? LineStyle.Solid,
              priceLineVisible: false,
              lastValueVisible: false,
              crosshairMarkerVisible: false,
              pointMarkersVisible: true,
              pointMarkersRadius: 2.5,
              autoscaleInfoProvider: panelSerie === 0 ? () => null : undefined,
            },
            panelSerie,
          );
          serie.setData(datos);
          creadas.push(serie);
        }
      }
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

/**
 * Puntos de una serie de líneas sueltas (una por divergencia): entre una y la
 * siguiente se mete una vela «en blanco» para que la línea se corte.
 */
function tramosDivergencia(
  velas: readonly Vela[],
  lista: readonly Divergencia[],
  valor: (indice: number) => number | null,
): ({ time: Time; value: number } | { time: Time })[] {
  const datos: ({ time: Time; value: number } | { time: Time })[] = [];
  let ultimo = -1;
  for (const divergencia of lista) {
    if (divergencia.desde < ultimo) continue;
    const a = valor(divergencia.desde);
    const b = valor(divergencia.hasta);
    if (a === null || b === null) continue;
    if (divergencia.desde !== ultimo) {
      if (ultimo >= 0 && ultimo + 1 < divergencia.desde) datos.push({ time: velas[ultimo + 1]!.time });
      datos.push({ time: velas[divergencia.desde]!.time, value: a });
    }
    datos.push({ time: velas[divergencia.hasta]!.time, value: b });
    ultimo = divergencia.hasta;
  }
  return datos;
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
