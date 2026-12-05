import type { UTCTimestamp } from "lightweight-charts";

export interface Vela {
  time: UTCTimestamp;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  /** Factor del ajuste por dividendos (cierre ajustado / cierre). Solo en diario o mayor, y si es distinto de 1. */
  adj?: number;
}
