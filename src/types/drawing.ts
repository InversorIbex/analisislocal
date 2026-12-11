import type { HerramientaId } from "@/types/chart";

export type EstiloLinea = "solid" | "dashed" | "dotted";

export interface PuntoDibujo {
  time: number;
  price: number;
}

export interface EstiloDibujo {
  color: string;
  grosor: number;
  estilo: EstiloLinea;
  opacidad: number;
}

/** Nivel de Fibonacci (o de otra herramienta con niveles) editable por el usuario. */
export interface NivelDibujo {
  valor: number;
  visible: boolean;
  color?: string;
}

/** Opciones de la ventana «Propiedades» de un dibujo. Todas son opcionales. */
export interface OpcionesDibujo {
  /** Prolongar la línea (o los niveles) hasta el borde izquierdo / derecho. */
  extenderIzquierda?: boolean;
  extenderDerecha?: boolean;
  /** Etiquetas de precio en los extremos. */
  mostrarPrecios?: boolean;
  /** Globo con variación, %, velas y ángulo (líneas de tendencia). */
  mostrarInfo?: boolean;
  /** Relleno de las formas: color y opacidad (0–100). */
  relleno?: { color: string; opacidad: number };
  /** Tamaño de letra de textos y notas (px). */
  tamTexto?: number;
  /** Niveles de Fibonacci y similares. */
  niveles?: NivelDibujo[];
  /** Punta de flecha (del color de la línea) en el primer / segundo extremo. */
  flechaInicio?: boolean;
  flechaFin?: boolean;
  /** Forma de las puntas: rellena (por defecto) o abierta (en «V»). */
  flechaEstilo?: "rellena" | "abierta";
  /** Tamaño de los iconos (px). */
  tamIcono?: number;
  /** Pintar el icono con el color del dibujo en vez de con los colores del emoji. */
  iconoColor?: boolean;
}

export interface Dibujo extends OpcionesDibujo {
  id: string;
  tipo: HerramientaId;
  puntos: PuntoDibujo[];
  texto?: string;
  estilo: EstiloDibujo;
  bloqueado: boolean;
  /** Polilínea cerrada (se terminó pulsando sobre su primer punto). */
  cerrado?: boolean;
  /** Oculto desde el árbol de objetos (sigue guardado, pero no se pinta). */
  oculto?: boolean;
}

/**
 * Paleta de dibujos al estilo TradingView: 10 tonos (rojo → rosa) en tres
 * intensidades, más una fila de grises. Se muestra en una rejilla de 10 columnas.
 */
export const COLORES_DIBUJO = [
  // Grises
  "#ffffff", "#d1d4dc", "#b2b5be", "#9598a1", "#787b86", "#5d606b", "#434651", "#2a2e39", "#131722", "#000000",
  // Claros
  "#faa1a4", "#ffcc80", "#fff59d", "#a5d6a7", "#70ccbd", "#80deea", "#90bff9", "#b39ddb", "#ce93d8", "#f48fb1",
  // Intensos
  "#f23645", "#ff9800", "#ffeb3b", "#4caf50", "#089981", "#00bcd4", "#2962ff", "#673ab7", "#9c27b0", "#e91e63",
  // Oscuros
  "#b22833", "#e65100", "#f9a825", "#1b5e20", "#056656", "#00838f", "#1848cc", "#311b92", "#6a1b9a", "#880e4f",
] as const;
