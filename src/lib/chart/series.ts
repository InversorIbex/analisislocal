import {
  AreaSeries,
  BarSeries,
  BaselineSeries,
  CandlestickSeries,
  LineSeries,
  type IChartApi,
  type ISeriesApi,
  type SeriesType,
} from "lightweight-charts";
import type { TipoGraficoId } from "@/types/chart";
import type { Vela } from "@/types/market";
import { opcionesVelas } from "@/lib/chart/theme";

export function aHeikinAshi(velas: Vela[]): Vela[] {
  const salida: Vela[] = [];
  for (const vela of velas) {
    const close = (vela.open + vela.high + vela.low + vela.close) / 4;
    const previa = salida[salida.length - 1];
    const open = previa ? (previa.open + previa.close) / 2 : (vela.open + vela.close) / 2;
    const high = Math.max(vela.high, open, close);
    const low = Math.min(vela.low, open, close);
    salida.push({
      ...vela,
      open: Math.round(open * 100) / 100,
      high: Math.round(high * 100) / 100,
      low: Math.round(low * 100) / 100,
      close: Math.round(close * 100) / 100,
    });
  }
  return salida;
}

export function esSerieDeCierre(tipo: TipoGraficoId): boolean {
  return tipo === "line" || tipo === "area" || tipo === "baseline";
}

export function datosDeSerie(tipo: TipoGraficoId, velas: Vela[]) {
  if (esSerieDeCierre(tipo)) {
    return velas.map((vela) => ({ time: vela.time, value: vela.close }));
  }
  const origen = tipo === "heikin" ? aHeikinAshi(velas) : velas;
  return origen.map(({ time, open, high, low, close }) => ({ time, open, high, low, close }));
}

export function crearSeriePrincipal(
  grafico: IChartApi,
  tipo: TipoGraficoId,
  base: number,
): ISeriesApi<SeriesType> {
  switch (tipo) {
    case "bars":
      return grafico.addSeries(BarSeries, {
        upColor: "#089981",
        downColor: "#f23645",
        openVisible: true,
        thinBars: true,
      });
    case "hollow":
      return grafico.addSeries(CandlestickSeries, {
        upColor: "rgba(8, 153, 129, 0)",
        downColor: "#f23645",
        borderVisible: true,
        borderUpColor: "#089981",
        borderDownColor: "#f23645",
        wickUpColor: "#089981",
        wickDownColor: "#f23645",
      });
    case "line":
      return grafico.addSeries(LineSeries, {
        color: "#2962ff",
        lineWidth: 2,
      });
    case "area":
      return grafico.addSeries(AreaSeries, {
        lineColor: "#2962ff",
        topColor: "rgba(41, 98, 255, 0.38)",
        bottomColor: "rgba(41, 98, 255, 0.02)",
        lineWidth: 2,
      });
    case "baseline":
      return grafico.addSeries(BaselineSeries, {
        baseValue: { type: "price", price: base },
        topLineColor: "#089981",
        bottomLineColor: "#f23645",
        topFillColor1: "rgba(8, 153, 129, 0.28)",
        topFillColor2: "rgba(8, 153, 129, 0.02)",
        bottomFillColor1: "rgba(242, 54, 69, 0.04)",
        bottomFillColor2: "rgba(242, 54, 69, 0.28)",
        lineWidth: 2,
      });
    case "candles":
    case "heikin":
      return grafico.addSeries(CandlestickSeries, opcionesVelas);
  }
}
