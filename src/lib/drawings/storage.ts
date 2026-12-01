import type { Dibujo } from "@/types/drawing";
import { crearIndicador, FUENTES, INDICADORES, LINEAS } from "@/data/indicators";
import {
  ESCALAS,
  TEMPORALIDADES,
  TIPOS_GRAFICO,
  type EscalaId,
  type EstadoGrafico,
  type IndicadorActivo,
  type TemporalidadId,
  type TipoGraficoId,
} from "@/types/chart";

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

// ── Indicadores ────────────────────────────────────────────────────────────
// Se guardan por símbolo (no por temporalidad): si pones una SMA 50 en AAPL,
// la verás en AAPL tanto en diario como en 1H, igual que en TradingView.

const CLAVE_INDICADORES = "vistalocal.indicadores.v1";

function normalizarIndicador(valor: unknown): IndicadorActivo | null {
  if (!valor || typeof valor !== "object") return null;
  const crudo = valor as Partial<IndicadorActivo> & { color?: unknown; grosor?: unknown };
  if (typeof crudo.tipo !== "string" || !INDICADORES.some((item) => item.id === crudo.tipo)) return null;
  const base = crearIndicador(crudo.tipo);
  const params: Record<string, number> = { ...base.params };
  if (crudo.params && typeof crudo.params === "object") {
    for (const [clave, numero] of Object.entries(crudo.params)) {
      if (typeof numero === "number" && Number.isFinite(numero) && clave in params) params[clave] = numero;
    }
  }
  return {
    ...base,
    uid: typeof crudo.uid === "string" ? crudo.uid : base.uid,
    params,
    fuente: base.fuente && FUENTES.some((item) => item.id === crudo.fuente) ? crudo.fuente : base.fuente,
    estilos: normalizarEstilos(crudo, base.estilos),
    oculto: crudo.oculto === true,
  };
}

function normalizarEstilos(
  crudo: Partial<IndicadorActivo> & { color?: unknown; grosor?: unknown },
  defecto: IndicadorActivo["estilos"],
): IndicadorActivo["estilos"] {
  const estilos = { ...defecto };
  const guardados = crudo.estilos && typeof crudo.estilos === "object" ? crudo.estilos : {};
  const trazos = ["solid", "dashed", "dotted"];
  for (const [id, base] of Object.entries(defecto)) {
    const g = (guardados as Record<string, Partial<typeof base> | undefined>)[id];
    if (!g || typeof g !== "object") continue;
    estilos[id] = {
      color: typeof g.color === "string" ? g.color : base.color,
      grosor: typeof g.grosor === "number" ? Math.min(4, Math.max(1, Math.round(g.grosor))) : base.grosor,
      trazo: typeof g.trazo === "string" && trazos.includes(g.trazo) ? g.trazo : base.trazo,
      visible: typeof g.visible === "boolean" ? g.visible : base.visible,
    };
  }
  // Versión anterior: un solo color y grosor para todo el indicador → se aplican a la primera línea.
  const primera = LINEAS[crudo.tipo ?? ""]?.[0]?.id;
  if (primera && !crudo.estilos && estilos[primera]) {
    const actual = estilos[primera];
    estilos[primera] = {
      ...actual,
      color: typeof crudo.color === "string" ? crudo.color : actual.color,
      grosor: typeof crudo.grosor === "number" ? crudo.grosor : actual.grosor,
    };
  }
  return estilos;
}

function leerIndicadores(): Record<string, IndicadorActivo[]> {
  try {
    const crudo = localStorage.getItem(CLAVE_INDICADORES);
    if (!crudo) return {};
    const datos = JSON.parse(crudo) as Record<string, unknown>;
    if (!datos || typeof datos !== "object") return {};
    const mapa: Record<string, IndicadorActivo[]> = {};
    for (const [clave, lista] of Object.entries(datos)) {
      if (!Array.isArray(lista)) continue;
      mapa[clave] = lista.map(normalizarIndicador).filter((item): item is IndicadorActivo => item !== null);
    }
    return mapa;
  } catch {
    return {};
  }
}

export function cargarIndicadores(ticker: string): IndicadorActivo[] {
  return leerIndicadores()[ticker] ?? [];
}

