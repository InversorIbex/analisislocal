import type { HerramientaId } from "@/types/chart";

export interface DefinicionHerramienta {
  id: HerramientaId;
  nombre: string;
  atajo?: string;
}

export interface GrupoDibujo {
  id: string;
  nombre: string;
  herramientas: DefinicionHerramienta[];
}

export const HERRAMIENTAS_CURSOR: DefinicionHerramienta[] = [
  { id: "crosshair", nombre: "Cruz" },
  { id: "cursor", nombre: "Puntero" },
];

export const GRUPOS_DIBUJO: GrupoDibujo[] = [
  {
    id: "tendencia",
    nombre: "Líneas de tendencia",
    herramientas: [
      { id: "trendline", nombre: "Línea de tendencia", atajo: "Alt+T" },
      { id: "extended", nombre: "Línea extendida" },
      { id: "ray", nombre: "Rayo" },
      { id: "info-line", nombre: "Línea de información" },
      { id: "horizontal", nombre: "Línea horizontal", atajo: "Alt+H" },
      { id: "horizontal-ray", nombre: "Rayo horizontal" },
      { id: "vertical", nombre: "Línea vertical", atajo: "Alt+V" },
      { id: "crossline", nombre: "Cruz de precio y tiempo" },
      { id: "channel", nombre: "Canal paralelo" },
      { id: "pitchfork", nombre: "Horquilla de Andrews" },
    ],
  },
  {
    id: "fibonacci",
    nombre: "Gann y Fibonacci",
    herramientas: [
      { id: "fib-retracement", nombre: "Retroceso de Fibonacci", atajo: "Alt+F" },
      { id: "fib-extension", nombre: "Extensión de Fibonacci" },
      { id: "fib-channel", nombre: "Canal de Fibonacci" },
      { id: "fib-timezone", nombre: "Zonas temporales de Fibonacci" },
      { id: "gann-fan", nombre: "Abanico de Gann" },
    ],
  },
  {
    id: "patrones",
    nombre: "Patrones",
    herramientas: [
      { id: "xabcd", nombre: "Patrón XABCD (armónico)" },
      { id: "abcd", nombre: "Patrón ABCD" },
      { id: "head-shoulders", nombre: "Hombro-cabeza-hombro" },
      { id: "elliott", nombre: "Onda de impulso de Elliott (12345)" },
    ],
  },
  {
    id: "formas",
    nombre: "Formas",
    herramientas: [
      { id: "rectangle", nombre: "Rectángulo" },
      { id: "triangle", nombre: "Triángulo" },
      { id: "ellipse", nombre: "Elipse" },
      { id: "circle", nombre: "Círculo" },
      { id: "arrow", nombre: "Flecha" },
    ],
  },
  {
    id: "anotacion",
    nombre: "Anotaciones",
    herramientas: [
      { id: "text", nombre: "Texto" },
      { id: "note", nombre: "Nota" },
      { id: "price-label", nombre: "Etiqueta de precio" },
      { id: "arrow-up", nombre: "Flecha arriba" },
      { id: "arrow-down", nombre: "Flecha abajo" },
      { id: "flag", nombre: "Bandera" },
    ],
  },
  {
    id: "posicion",
    nombre: "Posiciones",
    herramientas: [
      { id: "long", nombre: "Posición larga" },
      { id: "short", nombre: "Posición corta" },
    ],
  },
  {
    id: "medicion",
    nombre: "Medición",
    herramientas: [
      { id: "measure", nombre: "Medidor de precio y tiempo" },
      { id: "price-range", nombre: "Rango de precio" },
      { id: "date-range", nombre: "Rango de fechas" },
      { id: "date-price-range", nombre: "Rango de fechas y precio" },
    ],
  },
];

const NOMBRES = new Map<HerramientaId, string>(
  [...HERRAMIENTAS_CURSOR, ...GRUPOS_DIBUJO.flatMap((grupo) => grupo.herramientas)].map((herramienta) => [
    herramienta.id,
    herramienta.nombre,
  ]),
);

export function nombreHerramienta(id: HerramientaId): string {
  return NOMBRES.get(id) ?? id;
}

export const ATAJOS_HERRAMIENTA: Partial<Record<string, HerramientaId>> = {
  t: "trendline",
  h: "horizontal",
  v: "vertical",
  f: "fib-retracement",
};
