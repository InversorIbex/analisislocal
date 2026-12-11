import { almacen } from "@/lib/almacen";
import type { EstiloLineaIndicador, FuentePrecio, IndicadorActivo, TrazoLinea } from "@/types/chart";

import { LOCALE, tr } from "@/i18n";

export type CategoriaIndicador = "tendencia" | "osciladores" | "volumen" | "volatilidad" | "senales" | "fuerza";

export interface IndicadorInfo {
  id: string;
  nombre: string;
  categoria: CategoriaIndicador;
  descripcion: string;
}

export const CATEGORIAS: { id: CategoriaIndicador | "favoritos" | "todos"; etiqueta: string }[] = [
  { id: "favoritos", etiqueta: tr("Favoritos") },
  { id: "todos", etiqueta: tr("Todos (A–Z)") },
  { id: "tendencia", etiqueta: tr("Tendencia y medias") },
  { id: "osciladores", etiqueta: tr("Osciladores") },
  { id: "volumen", etiqueta: tr("Volumen") },
  { id: "volatilidad", etiqueta: tr("Volatilidad") },
  { id: "senales", etiqueta: tr("Señales y patrones") },
  { id: "fuerza", etiqueta: tr("Fuerza relativa") },
];

/** Indicadores añadidos en la última versión: llevan la etiqueta «Nuevo» en el buscador. */
export const NUEVOS = new Set(["zigzag", "rvol", "linreg", "chandelier"]);

