import type { Dibujo } from "@/types/drawing";
import type { TemporalidadId } from "@/types/chart";

const CLAVE = "vistalocal.dibujos.v1";

export function claveDibujos(ticker: string, temporalidad: TemporalidadId): string {
  return `${ticker}|${temporalidad}`;
}

function esDibujo(valor: unknown): valor is Dibujo {
  if (!valor || typeof valor !== "object") return false;
  const dibujo = valor as Dibujo;
  return (
    typeof dibujo.id === "string" &&
    typeof dibujo.tipo === "string" &&
    Array.isArray(dibujo.puntos) &&
    typeof dibujo.bloqueado === "boolean" &&
    !!dibujo.estilo &&
    typeof dibujo.estilo.color === "string"
  );
}

function leerMapa(): Record<string, Dibujo[]> {
  try {
    const crudo = localStorage.getItem(CLAVE);
    if (!crudo) return {};
    const datos = JSON.parse(crudo) as Record<string, unknown>;
    if (!datos || typeof datos !== "object") return {};
    const mapa: Record<string, Dibujo[]> = {};
    for (const [clave, lista] of Object.entries(datos)) {
      if (!Array.isArray(lista)) continue;
      mapa[clave] = lista.filter(esDibujo);
    }
    return mapa;
  } catch {
    return {};
  }
}

export function cargarDibujos(clave: string): Dibujo[] {
  return leerMapa()[clave] ?? [];
}

export function guardarDibujos(clave: string, dibujos: Dibujo[]): void {
  const mapa = leerMapa();
  if (dibujos.length === 0) delete mapa[clave];
  else mapa[clave] = dibujos;
  localStorage.setItem(CLAVE, JSON.stringify(mapa));
}
