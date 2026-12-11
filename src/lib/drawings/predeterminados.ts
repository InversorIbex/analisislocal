import { almacen } from "@/lib/almacen";
import type { HerramientaId } from "@/types/chart";
import type { Dibujo, EstiloDibujo, OpcionesDibujo } from "@/types/drawing";

/**
 * Estilo predeterminado de cada herramienta («Guardar como predeterminado» en
 * Propiedades): los dibujos nuevos de ese tipo salen ya con tu color, grosor,
 * relleno, niveles…
 */
const CLAVE = "vistalocal.estilos.v1";

export type Predeterminado = { estilo?: EstiloDibujo } & OpcionesDibujo;

function leer(): Partial<Record<HerramientaId, Predeterminado>> {
  try {
    const datos = JSON.parse(almacen.getItem(CLAVE) ?? "{}") as unknown;
    return datos && typeof datos === "object" ? (datos as Partial<Record<HerramientaId, Predeterminado>>) : {};
  } catch {
    return {};
  }
}

export function predeterminado(tipo: HerramientaId): Predeterminado | undefined {
  return leer()[tipo];
}

const OPCIONES: (keyof OpcionesDibujo)[] = [
  "extenderIzquierda",
  "extenderDerecha",
  "mostrarPrecios",
  "mostrarInfo",
  "relleno",
  "tamTexto",
  "niveles",
  "flechaInicio",
  "flechaFin",
  "flechaEstilo",
  "tamIcono",
  "iconoColor",
];

export function guardarPredeterminado(dibujo: Dibujo): void {
  const mapa = leer();
  const plantilla: Predeterminado = { estilo: { ...dibujo.estilo } };
  for (const clave of OPCIONES) {
    if (dibujo[clave] !== undefined) (plantilla as Record<string, unknown>)[clave] = dibujo[clave];
  }
  mapa[dibujo.tipo] = plantilla;
  almacen.setItem(CLAVE, JSON.stringify(mapa));
}

export function borrarPredeterminado(tipo: HerramientaId): void {
  const mapa = leer();
  delete mapa[tipo];
  almacen.setItem(CLAVE, JSON.stringify(mapa));
}
