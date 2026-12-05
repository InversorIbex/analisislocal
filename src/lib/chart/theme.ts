import {
  ColorType,
  CrosshairMode,
  LineStyle,
  type CandlestickSeriesPartialOptions,
  type ChartOptions,
  type DeepPartial,
  type HistogramSeriesPartialOptions,
} from "lightweight-charts";

import { LOCALE } from "@/i18n";

export const opcionesGrafico: DeepPartial<ChartOptions> = {
  layout: {
    attributionLogo: false,
    background: { type: ColorType.Solid, color: "#131722" },
    textColor: "#d1d4dc",
    fontFamily:
      '-apple-system, BlinkMacSystemFont, "Trebuchet MS", Roboto, Ubuntu, sans-serif',
    fontSize: 12,
    panes: {
      enableResize: true,
      separatorColor: "#2a2e39",
      separatorHoverColor: "rgba(178, 181, 189, 0.2)",
    },
  },
  localization: {
    locale: LOCALE,
  },
  grid: {
    vertLines: { color: "rgba(42, 46, 57, 0.7)" },
    horzLines: { color: "rgba(42, 46, 57, 0.7)" },
  },
  crosshair: {
    mode: CrosshairMode.Normal,
    vertLine: {
      color: "#758696",
      width: 1,
      style: LineStyle.LargeDashed,
      labelBackgroundColor: "#363a45",
    },
    horzLine: {
      color: "#758696",
      width: 1,
      style: LineStyle.LargeDashed,
      labelBackgroundColor: "#363a45",
    },
  },
  rightPriceScale: {
    borderColor: "#2a2e39",
  },
  timeScale: {
    borderColor: "#2a2e39",
    timeVisible: false,
    secondsVisible: false,
    rightOffset: 6,
  },
  handleScroll: true,
  handleScale: true,
};

export const opcionesVelas: CandlestickSeriesPartialOptions = {
  upColor: "#089981",
  downColor: "#f23645",
  borderVisible: false,
  wickUpColor: "#089981",
  wickDownColor: "#f23645",
};

export const opcionesVolumen: HistogramSeriesPartialOptions = {
  priceFormat: { type: "volume" },
  lastValueVisible: false,
  priceLineVisible: false,
};
