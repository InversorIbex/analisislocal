import type { HerramientaId } from "@/types/chart";

import { tr } from "@/i18n";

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
  { id: "crosshair", nombre: tr("Cruz") },
  { id: "cursor", nombre: tr("Puntero") },
];

/** Herramientas sueltas de la parte baja de la barra (regla y lupa), como en TradingView. */
export const HERRAMIENTA_MEDIR: DefinicionHerramienta = { id: "measure", nombre: tr("Medir") };
export const HERRAMIENTA_ZOOM: DefinicionHerramienta = { id: "zoom", nombre: tr("Ampliar: arrastra un rectángulo") };

export const GRUPOS_DIBUJO: GrupoDibujo[] = [
  grupo("tendencia", tr("Líneas"), [
    {
      nombre: tr("Líneas"),
      herramientas: [
        { id: "trendline", nombre: tr("Línea de tendencia"), atajo: "Alt+T" },
        { id: "ray", nombre: tr("Rayo") },
        { id: "info-line", nombre: tr("Línea de información") },
        { id: "extended", nombre: tr("Línea extendida") },
        { id: "trend-angle", nombre: tr("Ángulo de tendencia") },
        { id: "horizontal", nombre: tr("Línea horizontal"), atajo: "Alt+H" },
        { id: "horizontal-ray", nombre: tr("Rayo horizontal") },
        { id: "vertical", nombre: tr("Línea vertical"), atajo: "Alt+V" },
        { id: "crossline", nombre: tr("Cruz de precio y tiempo") },
      ],
    },
    {
      nombre: tr("Canales"),
      herramientas: [
        { id: "channel", nombre: tr("Canal paralelo") },
        { id: "regression", nombre: tr("Tendencia de regresión") },
        { id: "flat-top-bottom", nombre: tr("Techo/suelo plano") },
        { id: "disjoint-channel", nombre: tr("Canal disjunto") },
      ],
    },
    {
      nombre: tr("Horquillas"),
      herramientas: [
        { id: "pitchfork", nombre: tr("Horquilla de Andrews") },
        { id: "schiff-pitchfork", nombre: tr("Horquilla de Schiff") },
        { id: "modified-schiff", nombre: tr("Horquilla de Schiff modificada") },
      ],
    },
  ]),
  grupo("fibonacci", tr("Gann y Fibonacci"), [
    {
      nombre: tr("Fibonacci"),
      herramientas: [
        { id: "fib-retracement", nombre: tr("Retroceso de Fibonacci"), atajo: "Alt+F" },
        { id: "fib-extension", nombre: tr("Extensión de Fibonacci") },
        { id: "fib-channel", nombre: tr("Canal de Fibonacci") },
        { id: "fib-timezone", nombre: tr("Zonas temporales de Fibonacci") },
        { id: "fib-fan", nombre: tr("Abanico de resistencia de Fibonacci") },
        { id: "fib-circles", nombre: tr("Círculos de Fibonacci") },
        { id: "fib-arcs", nombre: tr("Arcos de Fibonacci") },
      ],
    },
    {
      nombre: tr("Gann"),
      herramientas: [
        { id: "gann-box", nombre: tr("Caja de Gann") },
        { id: "gann-fan", nombre: tr("Abanico de Gann") },
      ],
    },
  ]),
  grupo("patrones", tr("Patrones"), [
    {
      nombre: tr("Patrones de gráfico"),
      herramientas: [
        { id: "xabcd", nombre: tr("Patrón XABCD (armónico)") },
        { id: "cypher", nombre: tr("Patrón Cypher") },
        { id: "head-shoulders", nombre: tr("Hombro-cabeza-hombro") },
        { id: "abcd", nombre: tr("Patrón ABCD") },
        { id: "triangle-pattern", nombre: tr("Patrón triángulo") },
        { id: "three-drives", nombre: tr("Patrón de tres impulsos") },
      ],
    },
    {
      nombre: tr("Ondas de Elliott"),
      herramientas: [
        { id: "elliott", nombre: tr("Onda de impulso (12345)") },
        { id: "elliott-correction", nombre: tr("Onda correctiva (ABC)") },
        { id: "elliott-triangle", nombre: tr("Onda triangular (ABCDE)") },
        { id: "elliott-combo", nombre: tr("Combinación doble (WXY)") },
      ],
    },
  ]),
  grupo("prevision", tr("Previsión y medición"), [
    {
      nombre: tr("Previsión"),
      herramientas: [
        { id: "long", nombre: tr("Posición larga") },
        { id: "short", nombre: tr("Posición corta") },
      ],
    },
    {
      nombre: tr("Volumen"),
      herramientas: [
        { id: "anchored-vwap", nombre: tr("VWAP anclado") },
        { id: "fixed-volume-profile", nombre: tr("Perfil de volumen de rango fijo") },
      ],
    },
    {
      nombre: tr("Medición"),
      herramientas: [
        { id: "price-range", nombre: tr("Rango de precio") },
        { id: "date-range", nombre: tr("Rango de fechas") },
        { id: "date-price-range", nombre: tr("Rango de fechas y precio") },
      ],
    },
  ]),
  grupo("formas", tr("Formas geométricas"), [
    {
      nombre: tr("Pinceles"),
      herramientas: [
        { id: "brush", nombre: tr("Pincel") },
        { id: "highlighter", nombre: tr("Rotulador") },
      ],
    },
    {
      nombre: tr("Flechas"),
      herramientas: [
        { id: "arrow-marker", nombre: tr("Marcador de flecha") },
        { id: "arrow", nombre: tr("Flecha") },
        { id: "arrow-up", nombre: tr("Marca de flecha arriba") },
        { id: "arrow-down", nombre: tr("Marca de flecha abajo") },
      ],
    },
    {
      nombre: tr("Formas"),
      herramientas: [
        { id: "rectangle", nombre: tr("Rectángulo") },
        { id: "rotated-rectangle", nombre: tr("Rectángulo girado") },
        { id: "path", nombre: tr("Trayecto (doble clic para terminar)") },
        { id: "circle", nombre: tr("Círculo") },
        { id: "ellipse", nombre: tr("Elipse") },
        { id: "polyline", nombre: tr("Polilínea (doble clic para terminar)") },
        { id: "triangle", nombre: tr("Triángulo") },
        { id: "arc", nombre: tr("Arco") },
        { id: "curve", nombre: tr("Curva") },
        { id: "double-curve", nombre: tr("Curva doble") },
      ],
    },
  ]),
  grupo("anotacion", tr("Anotaciones"), [
    {
      nombre: tr("Texto"),
      herramientas: [
        { id: "text", nombre: tr("Texto") },
        { id: "note", nombre: tr("Nota") },
        { id: "callout", nombre: tr("Globo de texto") },
        { id: "price-label", nombre: tr("Etiqueta de precio") },
        { id: "flag", nombre: tr("Bandera") },
      ],
    },
  ]),
  grupo("iconos", tr("Iconos"), [
    {
      nombre: tr("Iconos"),
      herramientas: [
        { id: "icon-heart", nombre: tr("Corazón") },
        { id: "icon-star", nombre: tr("Estrella") },
        { id: "icon-check", nombre: tr("Visto bueno") },
        { id: "icon-cross", nombre: tr("Aspa") },
        { id: "icon-thumb-up", nombre: tr("Pulgar arriba") },
        { id: "icon-thumb-down", nombre: tr("Pulgar abajo") },
        { id: "icon-fire", nombre: tr("Fuego") },
        { id: "icon-rocket", nombre: tr("Cohete") },
        { id: "icon-bell", nombre: tr("Campana") },
        { id: "icon-warning", nombre: tr("Atención") },
        { id: "icon-money", nombre: tr("Dinero") },
        { id: "icon-target", nombre: tr("Diana") },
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
