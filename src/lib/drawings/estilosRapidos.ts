import { useSyncExternalStore } from "react";
import { almacen } from "@/lib/almacen";
import type { Dibujo, EstiloDibujo } from "@/types/drawing";

/**
 * Estilos rápidos de la barra flotante: hasta 6 combinaciones de color,
 * grosor, trazo y flechas que se aplican a cualquier dibujo con un clic.
 */
export interface EstiloRapido {
  id: string;
  estilo: EstiloDibujo;
  flechaInicio?: boolean;
  flechaFin?: boolean;
  flechaEstilo?: Dibujo["flechaEstilo"];
}

export const MAX_ESTILOS_RAPIDOS = 6;
const CLAVE = "vistalocal.estilos.rapidos.v1";
const oyentes = new Set<() => void>();

function leer(): EstiloRapido[] {
  try {
    const datos = JSON.parse(almacen.getItem(CLAVE) ?? "[]") as unknown;
    return Array.isArray(datos) ? (datos as EstiloRapido[]).filter((item) => item && item.estilo) : [];
  } catch {
    return [];
  }
}

let lista = leer();

function guardar(nueva: EstiloRapido[]) {
  lista = nueva;
  almacen.setItem(CLAVE, JSON.stringify(nueva));
  for (const aviso of oyentes) aviso();
}

export function useEstilosRapidos(): EstiloRapido[] {
  return useSyncExternalStore(
    (aviso) => {
      oyentes.add(aviso);
      return () => oyentes.delete(aviso);
    },
    () => lista,
    () => lista,
  );
}

/** Guarda el estilo del dibujo (si ya hay 6, sustituye al más antiguo). */
export function guardarEstiloRapido(dibujo: Dibujo) {
  const nuevo: EstiloRapido = {
    id: crypto.randomUUID(),
    estilo: { ...dibujo.estilo },
    flechaInicio: dibujo.flechaInicio,
    flechaFin: dibujo.flechaFin,
    flechaEstilo: dibujo.flechaEstilo,
  };
  guardar([...lista, nuevo].slice(-MAX_ESTILOS_RAPIDOS));
}

export function borrarEstiloRapido(id: string) {
  guardar(lista.filter((item) => item.id !== id));
}

/** Cambios que aplica un estilo rápido a un dibujo (las flechas, solo si las guardó). */
export function cambiosDeEstilo(rapido: EstiloRapido): Partial<Dibujo> {
  const cambios: Partial<Dibujo> = { estilo: { ...rapido.estilo } };
  if (rapido.flechaInicio !== undefined) cambios.flechaInicio = rapido.flechaInicio;
  if (rapido.flechaFin !== undefined) cambios.flechaFin = rapido.flechaFin;
  if (rapido.flechaEstilo !== undefined) cambios.flechaEstilo = rapido.flechaEstilo;
  return cambios;
}
