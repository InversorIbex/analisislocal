import type { HerramientaId } from "@/types/chart";

export interface DefinicionHerramienta {
  id: HerramientaId;
  nombre: string;
  atajo?: string;
}

export interface SeccionDibujo {
  nombre: string;
  herramientas: DefinicionHerramienta[];
}

export interface GrupoDibujo {
  id: string;
  nombre: string;
  /** Apartados del desplegable (como «Pinceles», «Flechas», «Formas» en TradingView). */
  secciones: SeccionDibujo[];
  /** Todas las herramientas del grupo, en orden. */
  herramientas: DefinicionHerramienta[];
}

function grupo(id: string, nombre: string, secciones: SeccionDibujo[]): GrupoDibujo {
  return { id, nombre, secciones, herramientas: secciones.flatMap((seccion) => seccion.herramientas) };
}

export const HERRAMIENTAS_CURSOR: DefinicionHerramienta[] = [
  { id: "crosshair", nombre: "Cruz" },
  { id: "cursor", nombre: "Puntero" },
];

/** Herramientas sueltas de la parte baja de la barra (regla y lupa), como en TradingView. */
export const HERRAMIENTA_MEDIR: DefinicionHerramienta = { id: "measure", nombre: "Medir" };
export const HERRAMIENTA_ZOOM: DefinicionHerramienta = { id: "zoom", nombre: "Ampliar: arrastra un rectángulo" };

