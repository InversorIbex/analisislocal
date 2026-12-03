import { almacen } from "@/lib/almacen";
import type { EstiloLineaIndicador, FuentePrecio, IndicadorActivo, TrazoLinea } from "@/types/chart";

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
  { id: "adx", nombre: "ADX / DMI", categoria: "tendencia", descripcion: "Fuerza de la tendencia (ADX) y su dirección (+DI / −DI)." },
  { id: "psar", nombre: "Parabolic SAR", categoria: "tendencia", descripcion: "Puntos de parada y giro que siguen a la tendencia." },
  { id: "pivotes", nombre: "Puntos pivote", categoria: "tendencia", descripcion: "Pivote, soportes y resistencias del periodo anterior (día, semana o mes)." },
  { id: "williams", nombre: "Williams %R", categoria: "osciladores", descripcion: "Posición del cierre en el rango reciente, de 0 a −100." },
  { id: "mfi", nombre: "Money Flow Index", categoria: "volumen", descripcion: "RSI ponderado por volumen, de 0 a 100." },
  { id: "momentum", nombre: "Momentum", categoria: "osciladores", descripcion: "Diferencia entre el precio actual y el de hace N velas." },
  { id: "roc", nombre: "Tasa de cambio (ROC)", categoria: "osciladores", descripcion: "Variación porcentual respecto a hace N velas." },
  { id: "keltner", nombre: "Canales de Keltner", categoria: "volatilidad", descripcion: "Media exponencial con bandas a varios ATR." },
  { id: "donchian", nombre: "Canales de Donchian", categoria: "volatilidad", descripcion: "Máximo y mínimo de las últimas N velas." },
  { id: "vprofile", nombre: "Perfil de volumen visible", categoria: "volumen", descripcion: "Volumen negociado en cada nivel de precio de la zona visible, con el POC." },
];

export interface ParametroIndicador {
  id: string;
  etiqueta: string;
  defecto: number;
  min: number;
  max: number;
  paso?: number;
}

const periodo = (defecto: number, etiqueta = "Longitud"): ParametroIndicador => ({
  id: "periodo",
  etiqueta,
  defecto,
  min: 1,
  max: 500,
});

/** Parámetros editables de cada indicador, en el orden en que salen en el formulario. */
export const PARAMETROS: Record<string, ParametroIndicador[]> = {
  sma: [periodo(20)],
  ema: [periodo(21)],
  vwma: [periodo(20)],
  bb: [periodo(20), { id: "desviaciones", etiqueta: "Desviación típica", defecto: 2, min: 0.1, max: 10, paso: 0.1 }],
  rsi: [
    periodo(14),
    { id: "sobrecompra", etiqueta: "Nivel de sobrecompra", defecto: 70, min: 50, max: 100 },
    { id: "sobreventa", etiqueta: "Nivel de sobreventa", defecto: 30, min: 0, max: 50 },
  ],
  macd: [
    { id: "rapida", etiqueta: "Media rápida", defecto: 12, min: 1, max: 200 },
    { id: "lenta", etiqueta: "Media lenta", defecto: 26, min: 1, max: 400 },
    { id: "senal", etiqueta: "Línea de señal", defecto: 9, min: 1, max: 100 },
  ],
  stoch: [
    periodo(14, "%K longitud"),
    { id: "suavizado", etiqueta: "%D suavizado", defecto: 3, min: 1, max: 50 },
    { id: "sobrecompra", etiqueta: "Nivel de sobrecompra", defecto: 80, min: 50, max: 100 },
    { id: "sobreventa", etiqueta: "Nivel de sobreventa", defecto: 20, min: 0, max: 50 },
  ],
  cci: [periodo(20)],
  atr: [periodo(14)],
  supertrend: [
    periodo(10, "Periodo ATR"),
    { id: "multiplicador", etiqueta: "Multiplicador", defecto: 3, min: 0.1, max: 20, paso: 0.1 },
  ],
  ichimoku: [
    { id: "tenkan", etiqueta: "Tenkan-sen (conversión)", defecto: 9, min: 1, max: 200 },
    { id: "kijun", etiqueta: "Kijun-sen (base)", defecto: 26, min: 1, max: 200 },
    { id: "senkou", etiqueta: "Senkou span B", defecto: 52, min: 1, max: 400 },
    { id: "desplazamiento", etiqueta: "Desplazamiento", defecto: 26, min: 0, max: 200 },
  ],
  vwap: [],
  obv: [],
  adx: [periodo(14)],
  psar: [
    { id: "inicio", etiqueta: "Inicio", defecto: 0.02, min: 0.001, max: 1, paso: 0.01 },
    { id: "incremento", etiqueta: "Incremento", defecto: 0.02, min: 0.001, max: 1, paso: 0.01 },
    { id: "maximo", etiqueta: "Máximo", defecto: 0.2, min: 0.01, max: 1, paso: 0.01 },
  ],
  pivotes: [],
  williams: [
    periodo(14),
    { id: "sobrecompra", etiqueta: "Nivel de sobrecompra", defecto: -20, min: -50, max: 0 },
    { id: "sobreventa", etiqueta: "Nivel de sobreventa", defecto: -80, min: -100, max: -50 },
  ],
  mfi: [
    periodo(14),
    { id: "sobrecompra", etiqueta: "Nivel de sobrecompra", defecto: 80, min: 50, max: 100 },
    { id: "sobreventa", etiqueta: "Nivel de sobreventa", defecto: 20, min: 0, max: 50 },
  ],
  momentum: [periodo(10)],
  roc: [periodo(9)],
  keltner: [
    periodo(20),
    { id: "multiplicador", etiqueta: "Multiplicador", defecto: 2, min: 0.1, max: 10, paso: 0.1 },
    { id: "periodoAtr", etiqueta: "Periodo ATR", defecto: 10, min: 1, max: 200 },
  ],
  donchian: [periodo(20)],
  vprofile: [{ id: "filas", etiqueta: "Número de filas", defecto: 24, min: 6, max: 100 }],
};

