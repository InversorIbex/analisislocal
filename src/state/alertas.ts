import { useSyncExternalStore } from "react";
import { almacen } from "@/lib/almacen";
import { describirCondicion, type Condicion } from "@/lib/condiciones";
import type { TemporalidadId } from "@/types/chart";

import { tr } from "@/i18n";

/**
 * Alertas de precio, de indicadores y de líneas dibujadas. Se comprueban mientras la app está abierta y avisan con
 * una notificación de Windows, un sonido y un aviso dentro de la app.
 */
export type CondicionAlerta = "cruza" | "encima" | "debajo";

export interface Alerta {
  id: string;
  ticker: string;
  precio: number;
  condicion: CondicionAlerta;
  mensaje?: string;
  activa: boolean;
  /** Si es false, se queda activa tras saltar (y vuelve a avisar en el siguiente cruce). */
  unaVez: boolean;
  creada: number;
  disparada?: number;
  /**
   * Alerta avanzada: condiciones sobre las velas de una temporalidad (RSI,
   * cruces de medias, una línea de tendencia…). Si existe, `precio` y
   * `condicion` no se usan.
   */
  avanzada?: AlertaAvanzada;
}

export interface AlertaAvanzada {
  temporalidad: TemporalidadId;
  condiciones: Condicion[];
  /** Si la alerta sigue a una línea dibujada: el gráfico y el dibujo (se relee al comprobar, por si lo mueves). */
  dibujo?: { clave: string; id: string };
}

export const CONDICIONES: { id: CondicionAlerta; etiqueta: string }[] = [
  { id: "cruza", etiqueta: tr("Cruza") },
  { id: "encima", etiqueta: tr("Por encima de") },
  { id: "debajo", etiqueta: tr("Por debajo de") },
];

const CLAVE = "vistalocal.alertas.v1";

function leer(): Alerta[] {
  try {
    const lista = JSON.parse(almacen.getItem(CLAVE) ?? "[]") as unknown;
    if (!Array.isArray(lista)) return [];
    return lista.filter(
      (a): a is Alerta => !!a && typeof a.id === "string" && typeof a.ticker === "string" && typeof a.precio === "number",
    );
  } catch {
    return [];
  }
}

let alertas = leer();
const oyentes = new Set<() => void>();

function fijar(siguiente: Alerta[]) {
  alertas = siguiente;
  almacen.setItem(CLAVE, JSON.stringify(alertas));
  for (const aviso of oyentes) aviso();
}

export function useAlertas(): Alerta[] {
  return useSyncExternalStore(
    (aviso) => {
      oyentes.add(aviso);
      return () => oyentes.delete(aviso);
    },
    () => alertas,
    () => alertas,
  );
}

export function leerAlertas(): Alerta[] {
  return alertas;
}

export function crearAlerta(
  datos: Pick<Alerta, "ticker" | "precio" | "condicion"> & Partial<Pick<Alerta, "mensaje" | "unaVez" | "avanzada">>,
) {
  fijar([
    ...alertas,
    { id: crypto.randomUUID(), activa: true, unaVez: true, creada: Date.now(), ...datos },
  ]);
}

export function actualizarAlerta(id: string, parcial: Partial<Alerta>) {
  fijar(alertas.map((alerta) => (alerta.id === id ? { ...alerta, ...parcial } : alerta)));
}

export function borrarAlerta(id: string) {
  fijar(alertas.filter((alerta) => alerta.id !== id));
}

export function textoCondicion(alerta: Pick<Alerta, "condicion">): string {
  return CONDICIONES.find((item) => item.id === alerta.condicion)?.etiqueta ?? alerta.condicion;
}

/** «cruza 182,50» o «RSI(14) < 30 · 1D»: lo que vigila la alerta, sin el ticker. */
export function textoAlerta(alerta: Alerta, formato: (n: number) => string): string {
  if (alerta.avanzada) {
    const texto = alerta.avanzada.condiciones.map(describirCondicion).join(" y ");
    return `${texto} · ${alerta.avanzada.temporalidad}`;
  }
  return `${textoCondicion(alerta).toLowerCase()} ${formato(alerta.precio)}`;
}

// ── Alertas que acaban de saltar (avisos en pantalla) ────────────────────

export interface AlertaDisparada {
  alerta: Alerta;
  precio: number;
  cuando: number;
}

let disparadas: AlertaDisparada[] = [];
const oyentesDisparadas = new Set<() => void>();

export function useDisparadas(): AlertaDisparada[] {
  return useSyncExternalStore(
    (aviso) => {
      oyentesDisparadas.add(aviso);
      return () => oyentesDisparadas.delete(aviso);
    },
    () => disparadas,
    () => disparadas,
  );
}

export function anotarDisparada(item: AlertaDisparada) {
  disparadas = [item, ...disparadas].slice(0, 5);
  for (const aviso of oyentesDisparadas) aviso();
}

export function descartarDisparada(id: string) {
  disparadas = disparadas.filter((item) => item.alerta.id !== id);
  for (const aviso of oyentesDisparadas) aviso();
}
