import { almacen } from "@/lib/almacen";
import { useSyncExternalStore } from "react";

/**
 * Lista de seguimiento (las acciones que vigilas, a la derecha del gráfico) y
 * si el panel está abierto. Se guarda en este ordenador.
 */
const CLAVE = "vistalocal.seguimiento.v1";
const CLAVE_PANEL = "vistalocal.seguimiento.abierto";
const POR_DEFECTO = ["AAPL", "MSFT", "NVDA", "AMZN", "TSLA", "SAN.MC", "ITX.MC"];

function leer(): string[] {
  try {
    const crudo = almacen.getItem(CLAVE);
    if (crudo === null) return POR_DEFECTO;
    const lista = JSON.parse(crudo) as unknown;
    return Array.isArray(lista) ? lista.filter((item): item is string => typeof item === "string" && item.length > 0) : [];
  } catch {
    return POR_DEFECTO;
  }
}

let lista: string[] = leer();
/** Panel abierto en la columna derecha: lista de seguimiento, alertas o ninguno. */
export type PanelDerecho = "seguimiento" | "alertas" | "escaner" | "estrategia" | null;
const CLAVE_PANEL_DERECHO = "vistalocal.panel.derecho";

function leerPanel(): PanelDerecho {
  const guardado = almacen.getItem(CLAVE_PANEL_DERECHO);
  if (guardado === "seguimiento" || guardado === "alertas" || guardado === "escaner" || guardado === "estrategia") return guardado;
  if (guardado === "ninguno") return null;
  // Versión anterior: solo se guardaba si la lista estaba abierta.
  return almacen.getItem(CLAVE_PANEL) === "0" ? null : "seguimiento";
}

let panel: PanelDerecho = leerPanel();
const oyentes = new Set<() => void>();

function avisar() {
  for (const aviso of oyentes) aviso();
}

function suscribir(aviso: () => void) {
  oyentes.add(aviso);
  return () => {
    oyentes.delete(aviso);
  };
}

function fijarLista(siguiente: string[]) {
  lista = siguiente;
  almacen.setItem(CLAVE, JSON.stringify(lista));
  avisar();
}

export function useSeguimiento(): string[] {
  return useSyncExternalStore(suscribir, () => lista, () => lista);
}

/** La lista actual, fuera de React (escáner). */
export function leerSeguimiento(): string[] {
  return lista;
}

export function usePanelSeguimiento(): boolean {
  return useSyncExternalStore(suscribir, () => panel === "seguimiento", () => panel === "seguimiento");
}

export function usePanelDerecho(): PanelDerecho {
  return useSyncExternalStore(suscribir, () => panel, () => panel);
}

/** Abre ese panel, o lo cierra si ya estaba abierto. */
export function alternarPanel(siguiente: Exclude<PanelDerecho, null>) {
  panel = panel === siguiente ? null : siguiente;
  almacen.setItem(CLAVE_PANEL_DERECHO, panel ?? "ninguno");
  avisar();
}

export function alternarPanelSeguimiento() {
  panel = panel === "seguimiento" ? null : "seguimiento";
  almacen.setItem(CLAVE_PANEL_DERECHO, panel ?? "ninguno");
  avisar();
}

export function anadirASeguimiento(ticker: string) {
  if (lista.includes(ticker)) return;
  fijarLista([...lista, ticker]);
}

export function quitarDeSeguimiento(ticker: string) {
  fijarLista(lista.filter((item) => item !== ticker));
}

/** Mueve `ticker` a la posición que ocupa `destino` (arrastrar y soltar). */
export function moverEnSeguimiento(ticker: string, destino: string) {
  if (ticker === destino) return;
  const sin = lista.filter((item) => item !== ticker);
  const indice = sin.indexOf(destino);
  if (indice < 0) return;
  const desde = lista.indexOf(ticker);
  const hasta = lista.indexOf(destino);
  sin.splice(desde < hasta ? indice + 1 : indice, 0, ticker);
  fijarLista(sin);
}
