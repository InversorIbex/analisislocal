import { useSyncExternalStore } from "react";
import { almacen } from "@/lib/almacen";
import type { IndicadorActivo } from "@/types/chart";

/** Plantillas de indicadores: conjuntos con nombre («Mi set de swing», «Intradía»…). */
export interface PlantillaIndicadores {
  id: string;
  nombre: string;
  indicadores: IndicadorActivo[];
}

const CLAVE = "vistalocal.plantillas.v1";

function leer(): PlantillaIndicadores[] {
  try {
    const lista = JSON.parse(almacen.getItem(CLAVE) ?? "[]") as unknown;
    if (!Array.isArray(lista)) return [];
    return lista.filter(
      (item): item is PlantillaIndicadores =>
        !!item && typeof item.id === "string" && typeof item.nombre === "string" && Array.isArray(item.indicadores),
    );
  } catch {
    return [];
  }
}

let plantillas = leer();
const oyentes = new Set<() => void>();

function fijar(siguiente: PlantillaIndicadores[]) {
  plantillas = siguiente;
  almacen.setItem(CLAVE, JSON.stringify(plantillas));
  for (const aviso of oyentes) aviso();
}

export function usePlantillas(): PlantillaIndicadores[] {
  return useSyncExternalStore(
    (aviso) => {
      oyentes.add(aviso);
      return () => oyentes.delete(aviso);
    },
    () => plantillas,
    () => plantillas,
  );
}

/** Guarda los indicadores; si ya existe una plantilla con ese nombre, la sustituye. */
export function guardarPlantilla(nombre: string, indicadores: IndicadorActivo[]) {
  const limpio = nombre.trim();
  if (!limpio) return;
  const existente = plantillas.find((item) => item.nombre.toLowerCase() === limpio.toLowerCase());
  const nueva: PlantillaIndicadores = {
    id: existente?.id ?? crypto.randomUUID(),
    nombre: limpio,
    indicadores: indicadores.map((item) => ({ ...item, estilos: { ...item.estilos }, params: { ...item.params } })),
  };
  fijar(existente ? plantillas.map((item) => (item.id === existente.id ? nueva : item)) : [...plantillas, nueva]);
}

export function borrarPlantilla(id: string) {
  fijar(plantillas.filter((item) => item.id !== id));
}

/** Copia de los indicadores de la plantilla con identificadores nuevos. */
export function indicadoresDe(plantilla: PlantillaIndicadores): IndicadorActivo[] {
  return plantilla.indicadores.map((item) => ({ ...item, uid: crypto.randomUUID() }));
}
