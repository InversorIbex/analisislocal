export type CategoriaIndicador = "tendencia" | "osciladores" | "volumen" | "volatilidad";

export interface IndicadorInfo {
  id: string;
  nombre: string;
  categoria: CategoriaIndicador;
  descripcion: string;
}

export const CATEGORIAS: { id: CategoriaIndicador | "favoritos"; etiqueta: string }[] = [
  { id: "favoritos", etiqueta: "Favoritos" },
  { id: "tendencia", etiqueta: "Tendencia" },
  { id: "osciladores", etiqueta: "Osciladores" },
  { id: "volumen", etiqueta: "Volumen" },
  { id: "volatilidad", etiqueta: "Volatilidad" },
];

export const INDICADORES: IndicadorInfo[] = [
  { id: "sma", nombre: "Media móvil simple", categoria: "tendencia", descripcion: "Promedio del precio de los últimos N periodos." },
  { id: "ema", nombre: "Media móvil exponencial", categoria: "tendencia", descripcion: "Media que da más peso a los precios recientes." },
  { id: "vwap", nombre: "VWAP", categoria: "tendencia", descripcion: "Precio medio ponderado por volumen de la sesión." },
  { id: "ichimoku", nombre: "Ichimoku", categoria: "tendencia", descripcion: "Nube de equilibrio para tendencia y soportes." },
  { id: "supertrend", nombre: "Supertrend", categoria: "tendencia", descripcion: "Seguimiento de tendencia a partir del ATR." },
  { id: "rsi", nombre: "RSI", categoria: "osciladores", descripcion: "Índice de fuerza relativa, entre 0 y 100." },
  { id: "macd", nombre: "MACD", categoria: "osciladores", descripcion: "Convergencia y divergencia de medias móviles." },
  { id: "stoch", nombre: "Estocástico", categoria: "osciladores", descripcion: "Posición del cierre dentro del rango reciente." },
  { id: "cci", nombre: "CCI", categoria: "osciladores", descripcion: "Índice de canal de materias primas." },
  { id: "volume", nombre: "Volumen", categoria: "volumen", descripcion: "Contratos o acciones negociados en cada vela." },
  { id: "obv", nombre: "OBV", categoria: "volumen", descripcion: "Volumen en balance, suma o resta según el cierre." },
  { id: "vwma", nombre: "VWMA", categoria: "volumen", descripcion: "Media móvil ponderada por volumen." },
  { id: "bb", nombre: "Bandas de Bollinger", categoria: "volatilidad", descripcion: "Bandas de desviación típica alrededor de una media." },
  { id: "atr", nombre: "ATR", categoria: "volatilidad", descripcion: "Rango verdadero medio de las últimas velas." },
];

export const PERIODO_DEFECTO: Record<string, number> = {
  sma: 20,
  ema: 21,
  vwma: 20,
  bb: 20,
  rsi: 14,
  macd: 12,
  stoch: 14,
  cci: 20,
  atr: 14,
  supertrend: 10,
  ichimoku: 9,
  vwap: 1,
  obv: 1,
};

export function nombreIndicador(id: string): string {
  return INDICADORES.find((indicador) => indicador.id === id)?.nombre ?? id;
}

const CLAVE_FAVORITOS = "vistalocal.indicadores.favoritos";

export function leerFavoritos(): string[] {
  try {
    const crudo = localStorage.getItem(CLAVE_FAVORITOS);
    if (!crudo) return ["sma", "ema", "rsi", "macd"];
    const lista = JSON.parse(crudo) as unknown;
    if (!Array.isArray(lista)) return [];
    return lista.filter((id): id is string => typeof id === "string");
  } catch {
    return [];
  }
}

export function guardarFavoritos(ids: string[]) {
  localStorage.setItem(CLAVE_FAVORITOS, JSON.stringify(ids));
}