/** Indicadores en los que se puede elegir el precio de origen (cierre, apertura, HL2…). */
export const ADMITE_FUENTE = new Set(["sma", "ema", "bb", "rsi", "macd", "momentum", "roc"]);

export const FUENTES: { id: FuentePrecio; etiqueta: string }[] = [
  { id: "close", etiqueta: "Cierre" },
  { id: "open", etiqueta: "Apertura" },
  { id: "high", etiqueta: "Máximo" },
  { id: "low", etiqueta: "Mínimo" },
  { id: "hl2", etiqueta: "(Máx + Mín) / 2" },
  { id: "hlc3", etiqueta: "(Máx + Mín + Cierre) / 3" },
  { id: "ohlc4", etiqueta: "(A + Máx + Mín + C) / 4" },
];

export interface DefinicionLinea {
  id: string;
  etiqueta: string;
  color: string;
  grosor?: number;
  trazo?: TrazoLinea;
  /** Elementos que solo admiten color (barras del histograma). */
  soloColor?: boolean;
}

const unica = (color: string, etiqueta = "Línea"): DefinicionLinea[] => [{ id: "linea", etiqueta, color }];
const NIVELES: DefinicionLinea = { id: "niveles", etiqueta: "Niveles", color: "#787b86", grosor: 1, trazo: "dashed" };

