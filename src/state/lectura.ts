import { useSyncExternalStore } from "react";

export interface ComparacionLectura {
  ticker: string;
  color: string;
  cambioPct: number;
}

export interface LecturaVista {
  firma: string;
  tiempoTexto: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  cambio: number;
  cambioPct: number;
  comparaciones: ComparacionLectura[];
}

export const LECTURA_VACIA: LecturaVista = {
  firma: "",
  tiempoTexto: "—",
  open: 0,
  high: 0,
  low: 0,
  close: 0,
  volume: 0,
  cambio: 0,
  cambioPct: 0,
  comparaciones: [],
};

let actual = LECTURA_VACIA;
const oyentes = new Set<() => void>();

export function publicarLectura(siguiente: LecturaVista) {
  if (siguiente.firma === actual.firma) return;
  actual = siguiente;
  oyentes.forEach((oyente) => oyente());
}

function suscribir(oyente: () => void) {
  oyentes.add(oyente);
  return () => oyentes.delete(oyente);
}

function obtener() {
  return actual;
}

export function useLectura() {
  return useSyncExternalStore(suscribir, obtener, obtener);
}