export function guardarIndicadores(ticker: string, indicadores: IndicadorActivo[]): void {
  const mapa = leerIndicadores();
  if (indicadores.length === 0) delete mapa[ticker];
  else mapa[ticker] = indicadores;
  localStorage.setItem(CLAVE_INDICADORES, JSON.stringify(mapa));
}

// ── Vista de cada gráfico (zoom y posición) ───────────────────────────────
// Se guarda por símbolo + temporalidad. Si estabas mirando las últimas velas,
// al volver se conserva el zoom pero se muestran las velas más recientes; si
// estabas en una zona del pasado, se vuelve exactamente a esas fechas.

const CLAVE_VISTAS = "vistalocal.vistas.v1";

export interface VistaGuardada {
  /** Tiempo (s) de la primera y la última vela visibles. */
  desde: number;
  hasta: number;
  /** Velas visibles de ancho (zoom). */
  ancho: number;
  /** Espacio vacío a la derecha de la última vela, en velas. */
  margen: number;
  /** true si se estaban viendo las últimas velas. */
  alFinal: boolean;
}

function leerVistas(): Record<string, VistaGuardada> {
  try {
    const datos = JSON.parse(localStorage.getItem(CLAVE_VISTAS) ?? "{}") as Record<string, unknown>;
    const mapa: Record<string, VistaGuardada> = {};
    for (const [clave, valor] of Object.entries(datos ?? {})) {
      const vista = valor as Partial<VistaGuardada>;
      if (
        typeof vista?.desde === "number" &&
        typeof vista.hasta === "number" &&
        typeof vista.ancho === "number" &&
        typeof vista.margen === "number" &&
        typeof vista.alFinal === "boolean" &&
        Number.isFinite(vista.ancho) &&
        vista.ancho > 0
      ) {
        mapa[clave] = vista as VistaGuardada;
      }
    }
    return mapa;
  } catch {
    return {};
  }
}

export function cargarVista(clave: string): VistaGuardada | null {
  return leerVistas()[clave] ?? null;
}

export function guardarVista(clave: string, vista: VistaGuardada): void {
  const mapa = leerVistas();
  mapa[clave] = vista;
  localStorage.setItem(CLAVE_VISTAS, JSON.stringify(mapa));
}

// ── Último gráfico abierto ────────────────────────────────────────────────
// Al abrir la app vuelves al mismo símbolo, temporalidad, tipo de gráfico,
// escala y comparaciones que tenías al cerrarla.

const CLAVE_SESION = "vistalocal.sesion.v1";

export type SesionGuardada = Pick<
  EstadoGrafico,
  "ticker" | "temporalidad" | "tipo" | "escala" | "cuadricula" | "comparaciones"
>;

export function cargarSesion(): Partial<SesionGuardada> {
  try {
    const crudo = JSON.parse(localStorage.getItem(CLAVE_SESION) ?? "{}") as Partial<Record<keyof SesionGuardada, unknown>>;
    const sesion: Partial<SesionGuardada> = {};
    if (typeof crudo.ticker === "string" && crudo.ticker.trim()) sesion.ticker = crudo.ticker;
    if (TEMPORALIDADES.some((item) => item.id === crudo.temporalidad)) sesion.temporalidad = crudo.temporalidad as TemporalidadId;
    if (TIPOS_GRAFICO.some((item) => item.id === crudo.tipo)) sesion.tipo = crudo.tipo as TipoGraficoId;
    if (ESCALAS.some((item) => item.id === crudo.escala)) sesion.escala = crudo.escala as EscalaId;
    if (typeof crudo.cuadricula === "boolean") sesion.cuadricula = crudo.cuadricula;
    if (Array.isArray(crudo.comparaciones)) {
      sesion.comparaciones = crudo.comparaciones.filter((item): item is string => typeof item === "string").slice(0, 3);
    }
    return sesion;
  } catch {
    return {};
  }
}

export function guardarSesion(estado: EstadoGrafico): void {
  const sesion: SesionGuardada = {
    ticker: estado.ticker,
    temporalidad: estado.temporalidad,
    tipo: estado.tipo,
    escala: estado.escala,
    cuadricula: estado.cuadricula,
    comparaciones: estado.comparaciones,
  };
  localStorage.setItem(CLAVE_SESION, JSON.stringify(sesion));
}