/** Líneas que pinta cada indicador, con su estilo por defecto. El usuario puede cambiar cada una. */
export const LINEAS: Record<string, DefinicionLinea[]> = {
  sma: unica("#2962ff", "Media"),
  ema: unica("#ff9800", "Media"),
  vwap: unica("#9c27b0", "VWAP"),
  vwma: unica("#00bcd4", "VWMA"),
  bb: [
    { id: "superior", etiqueta: "Banda superior", color: "#2962ff", grosor: 1, trazo: "dashed" },
    { id: "base", etiqueta: "Media (base)", color: "#ff9800", grosor: 1 },
    { id: "inferior", etiqueta: "Banda inferior", color: "#2962ff", grosor: 1, trazo: "dashed" },
  ],
  rsi: [{ id: "linea", etiqueta: "RSI", color: "#7e57c2" }, NIVELES],
  macd: [
    { id: "macd", etiqueta: "MACD", color: "#2962ff" },
    { id: "senal", etiqueta: "Señal", color: "#ff9800" },
    { id: "histSube", etiqueta: "Histograma positivo", color: "#089981", soloColor: true },
    { id: "histBaja", etiqueta: "Histograma negativo", color: "#f23645", soloColor: true },
  ],
  stoch: [
    { id: "k", etiqueta: "%K", color: "#2962ff" },
    { id: "d", etiqueta: "%D", color: "#ff9800" },
    NIVELES,
  ],
  cci: [{ id: "linea", etiqueta: "CCI", color: "#ff9800" }, NIVELES],
  obv: unica("#089981", "OBV"),
  atr: unica("#f23645", "ATR"),
  supertrend: [
    { id: "alcista", etiqueta: "Tendencia alcista", color: "#089981" },
    { id: "bajista", etiqueta: "Tendencia bajista", color: "#f23645" },
  ],
  adx: [
    { id: "adx", etiqueta: "ADX", color: "#ff9800" },
    { id: "pdi", etiqueta: "+DI", color: "#089981", grosor: 1 },
    { id: "mdi", etiqueta: "−DI", color: "#f23645", grosor: 1 },
  ],
  psar: [
    { id: "alcista", etiqueta: "SAR alcista", color: "#089981" },
    { id: "bajista", etiqueta: "SAR bajista", color: "#f23645" },
  ],
  pivotes: [
    { id: "p", etiqueta: "Pivote (P)", color: "#ff9800", grosor: 1 },
    { id: "r1", etiqueta: "R1", color: "#f23645", grosor: 1 },
    { id: "r2", etiqueta: "R2", color: "#f23645", grosor: 1, trazo: "dashed" },
    { id: "r3", etiqueta: "R3", color: "#f23645", grosor: 1, trazo: "dotted" },
    { id: "s1", etiqueta: "S1", color: "#089981", grosor: 1 },
    { id: "s2", etiqueta: "S2", color: "#089981", grosor: 1, trazo: "dashed" },
    { id: "s3", etiqueta: "S3", color: "#089981", grosor: 1, trazo: "dotted" },
  ],
  williams: [{ id: "linea", etiqueta: "%R", color: "#7e57c2" }, NIVELES],
  mfi: [{ id: "linea", etiqueta: "MFI", color: "#00bcd4" }, NIVELES],
  momentum: [{ id: "linea", etiqueta: "Momentum", color: "#2962ff" }, { ...NIVELES, etiqueta: "Nivel cero" }],
  roc: [{ id: "linea", etiqueta: "ROC", color: "#2962ff" }, { ...NIVELES, etiqueta: "Nivel cero" }],
  keltner: [
    { id: "superior", etiqueta: "Banda superior", color: "#2962ff", grosor: 1 },
    { id: "base", etiqueta: "Media (base)", color: "#ff9800", grosor: 1 },
    { id: "inferior", etiqueta: "Banda inferior", color: "#2962ff", grosor: 1 },
  ],
  donchian: [
    { id: "superior", etiqueta: "Máximo", color: "#2962ff", grosor: 1 },
    { id: "base", etiqueta: "Punto medio", color: "#ff9800", grosor: 1, trazo: "dashed" },
    { id: "inferior", etiqueta: "Mínimo", color: "#2962ff", grosor: 1 },
  ],
  vprofile: [
    { id: "sube", etiqueta: "Volumen comprador", color: "#089981", soloColor: true },
    { id: "baja", etiqueta: "Volumen vendedor", color: "#f23645", soloColor: true },
    { id: "poc", etiqueta: "POC (precio con más volumen)", color: "#ff9800", grosor: 1 },
  ],
  ichimoku: [
    { id: "tenkan", etiqueta: "Tenkan-sen", color: "#2962ff", grosor: 1 },
    { id: "kijun", etiqueta: "Kijun-sen", color: "#b71c1c", grosor: 1 },
    { id: "spanA", etiqueta: "Senkou span A", color: "#089981", grosor: 1 },
    { id: "spanB", etiqueta: "Senkou span B", color: "#f23645", grosor: 1 },
    { id: "chikou", etiqueta: "Chikou span", color: "#ab47bc", grosor: 1 },
  ],
};

export const TRAZOS_LINEA: { id: TrazoLinea; etiqueta: string }[] = [
  { id: "solid", etiqueta: "Continua" },
  { id: "dashed", etiqueta: "Discontinua" },
  { id: "dotted", etiqueta: "Punteada" },
];

