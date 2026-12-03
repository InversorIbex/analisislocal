import { useSyncExternalStore } from "react";
import { almacen } from "@/lib/almacen";
import type { HerramientaId } from "@/types/chart";

/** Herramientas de dibujo favoritas (barra flotante) y la posición de esa barra. */
const CLAVE = "vistalocal.herramientas.favoritas";
const CLAVE_POSICION = "vistalocal.herramientas.favoritas.posicion";

function leer(): HerramientaId[] {
  try {
    const lista = JSON.parse(almacen.getItem(CLAVE) ?? "[]") as unknown;
    return Array.isArray(lista) ? (lista.filter((item) => typeof item === "string") as HerramientaId[]) : [];
  } catch {
    return [];
  }
}

function leerPosicion(): { x: number; y: number } | null {
  try {
    const pos = JSON.parse(almacen.getItem(CLAVE_POSICION) ?? "null") as { x?: number; y?: number } | null;
    return pos && typeof pos.x === "number" && typeof pos.y === "number" ? { x: pos.x, y: pos.y } : null;
  } catch {
    return null;
  }
}

let favoritas = leer();
let posicion = leerPosicion();
const oyentes = new Set<() => void>();
const avisar = () => {
  for (const aviso of oyentes) aviso();
};
const suscribir = (aviso: () => void) => {
  oyentes.add(aviso);
  return () => {
    oyentes.delete(aviso);
  };
};

export function useFavoritas(): HerramientaId[] {
  return useSyncExternalStore(suscribir, () => favoritas, () => favoritas);
}

export function usePosicionFavoritas(): { x: number; y: number } | null {
  return useSyncExternalStore(suscribir, () => posicion, () => posicion);
}

export function alternarFavorita(id: HerramientaId) {
  favoritas = favoritas.includes(id) ? favoritas.filter((item) => item !== id) : [...favoritas, id];
  almacen.setItem(CLAVE, JSON.stringify(favoritas));
  avisar();
}

export function fijarPosicionFavoritas(siguiente: { x: number; y: number }) {
  posicion = siguiente;
  almacen.setItem(CLAVE_POSICION, JSON.stringify(siguiente));
  avisar();
}