export const INDICADORES: IndicadorInfo[] = [
  { id: "sma", nombre: tr("Media móvil simple"), categoria: "tendencia", descripcion: tr("Promedio del precio de los últimos N periodos.") },
  { id: "ema", nombre: tr("Media móvil exponencial"), categoria: "tendencia", descripcion: tr("Media que da más peso a los precios recientes.") },
  { id: "vwap", nombre: "VWAP", categoria: "tendencia", descripcion: tr("Precio medio ponderado por volumen de la sesión.") },
  { id: "ichimoku", nombre: tr("Ichimoku"), categoria: "tendencia", descripcion: tr("Nube de equilibrio para tendencia y soportes.") },
  { id: "supertrend", nombre: tr("Supertrend"), categoria: "tendencia", descripcion: tr("Seguimiento de tendencia a partir del ATR.") },
  { id: "rsi", nombre: "RSI", categoria: "osciladores", descripcion: tr("Índice de fuerza relativa, entre 0 y 100.") },
  { id: "macd", nombre: "MACD", categoria: "osciladores", descripcion: tr("Convergencia y divergencia de medias móviles.") },
  { id: "stoch", nombre: tr("Estocástico"), categoria: "osciladores", descripcion: tr("Posición del cierre dentro del rango reciente.") },
  { id: "cci", nombre: "CCI", categoria: "osciladores", descripcion: tr("Índice de canal de materias primas.") },
  { id: "volume", nombre: tr("Volumen"), categoria: "volumen", descripcion: tr("Contratos o acciones negociados en cada vela.") },
  { id: "obv", nombre: "OBV", categoria: "volumen", descripcion: tr("Volumen en balance, suma o resta según el cierre.") },
  { id: "vwma", nombre: "VWMA", categoria: "volumen", descripcion: tr("Media móvil ponderada por volumen.") },
  { id: "bb", nombre: tr("Bandas de Bollinger"), categoria: "volatilidad", descripcion: tr("Bandas de desviación típica alrededor de una media.") },
  { id: "atr", nombre: "ATR", categoria: "volatilidad", descripcion: tr("Rango verdadero medio de las últimas velas.") },
  { id: "adx", nombre: tr("ADX / DMI"), categoria: "tendencia", descripcion: tr("Fuerza de la tendencia (ADX) y su dirección (+DI / −DI).") },
  { id: "psar", nombre: tr("Parabolic SAR"), categoria: "tendencia", descripcion: tr("Puntos de parada y giro que siguen a la tendencia.") },
  { id: "pivotes", nombre: tr("Puntos pivote"), categoria: "tendencia", descripcion: tr("Pivote, soportes y resistencias del periodo anterior (día, semana o mes).") },
  { id: "williams", nombre: tr("Williams %R"), categoria: "osciladores", descripcion: tr("Posición del cierre en el rango reciente, de 0 a −100.") },
  { id: "mfi", nombre: tr("Money Flow Index"), categoria: "volumen", descripcion: tr("RSI ponderado por volumen, de 0 a 100.") },
  { id: "momentum", nombre: tr("Momentum"), categoria: "osciladores", descripcion: tr("Diferencia entre el precio actual y el de hace N velas.") },
  { id: "roc", nombre: tr("Tasa de cambio (ROC)"), categoria: "osciladores", descripcion: tr("Variación porcentual respecto a hace N velas.") },
  { id: "keltner", nombre: tr("Canales de Keltner"), categoria: "volatilidad", descripcion: tr("Media exponencial con bandas a varios ATR.") },
  { id: "donchian", nombre: tr("Canales de Donchian"), categoria: "volatilidad", descripcion: tr("Máximo y mínimo de las últimas N velas.") },
  { id: "vprofile", nombre: tr("Perfil de volumen visible"), categoria: "volumen", descripcion: tr("Volumen negociado en cada nivel de precio de la zona visible, con el POC.") },
  { id: "hma", nombre: tr("Media de Hull"), categoria: "tendencia", descripcion: tr("Media muy rápida y suave, con poco retraso.") },
  { id: "dema", nombre: tr("Media exponencial doble (DEMA)"), categoria: "tendencia", descripcion: tr("EMA con menos retraso: 2 × EMA − EMA de la EMA.") },
  { id: "tema", nombre: tr("Media exponencial triple (TEMA)"), categoria: "tendencia", descripcion: tr("EMA con aún menos retraso que la DEMA.") },
  { id: "stochrsi", nombre: tr("RSI estocástico"), categoria: "osciladores", descripcion: tr("Estocástico aplicado al RSI: más sensible, de 0 a 100.") },
  { id: "aroon", nombre: tr("Aroon"), categoria: "tendencia", descripcion: tr("Cuánto hace del último máximo y mínimo: detecta tendencias nuevas.") },
  { id: "cmf", nombre: tr("Chaikin Money Flow"), categoria: "volumen", descripcion: tr("Presión compradora (+) o vendedora (−) ponderada por volumen.") },
  { id: "squeeze", nombre: tr("TTM Squeeze"), categoria: "volatilidad", descripcion: tr("Compresión de volatilidad (puntos rojos) y momento de la salida (histograma).") },
  { id: "rs", nombre: tr("Fuerza relativa"), categoria: "fuerza", descripcion: tr("El valor frente a un índice (p. ej. SAN frente al IBEX): sube si lo hace mejor.") },
  { id: "mansfield", nombre: tr("Fuerza relativa de Mansfield"), categoria: "fuerza", descripcion: tr("Fuerza relativa frente a su media: por encima de 0 lo hace mejor que el índice.") },
  { id: "cruces", nombre: tr("Cruce dorado / cruce de la muerte"), categoria: "senales", descripcion: tr("Dos medias (50 y 200 por defecto) con flechas donde se cruzan.") },
  { id: "patrones", nombre: tr("Patrones de velas"), categoria: "senales", descripcion: tr("Marca envolventes, martillos, estrellas fugaces, estrellas de la mañana/tarde…") },
  { id: "zigzag", nombre: tr("ZigZag"), categoria: "tendencia", descripcion: tr("Une los máximos y mínimos que giran más de un %: muestra la estructura de la tendencia sin ruido.") },
  { id: "rvol", nombre: tr("Volumen relativo"), categoria: "volumen", descripcion: tr("Volumen de cada vela frente a su media: por encima del umbral, volumen anormalmente alto.") },
  { id: "linreg", nombre: tr("Canal de regresión lineal"), categoria: "tendencia", descripcion: tr("Recta de tendencia de mínimos cuadrados de las últimas N velas, con bandas de desviación.") },
  { id: "chandelier", nombre: tr("Chandelier Exit"), categoria: "volatilidad", descripcion: tr("Stop dinámico a N × ATR del máximo (largos) o del mínimo (cortos) que sigue a la tendencia.") },
  { id: "divergencias", nombre: tr("Divergencias RSI"), categoria: "senales", descripcion: tr("RSI con las divergencias alcistas y bajistas con el precio dibujadas.") },
];

