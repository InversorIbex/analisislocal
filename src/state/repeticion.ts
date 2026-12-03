import { useSyncExternalStore } from "react";

/**
 * Modo repetición (replay): el gráfico se corta en una vela del pasado y avanza
 * vela a vela, para practicar sin ver lo que vino después. No se guarda en disco.
 */
export interface EstadoRepeticion {
  activa: boolean;
  /** Esperando a que el usuario haga clic en la vela de inicio. */
  eligiendo: boolean;
  /** Tiempo (segundos) de la última vela visible; null = aún sin elegir. */
  corte: number | null;
  reproduciendo: boolean;
  /** Milisegundos entre vela y vela al reproducir. */
  intervalo: number;
}

export const VELOCIDADES = [
  { ms: 3000, etiqueta: "0,3×" },
  { ms: 1000, etiqueta: "1×" },
  { ms: 500, etiqueta: "2×" },
  { ms: 200, etiqueta: "5×" },
  { ms: 100, etiqueta: "10×" },
] as const;

const INICIAL: EstadoRepeticion = { activa: false, eligiendo: false, corte: null, reproduciendo: false, intervalo: 1000 };
let estado: EstadoRepeticion = INICIAL;
const oyentes = new Set<() => void>();
const suscribir = (aviso: () => void) => {
  oyentes.add(aviso);
  return () => {
    oyentes.delete(aviso);
  };
};

function fijar(cambios: Partial<EstadoRepeticion>) {
  estado = { ...estado, ...cambios };
  for (const aviso of oyentes) aviso();
}

export function useRepeticion(): EstadoRepeticion {
  return useSyncExternalStore(suscribir, () => estado, () => estado);
}

export function alternarRepeticion() {
  if (estado.activa) salirRepeticion();
  else fijar({ activa: true, eligiendo: true, corte: null, reproduciendo: false });
}

export function salirRepeticion() {
  fijar({ ...INICIAL, intervalo: estado.intervalo });
}

export function elegirInicio() {
  fijar({ eligiendo: true, reproduciendo: false });
}

export function cancelarEleccion() {
  // Si aún no había corte, cancelar la elección es salir del modo.
  if (estado.corte === null) salirRepeticion();
  else fijar({ eligiendo: false });
}

export function fijarCorte(corte: number) {
  fijar({ corte, eligiendo: false });
}

export function fijarReproduciendo(reproduciendo: boolean) {
  fijar({ reproduciendo });
}

export function fijarIntervalo(intervalo: number) {
  fijar({ intervalo });
}
