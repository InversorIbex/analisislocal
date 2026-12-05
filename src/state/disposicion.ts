import { useSyncExternalStore } from "react";
import { almacen } from "@/lib/almacen";
import type { TemporalidadId } from "@/types/chart";

import { tr } from "@/i18n";

/**
 * Varios gráficos a la vez: cómo se reparten en pantalla, cuál está activo
 * (al que van las barras de herramientas) y qué se sincroniza entre ellos.
 */
export type DisposicionId = "1" | "2v" | "2h" | "3" | "4";

export const DISPOSICIONES: { id: DisposicionId; paneles: number; nombre: string }[] = [
  { id: "1", paneles: 1, nombre: tr("Un gráfico") },
  { id: "2v", paneles: 2, nombre: tr("Dos, uno al lado del otro") },
  { id: "2h", paneles: 2, nombre: tr("Dos, uno encima del otro") },
  { id: "3", paneles: 3, nombre: tr("Tres: uno grande y dos pequeños") },
  { id: "4", paneles: 4, nombre: tr("Cuatro en cuadrícula") },
];

export interface EstadoDisposicion {
  disposicion: DisposicionId;
  activo: number;
  sincSimbolo: boolean;
  sincTemporalidad: boolean;
  sincCruz: boolean;
}

const CLAVE = "vistalocal.disposicion.v1";
const INICIAL: EstadoDisposicion = {
  disposicion: "1",
  activo: 0,
  sincSimbolo: false,
  sincTemporalidad: false,
  sincCruz: true,
};

function leer(): EstadoDisposicion {
  try {
    const crudo = JSON.parse(almacen.getItem(CLAVE) ?? "{}") as Partial<EstadoDisposicion>;
    const disposicion = DISPOSICIONES.some((item) => item.id === crudo.disposicion) ? crudo.disposicion! : INICIAL.disposicion;
    const paneles = panelesDe(disposicion);
    return {
      disposicion,
      activo: typeof crudo.activo === "number" && crudo.activo >= 0 && crudo.activo < paneles ? crudo.activo : 0,
      sincSimbolo: typeof crudo.sincSimbolo === "boolean" ? crudo.sincSimbolo : INICIAL.sincSimbolo,
      sincTemporalidad: typeof crudo.sincTemporalidad === "boolean" ? crudo.sincTemporalidad : INICIAL.sincTemporalidad,
      sincCruz: typeof crudo.sincCruz === "boolean" ? crudo.sincCruz : INICIAL.sincCruz,
    };
  } catch {
    return INICIAL;
  }
}

export function panelesDe(disposicion: DisposicionId): number {
  return DISPOSICIONES.find((item) => item.id === disposicion)?.paneles ?? 1;
}

let estado = leer();
const oyentes = new Set<() => void>();
const suscribir = (aviso: () => void) => {
  oyentes.add(aviso);
  return () => {
    oyentes.delete(aviso);
  };
};

function fijar(cambios: Partial<EstadoDisposicion>) {
  const siguiente = { ...estado, ...cambios };
  if (siguiente.activo >= panelesDe(siguiente.disposicion)) siguiente.activo = 0;
  estado = siguiente;
  almacen.setItem(CLAVE, JSON.stringify(estado));
  for (const aviso of oyentes) aviso();
}

export function useDisposicion(): EstadoDisposicion {
  return useSyncExternalStore(suscribir, () => estado, () => estado);
}

export function leerDisposicion(): EstadoDisposicion {
  return estado;
}

export function suscribirDisposicion(aviso: () => void): () => void {
  return suscribir(aviso);
}

export function fijarDisposicion(disposicion: DisposicionId) {
  fijar({ disposicion });
}

export function fijarPanelActivo(activo: number) {
  if (activo !== estado.activo) fijar({ activo });
}

export function fijarSincronizacion(cambios: Partial<Pick<EstadoDisposicion, "sincSimbolo" | "sincTemporalidad" | "sincCruz">>) {
  fijar(cambios);
}

// ── Avisos entre gráficos ──────────────────────────────────────────────────

/** Posición de la cruz (tiempo en segundos) del gráfico `origen`; null = el ratón salió. */
type OyenteCruz = (origen: number, tiempo: number | null) => void;
const oyentesCruz = new Set<OyenteCruz>();

export function publicarCruz(origen: number, tiempo: number | null) {
  if (!estado.sincCruz && tiempo !== null) return;
  for (const oyente of oyentesCruz) oyente(origen, tiempo);
}

export function escucharCruz(oyente: OyenteCruz): () => void {
  oyentesCruz.add(oyente);
  return () => {
    oyentesCruz.delete(oyente);
  };
}

/** El gráfico activo cambió de símbolo o de temporalidad. */
export interface CambioSincronizado {
  origen: number;
  ticker?: string;
  temporalidad?: TemporalidadId;
}
type OyenteCambio = (cambio: CambioSincronizado) => void;
const oyentesCambio = new Set<OyenteCambio>();

export function publicarCambio(cambio: CambioSincronizado) {
  for (const oyente of oyentesCambio) oyente(cambio);
}

export function escucharCambios(oyente: OyenteCambio): () => void {
  oyentesCambio.add(oyente);
  return () => {
    oyentesCambio.delete(oyente);
  };
}
