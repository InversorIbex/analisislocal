import { useSyncExternalStore } from "react";

export interface ComparacionLectura {
  ticker: string;
  color: string;
  cambioPct: number;
  /** Precio del símbolo comparado en esa vela. */
  precio?: number;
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

/** Canal propio de un gráfico (su leyenda); con varios gráficos, cada uno lleva el suyo. */
export interface CanalLectura {
  publicar: (siguiente: LecturaVista) => boolean;
  suscribir: (oyente: () => void) => () => void;
  obtener: () => LecturaVista;
}

export function crearCanalLectura(): CanalLectura {
  let propia = LECTURA_VACIA;
  const propios = new Set<() => void>();
  return {
    publicar: (siguiente) => {
      if (siguiente.firma === propia.firma) return false;
      propia = siguiente;
      propios.forEach((oyente) => oyente());
      return true;
    },
    suscribir: (oyente) => {
      propios.add(oyente);
      return () => {
        propios.delete(oyente);
      };
    },
    obtener: () => propia,
  };
}

export function useCanalLectura(canal: CanalLectura) {
  return useSyncExternalStore(canal.suscribir, canal.obtener, canal.obtener);
}
