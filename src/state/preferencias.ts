import { useSyncExternalStore } from "react";
import { almacen } from "@/lib/almacen";

/** Preferencias sueltas de la app, comunes a todos los gráficos. */
const CLAVE_EVENTOS = "vistalocal.eventos.visibles";

/** Desactivado hasta que el usuario lo encienda (menú de escala). */
let verEventos = almacen.getItem(CLAVE_EVENTOS) === "1";
const oyentes = new Set<() => void>();

/** Marcar dividendos (D) y splits (S) bajo las velas. */
export function useVerEventos(): boolean {
  return useSyncExternalStore(
    (aviso) => {
      oyentes.add(aviso);
      return () => oyentes.delete(aviso);
    },
    () => verEventos,
    () => verEventos,
  );
}

export function fijarVerEventos(valor: boolean) {
  verEventos = valor;
  almacen.setItem(CLAVE_EVENTOS, valor ? "1" : "0");
  for (const aviso of oyentes) aviso();
}

// ── Ajuste por dividendos ───────────────────────────────────────────────

/** Activado por defecto (como la rentabilidad total); el botón «ADJ» del gráfico lo quita. */
const CLAVE_AJUSTE_V2 = "vistalocal.ajuste.dividendos.v2";
let ajusteDividendos = almacen.getItem(CLAVE_AJUSTE_V2) !== "0";
const oyentesAjuste = new Set<() => void>();

/**
 * Con el ajuste, los precios pasados se rebajan en lo que se ha pagado en
 * dividendos después: así la subida del gráfico es la rentabilidad total.
 */
export function useAjusteDividendos(): boolean {
  return useSyncExternalStore(
    (aviso) => {
      oyentesAjuste.add(aviso);
      return () => oyentesAjuste.delete(aviso);
    },
    () => ajusteDividendos,
    () => ajusteDividendos,
  );
}

export function fijarAjusteDividendos(valor: boolean) {
  ajusteDividendos = valor;
  almacen.setItem(CLAVE_AJUSTE_V2, valor ? "1" : "0");
  for (const aviso of oyentesAjuste) aviso();
}

// ── Frase del día ───────────────────────────────────────────────────────

/** Activada por defecto; se quita en «Configuración del gráfico». */
const CLAVE_FRASE = "vistalocal.frase.visible";
let verFrase = almacen.getItem(CLAVE_FRASE) !== "0";
const oyentesFrase = new Set<() => void>();

/** Mostrar la frase del día sobre el volumen. */
export function useVerFrase(): boolean {
  return useSyncExternalStore(
    (aviso) => {
      oyentesFrase.add(aviso);
      return () => oyentesFrase.delete(aviso);
    },
    () => verFrase,
    () => verFrase,
  );
}

export function fijarVerFrase(valor: boolean) {
  verFrase = valor;
  almacen.setItem(CLAVE_FRASE, valor ? "1" : "0");
  for (const aviso of oyentesFrase) aviso();
}

/** Color de la frase: "auto" (el del texto del gráfico, se adapta al fondo) o un color elegido. */
const CLAVE_COLOR_FRASE = "vistalocal.frase.color";
let colorFrase = almacen.getItem(CLAVE_COLOR_FRASE) ?? "auto";

export function useColorFrase(): string {
  return useSyncExternalStore(
    (aviso) => {
      oyentesFrase.add(aviso);
      return () => oyentesFrase.delete(aviso);
    },
    () => colorFrase,
    () => colorFrase,
  );
}

export function fijarColorFrase(valor: string) {
  colorFrase = valor;
  almacen.setItem(CLAVE_COLOR_FRASE, valor);
  for (const aviso of oyentesFrase) aviso();
}
