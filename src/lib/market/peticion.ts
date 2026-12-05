import { invoke, isTauri } from "@tauri-apps/api/core";

export type ServicioYahoo =
  | "mercado"
  | "mercado2"
  | "buscar"
  | "binance"
  | "twelvedata"
  | "alphavantage"
  | "finnhub"
  | "tiingo";

export interface RespuestaYahoo {
  ok: boolean;
  status: number;
  json: () => Promise<unknown>;
}

/**
 * Pide datos a Yahoo Finance por el camino que haya disponible:
 * - En la app de escritorio (Tauri), desde Rust: funciona igual en desarrollo y en el programa instalado.
 * - En el navegador, a través del proxy de Vite (`/api/mercado`, `/api/buscar`), porque Yahoo
 *   no permite llamadas directas desde una página web (CORS).
 *
 * `ruta` empieza por la versión de la API, p. ej. `/v8/finance/chart/AAPL?interval=1d`.
 */
export async function pedirYahoo(servicio: ServicioYahoo, ruta: string, signal?: AbortSignal): Promise<RespuestaYahoo> {
  if (!isTauri()) {
    const respuesta = await fetch(`/api/${servicio}${ruta}`, { signal, headers: { Accept: "application/json" } });
    return { ok: respuesta.ok, status: respuesta.status, json: () => respuesta.json() as Promise<unknown> };
  }
  abortarSiProcede(signal);
  // Un `invoke` no se puede cancelar: si el usuario ya cambió de símbolo, se descarta el resultado.
  const { estado, cuerpo } = await invoke<{ estado: number; cuerpo: string }>("yahoo", { servicio, ruta });
  abortarSiProcede(signal);
  return {
    ok: estado >= 200 && estado < 300,
    status: estado,
    json: async () => JSON.parse(cuerpo) as unknown,
  };
}

function abortarSiProcede(signal?: AbortSignal) {
  if (signal?.aborted) throw new DOMException("Petición cancelada", "AbortError");
}