export function estiloPorDefecto(definicion: DefinicionLinea): EstiloLineaIndicador {
  return { color: definicion.color, grosor: definicion.grosor ?? 2, trazo: definicion.trazo ?? "solid", visible: true };
}

export function estilosPorDefecto(tipo: string): Record<string, EstiloLineaIndicador> {
  return Object.fromEntries((LINEAS[tipo] ?? []).map((linea) => [linea.id, estiloPorDefecto(linea)]));
}

/** Estilo de una línea; si falta (indicador guardado con una versión anterior), el de por defecto. */
export function estiloLinea(indicador: IndicadorActivo, id: string): EstiloLineaIndicador {
  const guardado = indicador.estilos[id];
  if (guardado) return guardado;
  const definicion = LINEAS[indicador.tipo]?.find((linea) => linea.id === id);
  return definicion ? estiloPorDefecto(definicion) : { color: "#2962ff", grosor: 2, trazo: "solid", visible: true };
}

/** Color representativo (punto de la leyenda): el de la primera línea visible. */
export function colorIndicador(indicador: IndicadorActivo): string {
  const lineas = LINEAS[indicador.tipo] ?? [];
  const visible = lineas.find((linea) => estiloLinea(indicador, linea.id).visible) ?? lineas[0];
  return visible ? estiloLinea(indicador, visible.id).color : "#2962ff";
}

export function parametrosPorDefecto(tipo: string): Record<string, number> {
  return Object.fromEntries((PARAMETROS[tipo] ?? []).map((parametro) => [parametro.id, parametro.defecto]));
}

export function crearIndicador(tipo: string): IndicadorActivo {
  return {
    uid: crypto.randomUUID(),
    tipo,
    params: parametrosPorDefecto(tipo),
    fuente: ADMITE_FUENTE.has(tipo) ? "close" : undefined,
    estilos: estilosPorDefecto(tipo),
  };
}

/** Devuelve el valor del parámetro limitado a su rango, o el de por defecto si falta. */
export function valorParametro(indicador: IndicadorActivo, id: string): number {
  const definicion = PARAMETROS[indicador.tipo]?.find((parametro) => parametro.id === id);
  const crudo = indicador.params[id];
  if (!definicion) return crudo ?? 0;
  if (crudo === undefined || !Number.isFinite(crudo)) return definicion.defecto;
  return Math.min(definicion.max, Math.max(definicion.min, crudo));
}

/** Texto corto para la leyenda, p. ej. «SMA 20 cierre» o «MACD 12 26 9». */
export function resumenIndicador(indicador: IndicadorActivo): string {
  const valores = (PARAMETROS[indicador.tipo] ?? [])
    .filter((parametro) => !parametro.id.startsWith("sobre"))
    .map((parametro) => valorParametro(indicador, parametro.id).toLocaleString("es-ES"));
  const fuente =
    indicador.fuente && indicador.fuente !== "close"
      ? FUENTES.find((item) => item.id === indicador.fuente)?.etiqueta.toLowerCase()
      : undefined;
  return [...valores, ...(fuente ? [fuente] : [])].join(" ");
}

export function nombreIndicador(id: string): string {
  return INDICADORES.find((indicador) => indicador.id === id)?.nombre ?? id;
}

export function nombreCortoIndicador(id: string): string {
  const cortos: Record<string, string> = {
    sma: "SMA",
    ema: "EMA",
    bb: "BB",
    stoch: "Estoc.",
    adx: "ADX",
    psar: "SAR",
    pivotes: "Pivotes",
    williams: "%R",
    mfi: "MFI",
    roc: "ROC",
    keltner: "KC",
    donchian: "DC",
    vprofile: "Perfil vol.",
  };
  return cortos[id] ?? nombreIndicador(id);
}

const CLAVE_FAVORITOS = "vistalocal.indicadores.favoritos";

export function leerFavoritos(): string[] {
  try {
    const crudo = almacen.getItem(CLAVE_FAVORITOS);
    if (!crudo) return ["sma", "ema", "rsi", "macd"];
    const lista = JSON.parse(crudo) as unknown;
    if (!Array.isArray(lista)) return [];
    return lista.filter((id): id is string => typeof id === "string");
  } catch {
    return [];
  }
}

export function guardarFavoritos(ids: string[]) {
  almacen.setItem(CLAVE_FAVORITOS, JSON.stringify(ids));
}
