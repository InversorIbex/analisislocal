import { almacen, volcar } from "@/lib/almacen";

/**
 * Idiomas de la app.
 *
 * - Los textos del código están en español y se envuelven en `tr("…")`.
 * - Cada idioma es un diccionario `texto en español → traducción` en `locales/<code>.json`.
 *   Si falta una traducción se muestra el texto en español.
 * - `{0}`, `{1}`… se sustituyen por los argumentos: `tr("Hace {0} min", 5)`.
 * - El idioma se carga antes de importar la app (ver main.tsx); cambiarlo recarga la ventana.
 */

export interface Idioma {
  code: string;
  nombre: string;
  /** Para formatear números y fechas. */
  locale: string;
  bandera: string;
}

export const IDIOMAS: Idioma[] = [
  { code: "es", nombre: "Español", locale: "es-ES", bandera: "🇪🇸" },
  { code: "en", nombre: "English", locale: "en-US", bandera: "🇬🇧" },
  { code: "pt-br", nombre: "Português (Brasil)", locale: "pt-BR", bandera: "🇧🇷" },
  { code: "tr", nombre: "Türkçe", locale: "tr-TR", bandera: "🇹🇷" },
  { code: "de", nombre: "Deutsch", locale: "de-DE", bandera: "🇩🇪" },
  { code: "fr", nombre: "Français", locale: "fr-FR", bandera: "🇫🇷" },
  { code: "it", nombre: "Italiano", locale: "it-IT", bandera: "🇮🇹" },
  { code: "ja", nombre: "日本語", locale: "ja-JP", bandera: "🇯🇵" },
  { code: "ko", nombre: "한국어", locale: "ko-KR", bandera: "🇰🇷" },
  { code: "zh", nombre: "简体中文", locale: "zh-CN", bandera: "🇨🇳" },
  { code: "id", nombre: "Bahasa Indonesia", locale: "id-ID", bandera: "🇮🇩" },
  { code: "vi", nombre: "Tiếng Việt", locale: "vi-VN", bandera: "🇻🇳" },
  { code: "hi", nombre: "हिन्दी", locale: "hi-IN", bandera: "🇮🇳" },
];

const CLAVE = "vistalocal.idioma";

/** Código del idioma activo. */
export let IDIOMA = "es";
/** Locale para `Intl` (números, fechas). Se fija antes de cargar la app. */
export let LOCALE = "es-ES";
let textos: Record<string, string> = {};

const diccionarios = import.meta.glob<{ default: Record<string, string> }>("./locales/*.json");

/** Idioma del sistema si está disponible; si no, inglés. */
function idiomaDelSistema(): string {
  const preferidos = typeof navigator === "undefined" ? [] : navigator.languages ?? [navigator.language];
  for (const preferido of preferidos) {
    const p = preferido.toLowerCase();
    if (p.startsWith("pt")) return "pt-br";
    if (p.startsWith("zh")) return "zh";
    const base = p.split("-")[0];
    if (IDIOMAS.some((i) => i.code === base)) return base;
  }
  return "en";
}

/** Carga el diccionario del idioma guardado (o el del sistema la primera vez). */
export async function cargarIdioma(): Promise<void> {
  const guardado = almacen.getItem(CLAVE);
  const code = IDIOMAS.some((i) => i.code === guardado) ? (guardado as string) : idiomaDelSistema();
  IDIOMA = code;
  LOCALE = IDIOMAS.find((i) => i.code === code)?.locale ?? "es-ES";
  if (code !== "es") {
    const cargar = diccionarios[`./locales/${code}.json`];
    try {
      if (cargar) textos = (await cargar()).default;
    } catch {
      textos = {};
    }
  }
  document.documentElement.lang = LOCALE;
}

/** Guarda el idioma y recarga la ventana para aplicarlo en toda la app. */
export async function cambiarIdioma(code: string): Promise<void> {
  almacen.setItem(CLAVE, code);
  await volcar();
  window.location.reload();
}

/** Traduce un texto escrito en español. */
export function tr(texto: string, ...args: unknown[]): string {
  const traducido = textos[texto] || texto;
  return args.length ? traducido.replace(/\{(\d+)\}/g, (_, i: string) => String(args[Number(i)] ?? "")) : traducido;
}