export const GRUPOS_DIBUJO: GrupoDibujo[] = [
  grupo("tendencia", "Líneas", [
    {
      nombre: "Líneas",
      herramientas: [
        { id: "trendline", nombre: "Línea de tendencia", atajo: "Alt+T" },
        { id: "ray", nombre: "Rayo" },
        { id: "info-line", nombre: "Línea de información" },
        { id: "extended", nombre: "Línea extendida" },
        { id: "trend-angle", nombre: "Ángulo de tendencia" },
        { id: "horizontal", nombre: "Línea horizontal", atajo: "Alt+H" },
        { id: "horizontal-ray", nombre: "Rayo horizontal" },
        { id: "vertical", nombre: "Línea vertical", atajo: "Alt+V" },
        { id: "crossline", nombre: "Cruz de precio y tiempo" },
      ],
    },
    {
      nombre: "Canales",
      herramientas: [
        { id: "channel", nombre: "Canal paralelo" },
        { id: "regression", nombre: "Tendencia de regresión" },
        { id: "flat-top-bottom", nombre: "Techo/suelo plano" },
        { id: "disjoint-channel", nombre: "Canal disjunto" },
      ],
    },
    {
      nombre: "Horquillas",
      herramientas: [
        { id: "pitchfork", nombre: "Horquilla de Andrews" },
        { id: "schiff-pitchfork", nombre: "Horquilla de Schiff" },
        { id: "modified-schiff", nombre: "Horquilla de Schiff modificada" },
      ],
    },
  ]),
  grupo("fibonacci", "Gann y Fibonacci", [
    {
      nombre: "Fibonacci",
      herramientas: [
        { id: "fib-retracement", nombre: "Retroceso de Fibonacci", atajo: "Alt+F" },
        { id: "fib-extension", nombre: "Extensión de Fibonacci" },
        { id: "fib-channel", nombre: "Canal de Fibonacci" },
        { id: "fib-timezone", nombre: "Zonas temporales de Fibonacci" },
        { id: "fib-fan", nombre: "Abanico de resistencia de Fibonacci" },
        { id: "fib-circles", nombre: "Círculos de Fibonacci" },
        { id: "fib-arcs", nombre: "Arcos de Fibonacci" },
      ],
    },
    {
      nombre: "Gann",
      herramientas: [
        { id: "gann-box", nombre: "Caja de Gann" },
        { id: "gann-fan", nombre: "Abanico de Gann" },
      ],
    },
  ]),
  grupo("patrones", "Patrones", [
    {
      nombre: "Patrones de gráfico",
      herramientas: [
        { id: "xabcd", nombre: "Patrón XABCD (armónico)" },
        { id: "cypher", nombre: "Patrón Cypher" },
        { id: "head-shoulders", nombre: "Hombro-cabeza-hombro" },
        { id: "abcd", nombre: "Patrón ABCD" },
        { id: "triangle-pattern", nombre: "Patrón triángulo" },
        { id: "three-drives", nombre: "Patrón de tres impulsos" },
      ],
    },
    {
      nombre: "Ondas de Elliott",
      herramientas: [
        { id: "elliott", nombre: "Onda de impulso (12345)" },
        { id: "elliott-correction", nombre: "Onda correctiva (ABC)" },
        { id: "elliott-triangle", nombre: "Onda triangular (ABCDE)" },
        { id: "elliott-combo", nombre: "Combinación doble (WXY)" },
      ],
    },
  ]),
  grupo("prevision", "Previsión y medición", [
    {
      nombre: "Previsión",
      herramientas: [
        { id: "long", nombre: "Posición larga" },
        { id: "short", nombre: "Posición corta" },
      ],
    },
    {
      nombre: "Medición",
      herramientas: [
        { id: "price-range", nombre: "Rango de precio" },
        { id: "date-range", nombre: "Rango de fechas" },
        { id: "date-price-range", nombre: "Rango de fechas y precio" },
      ],
    },
  ]),
  grupo("formas", "Formas geométricas", [
    {
      nombre: "Pinceles",
      herramientas: [
        { id: "brush", nombre: "Pincel" },
        { id: "highlighter", nombre: "Rotulador" },
      ],
    },
    {
      nombre: "Flechas",
      herramientas: [
        { id: "arrow-marker", nombre: "Marcador de flecha" },
        { id: "arrow", nombre: "Flecha" },
        { id: "arrow-up", nombre: "Marca de flecha arriba" },
        { id: "arrow-down", nombre: "Marca de flecha abajo" },
      ],
    },
    {
      nombre: "Formas",
      herramientas: [
        { id: "rectangle", nombre: "Rectángulo" },
        { id: "rotated-rectangle", nombre: "Rectángulo girado" },
        { id: "path", nombre: "Trayecto (doble clic para terminar)" },
        { id: "circle", nombre: "Círculo" },
        { id: "ellipse", nombre: "Elipse" },
        { id: "polyline", nombre: "Polilínea (doble clic para terminar)" },
        { id: "triangle", nombre: "Triángulo" },
        { id: "arc", nombre: "Arco" },
        { id: "curve", nombre: "Curva" },
        { id: "double-curve", nombre: "Curva doble" },
      ],
    },
  ]),
  grupo("anotacion", "Anotaciones", [
    {
      nombre: "Texto",
      herramientas: [
        { id: "text", nombre: "Texto" },
        { id: "note", nombre: "Nota" },
        { id: "callout", nombre: "Globo de texto" },
        { id: "price-label", nombre: "Etiqueta de precio" },
        { id: "flag", nombre: "Bandera" },
      ],
    },
  ]),
  grupo("iconos", "Iconos", [
    {
      nombre: "Iconos",
      herramientas: [
        { id: "icon-heart", nombre: "Corazón" },
        { id: "icon-star", nombre: "Estrella" },
        { id: "icon-check", nombre: "Visto bueno" },
        { id: "icon-cross", nombre: "Aspa" },
        { id: "icon-thumb-up", nombre: "Pulgar arriba" },
        { id: "icon-thumb-down", nombre: "Pulgar abajo" },
        { id: "icon-fire", nombre: "Fuego" },
        { id: "icon-rocket", nombre: "Cohete" },
        { id: "icon-bell", nombre: "Campana" },
        { id: "icon-warning", nombre: "Atención" },
        { id: "icon-money", nombre: "Dinero" },
        { id: "icon-target", nombre: "Diana" },
      ],
    },
  ]),
];

/** Carácter que se pinta para cada icono. */
export const GLIFOS_ICONO: Partial<Record<HerramientaId, string>> = {
  "icon-heart": "❤️",
  "icon-star": "⭐",
  "icon-check": "✅",
  "icon-cross": "❌",
  "icon-thumb-up": "👍",
  "icon-thumb-down": "👎",
  "icon-fire": "🔥",
  "icon-rocket": "🚀",
  "icon-bell": "🔔",
  "icon-warning": "⚠️",
  "icon-money": "💰",
  "icon-target": "🎯",
};

const NOMBRES = new Map<HerramientaId, string>(
  [
    ...HERRAMIENTAS_CURSOR,
    HERRAMIENTA_MEDIR,
    HERRAMIENTA_ZOOM,
    ...GRUPOS_DIBUJO.flatMap((grupo) => grupo.herramientas),
  ].map((herramienta) => [herramienta.id, herramienta.nombre]),
);
NOMBRES.set("measure", "Medidor de precio y tiempo");

export function nombreHerramienta(id: HerramientaId): string {
  return NOMBRES.get(id) ?? id;
}

export const ATAJOS_HERRAMIENTA: Partial<Record<string, HerramientaId>> = {
  t: "trendline",
  h: "horizontal",
  v: "vertical",
  f: "fib-retracement",
};
