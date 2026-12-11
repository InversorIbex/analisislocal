import { IDIOMA, tr } from "@/i18n";

/**
 * Frase del día: 365 citas de grandes inversores, refranes de bolsa y frases
 * motivadoras, una por cada día del año.
 *
 * - `frases/es.json` es la lista maestra: `[texto, autor]` en el orden de los días.
 * - `frases/<idioma>.json` tiene solo los textos traducidos, en el mismo orden.
 * - El autor se pasa por `tr()`: los nombres propios se quedan igual y los
 *   «Proverbio …» se traducen con los diccionarios de la app.
 */
export interface Frase {
  texto: string;
  autor: string;
}

const archivos = import.meta.glob<{ default: unknown }>("./frases/*.json");

/** Día del año empezando en 0 (1 de enero = 0). */
export function diaDelAno(fecha: Date): number {
  const inicio = new Date(fecha.getFullYear(), 0, 1);
  const hoy = new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate());
  return Math.round((hoy.getTime() - inicio.getTime()) / 86_400_000);
}

export async function fraseDelDia(fecha = new Date()): Promise<Frase | null> {
  return frase(diaDelAno(fecha));
}

/** Número de frases de la lista (365). */
export const TOTAL_FRASES = 365;

/** Frase número `numero` (se da la vuelta si pasa del total). */
export async function frase(numero: number): Promise<Frase | null> {
  try {
    const maestra = (await archivos["./frases/es.json"]?.())?.default as [string, string][] | undefined;
    if (!maestra?.length) return null;
    const indice = ((numero % maestra.length) + maestra.length) % maestra.length;
    const [original, autor] = maestra[indice] ?? ["", ""];
    let texto = original;
    const cargar = IDIOMA !== "es" ? archivos[`./frases/${IDIOMA}.json`] : undefined;
    if (cargar) {
      const lista = (await cargar()).default as string[];
      texto = lista[indice] || original;
    }
    return texto ? { texto, autor: tr(autor) } : null;
  } catch {
    return null;
  }
}
