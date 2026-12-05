import type { Dibujo } from "@/types/drawing";

import { tr } from "@/i18n";

export type TemporalidadId =
  | "1m"
  | "5m"
  | "15m"
  | "30m"
  | "1H"
  | "2H"
  | "4H"
  | "1D"
  | "1W"
  | "1M";

export type TipoGraficoId =
  | "bars"
  | "candles"
  | "hollow"
  | "heikin"
  | "line"
  | "area"
  | "baseline";

export type EscalaId = "normal" | "percentage" | "logarithmic";

export type HerramientaId =
  | "crosshair"
  | "cursor"
  | "trendline"
  | "ray"
  | "horizontal"
  | "vertical"
  | "channel"
  | "fib-retracement"
  | "fib-extension"
  | "rectangle"
  | "triangle"
  | "ellipse"
  | "text"
  | "note"
  | "long"
  | "short"
  | "measure"
  | "extended"
  | "info-line"
  | "horizontal-ray"
  | "crossline"
  | "pitchfork"
  | "fib-channel"
  | "fib-timezone"
  | "circle"
  | "arrow"
  | "price-label"
  | "arrow-up"
  | "arrow-down"
  | "price-range"
  | "date-range"
  | "date-price-range"
  | "gann-fan"
  | "flag"
  | "abcd"
  | "xabcd"
  | "elliott"
  | "head-shoulders"
  // Pinceles
  | "brush"
  | "highlighter"
  // Flechas
  | "arrow-marker"
  // Formas
  | "rotated-rectangle"
  | "path"
  | "polyline"
  | "arc"
  | "curve"
  | "double-curve"
  // Líneas y canales
  | "trend-angle"
  | "flat-top-bottom"
  | "disjoint-channel"
  | "regression"
  | "anchored-vwap"
  | "fixed-volume-profile"
  | "schiff-pitchfork"
  | "modified-schiff"
  // Gann y Fibonacci
  | "fib-fan"
  | "fib-circles"
  | "fib-arcs"
  | "gann-box"
  // Patrones
  | "cypher"
  | "three-drives"
  | "triangle-pattern"
  | "elliott-correction"
  | "elliott-triangle"
  | "elliott-combo"
  // Anotaciones e iconos
  | "callout"
  | "icon-heart"
  | "icon-star"
  | "icon-check"
  | "icon-cross"
  | "icon-thumb-up"
  | "icon-thumb-down"
  | "icon-fire"
  | "icon-rocket"
  | "icon-bell"
  | "icon-warning"
  | "icon-money"
  | "icon-target"
  // Zoom con rectángulo
  | "zoom";

export type FuentePrecio = "close" | "open" | "high" | "low" | "hl2" | "hlc3" | "ohlc4";

export interface IndicadorActivo {
  uid: string;
  tipo: string;
  /** Valores numéricos editables (periodo, desviaciones, niveles…). */
  params: Record<string, number>;
  /** Precio sobre el que se calcula, solo en los indicadores que lo admiten. */
  fuente?: FuentePrecio;
  /** Estilo de cada línea del indicador (clave = id de la línea, p. ej. "superior", "senal"). */
  estilos: Record<string, EstiloLineaIndicador>;
  /** Eje vertical fijo del panel (osciladores). Sin él, la escala se ajusta sola a los datos. */
  eje?: { min: number; max: number };
  oculto?: boolean;
  /** Calcular con velas de una temporalidad mayor (p. ej. SMA 200 diaria en un gráfico de 1 hora). */
  temporalidad?: TemporalidadId;
  /** Símbolo de referencia (fuerza relativa). Vacío = el índice de su bolsa. */
  simbolo?: string;
}

export type TrazoLinea = "solid" | "dashed" | "dotted";

export interface EstiloLineaIndicador {
  color: string;
  grosor: number;
  trazo: TrazoLinea;
  visible: boolean;
}

export type Iman = "off" | "weak" | "strong";

export interface OpcionComparacion {
  /** Velas en vez de línea. */
  velas?: boolean;
  /** En su propio eje (a la izquierda) con su precio real, en vez de compartir el del gráfico. */
  izquierda?: boolean;
}

export interface EstadoGrafico {
  ticker: string;
  temporalidad: TemporalidadId;
  tipo: TipoGraficoId;
  escala: EscalaId;
  cuadricula: boolean;
  comparaciones: string[];
  /** Cómo se dibuja cada símbolo comparado (por ticker). */
  opcionesComparacion?: Record<string, OpcionComparacion>;
  dibujos: Dibujo[];
  indicadores: IndicadorActivo[];
}

export interface OpcionTemporalidad {
  id: TemporalidadId;
  etiqueta: string;
}

export const TEMPORALIDADES: OpcionTemporalidad[] = [
  { id: "1m", etiqueta: "1m" },
  { id: "5m", etiqueta: "5m" },
  { id: "15m", etiqueta: "15m" },
  { id: "30m", etiqueta: "30m" },
  { id: "1H", etiqueta: "1H" },
  { id: "2H", etiqueta: "2H" },
  { id: "4H", etiqueta: "4H" },
  { id: "1D", etiqueta: "1D" },
  { id: "1W", etiqueta: "1W" },
  { id: "1M", etiqueta: "1M" },
];

export const TEMPORALIDADES_RAPIDAS: TemporalidadId[] = [
  "1m",
  "5m",
  "15m",
  "1H",
  "4H",
  "1D",
  "1W",
];

export const TIPOS_GRAFICO: { id: TipoGraficoId; etiqueta: string }[] = [
  { id: "bars", etiqueta: tr("Barras") },
  { id: "candles", etiqueta: tr("Velas") },
  { id: "hollow", etiqueta: tr("Velas huecas") },
  { id: "heikin", etiqueta: tr("Heikin Ashi") },
  { id: "line", etiqueta: tr("Línea") },
  { id: "area", etiqueta: tr("Área") },
  { id: "baseline", etiqueta: tr("Línea base") },
];

export const ESCALAS: { id: EscalaId; etiqueta: string }[] = [
  { id: "normal", etiqueta: tr("Normal") },
  { id: "percentage", etiqueta: tr("Porcentual") },
  { id: "logarithmic", etiqueta: tr("Logarítmica") },
];

export const COLORES_COMPARACION = ["#f2a900", "#ab47bc", "#42a5f5"] as const;

export const ESTADO_INICIAL: EstadoGrafico = {
  ticker: "AAPL",
  temporalidad: "1D",
  tipo: "candles",
  escala: "normal",
  cuadricula: true,
  comparaciones: [],
  dibujos: [],
  indicadores: [],
};

export function etiquetaTemporalidad(id: TemporalidadId): string {
  return TEMPORALIDADES.find((item) => item.id === id)?.etiqueta ?? id;
}

export function etiquetaTipo(id: TipoGraficoId): string {
  return TIPOS_GRAFICO.find((item) => item.id === id)?.etiqueta ?? id;
}

export function etiquetaEscala(id: EscalaId): string {
  return ESCALAS.find((item) => item.id === id)?.etiqueta ?? id;
}