export interface ParametroIndicador {
  id: string;
  etiqueta: string;
  defecto: number;
  min: number;
  max: number;
  paso?: number;
}

const periodo = (defecto: number, etiqueta = tr("Longitud")): ParametroIndicador => ({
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
  bb: [periodo(20), { id: "desviaciones", etiqueta: tr("Desviación típica"), defecto: 2, min: 0.1, max: 10, paso: 0.1 }],
  rsi: [
    periodo(14),
    { id: "sobrecompra", etiqueta: tr("Nivel de sobrecompra"), defecto: 70, min: 50, max: 100 },
    { id: "sobreventa", etiqueta: tr("Nivel de sobreventa"), defecto: 30, min: 0, max: 50 },
  ],
  macd: [
    { id: "rapida", etiqueta: tr("Media rápida"), defecto: 12, min: 1, max: 200 },
    { id: "lenta", etiqueta: tr("Media lenta"), defecto: 26, min: 1, max: 400 },
    { id: "senal", etiqueta: tr("Línea de señal"), defecto: 9, min: 1, max: 100 },
  ],
  stoch: [
    periodo(14, tr("%K longitud")),
    { id: "suavizado", etiqueta: tr("%D suavizado"), defecto: 3, min: 1, max: 50 },
    { id: "sobrecompra", etiqueta: tr("Nivel de sobrecompra"), defecto: 80, min: 50, max: 100 },
    { id: "sobreventa", etiqueta: tr("Nivel de sobreventa"), defecto: 20, min: 0, max: 50 },
  ],
  cci: [periodo(20)],
  atr: [periodo(14)],
  supertrend: [
    periodo(10, tr("Periodo ATR")),
    { id: "multiplicador", etiqueta: tr("Multiplicador"), defecto: 3, min: 0.1, max: 20, paso: 0.1 },
  ],
  ichimoku: [
    { id: "tenkan", etiqueta: tr("Tenkan-sen (conversión)"), defecto: 9, min: 1, max: 200 },
    { id: "kijun", etiqueta: tr("Kijun-sen (base)"), defecto: 26, min: 1, max: 200 },
    { id: "senkou", etiqueta: tr("Senkou span B"), defecto: 52, min: 1, max: 400 },
    { id: "desplazamiento", etiqueta: tr("Desplazamiento"), defecto: 26, min: 0, max: 200 },
  ],
  vwap: [],
  obv: [],
  adx: [periodo(14)],
  psar: [
    { id: "inicio", etiqueta: tr("Inicio"), defecto: 0.02, min: 0.001, max: 1, paso: 0.01 },
    { id: "incremento", etiqueta: tr("Incremento"), defecto: 0.02, min: 0.001, max: 1, paso: 0.01 },
    { id: "maximo", etiqueta: tr("Máximo"), defecto: 0.2, min: 0.01, max: 1, paso: 0.01 },
  ],
  pivotes: [],
  williams: [
    periodo(14),
    { id: "sobrecompra", etiqueta: tr("Nivel de sobrecompra"), defecto: -20, min: -50, max: 0 },
    { id: "sobreventa", etiqueta: tr("Nivel de sobreventa"), defecto: -80, min: -100, max: -50 },
  ],
  mfi: [
    periodo(14),
    { id: "sobrecompra", etiqueta: tr("Nivel de sobrecompra"), defecto: 80, min: 50, max: 100 },
    { id: "sobreventa", etiqueta: tr("Nivel de sobreventa"), defecto: 20, min: 0, max: 50 },
  ],
  momentum: [periodo(10)],
  roc: [periodo(9)],
  keltner: [
    periodo(20),
    { id: "multiplicador", etiqueta: tr("Multiplicador"), defecto: 2, min: 0.1, max: 10, paso: 0.1 },
    { id: "periodoAtr", etiqueta: tr("Periodo ATR"), defecto: 10, min: 1, max: 200 },
  ],
  donchian: [periodo(20)],
  vprofile: [{ id: "filas", etiqueta: tr("Número de filas"), defecto: 24, min: 6, max: 100 }],
  hma: [periodo(21)],
  dema: [periodo(21)],
  tema: [periodo(21)],
  stochrsi: [
    { id: "periodoRsi", etiqueta: tr("Longitud del RSI"), defecto: 14, min: 1, max: 200 },
    periodo(14, tr("Longitud del estocástico")),
    { id: "k", etiqueta: tr("%K suavizado"), defecto: 3, min: 1, max: 50 },
    { id: "d", etiqueta: tr("%D suavizado"), defecto: 3, min: 1, max: 50 },
    { id: "sobrecompra", etiqueta: tr("Nivel de sobrecompra"), defecto: 80, min: 50, max: 100 },
    { id: "sobreventa", etiqueta: tr("Nivel de sobreventa"), defecto: 20, min: 0, max: 50 },
  ],
  aroon: [periodo(25)],
  cmf: [periodo(20)],
  squeeze: [
    periodo(20),
    { id: "multBb", etiqueta: tr("Multiplicador Bollinger"), defecto: 2, min: 0.1, max: 10, paso: 0.1 },
    { id: "multKc", etiqueta: tr("Multiplicador Keltner"), defecto: 1.5, min: 0.1, max: 10, paso: 0.1 },
  ],
  rs: [],
  zigzag: [{ id: "desviacion", etiqueta: tr("Giro mínimo (%)"), defecto: 5, min: 0.1, max: 50, paso: 0.1 }],
  rvol: [periodo(20), { id: "umbral", etiqueta: tr("Umbral de volumen alto (× la media)"), defecto: 2, min: 1, max: 10, paso: 0.1 }],
  linreg: [periodo(100), { id: "desviaciones", etiqueta: tr("Desviación típica"), defecto: 2, min: 0.1, max: 10, paso: 0.1 }],
  chandelier: [periodo(22), { id: "multiplicador", etiqueta: tr("Multiplicador"), defecto: 3, min: 0.1, max: 20, paso: 0.1 }],
  mansfield: [periodo(52, tr("Media de la fuerza relativa"))],
  cruces: [
    { id: "rapida", etiqueta: tr("Media rápida"), defecto: 50, min: 1, max: 500 },
    { id: "lenta", etiqueta: tr("Media lenta"), defecto: 200, min: 1, max: 1000 },
    { id: "exponencial", etiqueta: tr("Medias exponenciales (EMA) en vez de simples (1 = sí, 0 = no)"), defecto: 0, min: 0, max: 1 },
  ],
  patrones: [
    { id: "doji", etiqueta: tr("Marcar también los doji (1 = sí, 0 = no)"), defecto: 0, min: 0, max: 1 },
    { id: "texto", etiqueta: tr("Nombre del patrón junto a la flecha (1 = sí, 0 = no)"), defecto: 1, min: 0, max: 1 },
  ],
  divergencias: [
    periodo(14, tr("Longitud del RSI")),
    { id: "lado", etiqueta: tr("Velas a cada lado del pivote"), defecto: 5, min: 2, max: 30 },
    { id: "distancia", etiqueta: tr("Distancia máxima entre pivotes"), defecto: 60, min: 5, max: 300 },
    { id: "sobrecompra", etiqueta: tr("Nivel de sobrecompra"), defecto: 70, min: 50, max: 100 },
    { id: "sobreventa", etiqueta: tr("Nivel de sobreventa"), defecto: 30, min: 0, max: 50 },
  ],
};

/** Osciladores a los que se puede añadir una media de su propia línea («indicador sobre indicador»). */
export const ADMITE_MEDIA = new Set(["rsi", "cci", "mfi", "obv", "atr", "momentum", "roc", "williams", "cmf", "rs", "mansfield"]);

const PARAMETRO_MEDIA: ParametroIndicador = {
  id: "media",
  etiqueta: tr("Media (SMA) de la línea · 0 = sin media"),
  defecto: 0,
  min: 0,
  max: 500,
};
for (const tipo of ADMITE_MEDIA) PARAMETROS[tipo] = [...(PARAMETROS[tipo] ?? []), PARAMETRO_MEDIA];

/** Indicadores que se pueden calcular con velas de una temporalidad mayor que la del gráfico. */
export const ADMITE_TEMPORALIDAD = new Set([
  "sma", "ema", "hma", "dema", "tema", "vwma", "bb", "keltner", "donchian", "supertrend", "psar", "ichimoku",
  "rsi", "macd", "stoch", "stochrsi", "cci", "atr", "adx", "mfi", "williams", "momentum", "roc", "aroon", "cmf",
  "chandelier", "rvol",
]);

/** Indicadores que comparan con otro símbolo. */
export const USA_SIMBOLO = new Set(["rs", "mansfield"]);

/** Indicadores en los que se puede elegir el precio de origen (cierre, apertura, HL2…). */
export const ADMITE_FUENTE = new Set(["sma", "ema", "hma", "dema", "tema", "bb", "rsi", "macd", "momentum", "roc", "stochrsi"]);

export const FUENTES: { id: FuentePrecio; etiqueta: string }[] = [
  { id: "close", etiqueta: tr("Cierre") },
  { id: "open", etiqueta: tr("Apertura") },
  { id: "high", etiqueta: tr("Máximo") },
  { id: "low", etiqueta: tr("Mínimo") },
  { id: "hl2", etiqueta: tr("(Máx + Mín) / 2") },
  { id: "hlc3", etiqueta: tr("(Máx + Mín + Cierre) / 3") },
  { id: "ohlc4", etiqueta: tr("(A + Máx + Mín + C) / 4") },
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

const unica = (color: string, etiqueta = tr("Línea")): DefinicionLinea[] => [{ id: "linea", etiqueta, color }];
const NIVELES: DefinicionLinea = { id: "niveles", etiqueta: tr("Niveles"), color: "#787b86", grosor: 1, trazo: "dashed" };

/** Líneas que pinta cada indicador, con su estilo por defecto. El usuario puede cambiar cada una. */
export const LINEAS: Record<string, DefinicionLinea[]> = {
  sma: unica("#2962ff", "Media"),
  ema: unica("#ff9800", "Media"),
  vwap: unica("#9c27b0", "VWAP"),
  vwma: unica("#00bcd4", "VWMA"),
  bb: [
    { id: "superior", etiqueta: tr("Banda superior"), color: "#2962ff", grosor: 1, trazo: "dashed" },
    { id: "base", etiqueta: tr("Media (base)"), color: "#ff9800", grosor: 1 },
    { id: "inferior", etiqueta: tr("Banda inferior"), color: "#2962ff", grosor: 1, trazo: "dashed" },
  ],
  rsi: [{ id: "linea", etiqueta: "RSI", color: "#7e57c2" }, NIVELES],
  macd: [
    { id: "macd", etiqueta: "MACD", color: "#2962ff" },
    { id: "senal", etiqueta: tr("Señal"), color: "#ff9800" },
    { id: "histSube", etiqueta: tr("Histograma positivo"), color: "#089981", soloColor: true },
    { id: "histBaja", etiqueta: tr("Histograma negativo"), color: "#f23645", soloColor: true },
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
    { id: "alcista", etiqueta: tr("Tendencia alcista"), color: "#089981" },
    { id: "bajista", etiqueta: tr("Tendencia bajista"), color: "#f23645" },
  ],
  adx: [
    { id: "adx", etiqueta: "ADX", color: "#ff9800" },
    { id: "pdi", etiqueta: "+DI", color: "#089981", grosor: 1 },
    { id: "mdi", etiqueta: "−DI", color: "#f23645", grosor: 1 },
  ],
  psar: [
    { id: "alcista", etiqueta: tr("SAR alcista"), color: "#089981" },
    { id: "bajista", etiqueta: tr("SAR bajista"), color: "#f23645" },
  ],
  pivotes: [
    { id: "p", etiqueta: tr("Pivote (P)"), color: "#ff9800", grosor: 1 },
    { id: "r1", etiqueta: "R1", color: "#f23645", grosor: 1 },
    { id: "r2", etiqueta: "R2", color: "#f23645", grosor: 1, trazo: "dashed" },
    { id: "r3", etiqueta: "R3", color: "#f23645", grosor: 1, trazo: "dotted" },
    { id: "s1", etiqueta: "S1", color: "#089981", grosor: 1 },
    { id: "s2", etiqueta: "S2", color: "#089981", grosor: 1, trazo: "dashed" },
    { id: "s3", etiqueta: "S3", color: "#089981", grosor: 1, trazo: "dotted" },
  ],
  williams: [{ id: "linea", etiqueta: "%R", color: "#7e57c2" }, NIVELES],
  mfi: [{ id: "linea", etiqueta: "MFI", color: "#00bcd4" }, NIVELES],
  momentum: [{ id: "linea", etiqueta: tr("Momentum"), color: "#2962ff" }, { ...NIVELES, etiqueta: tr("Nivel cero") }],
  roc: [{ id: "linea", etiqueta: "ROC", color: "#2962ff" }, { ...NIVELES, etiqueta: tr("Nivel cero") }],
  keltner: [
    { id: "superior", etiqueta: tr("Banda superior"), color: "#2962ff", grosor: 1 },
    { id: "base", etiqueta: tr("Media (base)"), color: "#ff9800", grosor: 1 },
    { id: "inferior", etiqueta: tr("Banda inferior"), color: "#2962ff", grosor: 1 },
  ],
  donchian: [
    { id: "superior", etiqueta: tr("Máximo"), color: "#2962ff", grosor: 1 },
    { id: "base", etiqueta: tr("Punto medio"), color: "#ff9800", grosor: 1, trazo: "dashed" },
    { id: "inferior", etiqueta: tr("Mínimo"), color: "#2962ff", grosor: 1 },
  ],
  vprofile: [
    { id: "sube", etiqueta: tr("Volumen comprador"), color: "#089981", soloColor: true },
    { id: "baja", etiqueta: tr("Volumen vendedor"), color: "#f23645", soloColor: true },
    { id: "poc", etiqueta: tr("POC (precio con más volumen)"), color: "#ff9800", grosor: 1 },
  ],
  hma: unica("#e91e63", "Media"),
  dema: unica("#00bcd4", "Media"),
  tema: unica("#4caf50", "Media"),
  stochrsi: [
    { id: "k", etiqueta: "%K", color: "#2962ff" },
    { id: "d", etiqueta: "%D", color: "#ff9800" },
    NIVELES,
  ],
  aroon: [
    { id: "arriba", etiqueta: tr("Aroon alcista"), color: "#ff9800" },
    { id: "abajo", etiqueta: tr("Aroon bajista"), color: "#2962ff" },
  ],
  cmf: [{ id: "linea", etiqueta: "CMF", color: "#089981" }, { ...NIVELES, etiqueta: tr("Nivel cero") }],
  squeeze: [
    { id: "subeFuerte", etiqueta: tr("Momento positivo creciendo"), color: "#00e676", soloColor: true },
    { id: "subeDebil", etiqueta: tr("Momento positivo menguando"), color: "#089981", soloColor: true },
    { id: "bajaFuerte", etiqueta: tr("Momento negativo creciendo"), color: "#ff5252", soloColor: true },
    { id: "bajaDebil", etiqueta: tr("Momento negativo menguando"), color: "#b22833", soloColor: true },
    { id: "comprimido", etiqueta: tr("Compresión activa (punto)"), color: "#f23645", soloColor: true },
    { id: "libre", etiqueta: tr("Sin compresión (punto)"), color: "#9598a1", soloColor: true },
  ],
  rs: [{ id: "linea", etiqueta: tr("Fuerza relativa"), color: "#2962ff" }],
  zigzag: unica("#ff9800", "ZigZag"),
  rvol: [
    { id: "normal", etiqueta: tr("Volumen normal"), color: "#787b86", soloColor: true },
    { id: "alto", etiqueta: tr("Volumen alto"), color: "#ff9800", soloColor: true },
    { ...NIVELES, etiqueta: tr("Umbral y media (1×)") },
  ],
  linreg: [
    { id: "superior", etiqueta: tr("Banda superior"), color: "#2962ff", grosor: 1, trazo: "dashed" },
    { id: "base", etiqueta: tr("Regresión"), color: "#ff9800", grosor: 2 },
    { id: "inferior", etiqueta: tr("Banda inferior"), color: "#2962ff", grosor: 1, trazo: "dashed" },
  ],
  chandelier: [
    { id: "alcista", etiqueta: tr("Stop de largos"), color: "#089981" },
    { id: "bajista", etiqueta: tr("Stop de cortos"), color: "#f23645" },
  ],
  mansfield: [{ id: "linea", etiqueta: tr("RS Mansfield"), color: "#2962ff" }, { ...NIVELES, etiqueta: tr("Nivel cero") }],
  cruces: [
    { id: "rapida", etiqueta: tr("Media rápida"), color: "#ff9800" },
    { id: "lenta", etiqueta: tr("Media lenta"), color: "#2962ff" },
    { id: "dorado", etiqueta: tr("Cruce dorado (al alza)"), color: "#089981", soloColor: true },
    { id: "muerte", etiqueta: tr("Cruce de la muerte (a la baja)"), color: "#f23645", soloColor: true },
  ],
  patrones: [
    { id: "alcista", etiqueta: tr("Patrón alcista"), color: "#089981", soloColor: true },
    { id: "bajista", etiqueta: tr("Patrón bajista"), color: "#f23645", soloColor: true },
    { id: "neutral", etiqueta: tr("Doji"), color: "#9598a1", soloColor: true },
  ],
  divergencias: [
    { id: "linea", etiqueta: "RSI", color: "#7e57c2" },
    NIVELES,
    { id: "alcista", etiqueta: tr("Divergencia alcista"), color: "#089981" },
    { id: "bajista", etiqueta: tr("Divergencia bajista"), color: "#f23645" },
  ],
  ichimoku: [
    { id: "tenkan", etiqueta: tr("Tenkan-sen"), color: "#2962ff", grosor: 1 },
    { id: "kijun", etiqueta: tr("Kijun-sen"), color: "#b71c1c", grosor: 1 },
    { id: "spanA", etiqueta: tr("Senkou span A"), color: "#089981", grosor: 1 },
    { id: "spanB", etiqueta: tr("Senkou span B"), color: "#f23645", grosor: 1 },
    { id: "chikou", etiqueta: tr("Chikou span"), color: "#ab47bc", grosor: 1 },
  ],
};

// La media opcional de la línea («indicador sobre indicador»): se dibuja solo si su periodo es mayor que 0.
for (const tipo of ADMITE_MEDIA) {
  LINEAS[tipo] = [...(LINEAS[tipo] ?? []), { id: "media", etiqueta: tr("Media de la línea"), color: "#f7a600", grosor: 1 }];
}

export const TRAZOS_LINEA: { id: TrazoLinea; etiqueta: string }[] = [
  { id: "solid", etiqueta: tr("Continua") },
  { id: "dashed", etiqueta: tr("Discontinua") },
  { id: "dotted", etiqueta: tr("Punteada") },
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

/** Texto corto para la leyenda, p. ej. «SMA 20 cierre», «MACD 12 26 9» o «RSI 14 · media 9 · 1D». */
export function resumenIndicador(indicador: IndicadorActivo): string {
  const valores = (PARAMETROS[indicador.tipo] ?? [])
    .filter((parametro) => !parametro.id.startsWith("sobre") && parametro.id !== "media" && parametro.max !== 1)
    .map((parametro) => valorParametro(indicador, parametro.id).toLocaleString(LOCALE));
  const fuente =
    indicador.fuente && indicador.fuente !== "close"
      ? FUENTES.find((item) => item.id === indicador.fuente)?.etiqueta.toLowerCase()
      : undefined;
  const media = ADMITE_MEDIA.has(indicador.tipo) ? valorParametro(indicador, "media") : 0;
  const extras = [
    ...(fuente ? [fuente] : []),
    ...(media > 0 ? [tr("· media {0}", media)] : []),
    ...(USA_SIMBOLO.has(indicador.tipo) ? [`· vs ${indicador.simbolo?.trim() || tr("índice")}`] : []),
    ...(indicador.temporalidad && ADMITE_TEMPORALIDAD.has(indicador.tipo) ? [`· ${indicador.temporalidad}`] : []),
  ];
  return [...valores, ...extras].join(" ");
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
    vprofile: tr("Perfil vol."),
    hma: "HMA",
    dema: "DEMA",
    tema: "TEMA",
    stochrsi: tr("Stoch RSI"),
    cmf: "CMF",
    squeeze: "Squeeze",
    rs: tr("Fuerza rel."),
    mansfield: tr("RS Mansfield"),
    patrones: "Patrones",
    cruces: "Cruces",
    divergencias: "Div. RSI",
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
