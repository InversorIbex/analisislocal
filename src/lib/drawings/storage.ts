import { almacen } from "@/lib/almacen";
import type { Dibujo } from "@/types/drawing";
import { ADMITE_TEMPORALIDAD, crearIndicador, FUENTES, INDICADORES, LINEAS, USA_SIMBOLO } from "@/data/indicators";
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

/** Versión 1: todos los dibujos en un único mapa. Se lee solo para migrar. */
function leerMapa(): Record<string, Dibujo[]> {
  try {
    const crudo = almacen.getItem(CLAVE);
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

/**
 * Versión 2: un archivo por gráfico (`vistalocal.dibujos.v2.AAPL|1D`), así
 * guardar un dibujo no reescribe los de todos los demás gráficos.
 */
const PREFIJO_DIBUJOS = "vistalocal.dibujos.v2.";
let migrado = false;

function migrarDibujos() {
  if (migrado) return;
  migrado = true;
  if (almacen.claves(PREFIJO_DIBUJOS).length > 0) return;
  const antiguo = leerMapa();
  for (const [clave, lista] of Object.entries(antiguo)) {
    if (lista.length > 0) almacen.setItem(PREFIJO_DIBUJOS + clave, JSON.stringify(lista));
  }
}

export function cargarDibujos(clave: string): Dibujo[] {
  migrarDibujos();
  try {
    const crudo = almacen.getItem(PREFIJO_DIBUJOS + clave);
    if (!crudo) return [];
    const lista = JSON.parse(crudo) as unknown;
    return Array.isArray(lista) ? lista.filter(esDibujo) : [];
  } catch {
    return [];
  }
}

export function guardarDibujos(clave: string, dibujos: Dibujo[]): void {
  migrarDibujos();
  if (dibujos.length === 0) almacen.removeItem(PREFIJO_DIBUJOS + clave);
  else almacen.setItem(PREFIJO_DIBUJOS + clave, JSON.stringify(dibujos));
}

// ── Indicadores ────────────────────────────────────────────────────────────
// Se guardan una sola vez para todos los símbolos: si pones una SMA 50 la
// sigues viendo al cambiar de AAPL a MSFT, en cualquier temporalidad.
// (La versión anterior los guardaba por símbolo; se migran al arrancar.)

const CLAVE_INDICADORES = "vistalocal.indicadores.v1";
const CLAVE_INDICADORES_GLOBALES = "vistalocal.indicadores.v2";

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
    ...(crudo.eje &&
    typeof crudo.eje.min === "number" &&
    typeof crudo.eje.max === "number" &&
    Number.isFinite(crudo.eje.min) &&
    Number.isFinite(crudo.eje.max) &&
    crudo.eje.max > crudo.eje.min
      ? { eje: { min: crudo.eje.min, max: crudo.eje.max } }
      : {}),
    oculto: crudo.oculto === true,
    ...(ADMITE_TEMPORALIDAD.has(base.tipo) && TEMPORALIDADES.some((item) => item.id === crudo.temporalidad)
      ? { temporalidad: crudo.temporalidad }
      : {}),
    ...(USA_SIMBOLO.has(base.tipo) && typeof crudo.simbolo === "string" && crudo.simbolo.trim()
      ? { simbolo: crudo.simbolo.trim().toUpperCase() }
      : {}),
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
    const crudo = almacen.getItem(CLAVE_INDICADORES);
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

/**
 * Indicadores del usuario, comunes a todos los símbolos. Si aún no hay lista
 * común, se toma la que tenía el símbolo `migrarDesde` (o el que más tenga).
 */
export function cargarIndicadores(migrarDesde?: string, panel = 0): IndicadorActivo[] {
  // Los gráficos 2, 3 y 4 tienen su propia lista; la primera vez copian la del primero.
  if (panel > 0) {
    try {
      const crudo = almacen.getItem(`${CLAVE_INDICADORES_GLOBALES}.p${panel}`);
      if (crudo !== null) {
        const lista = JSON.parse(crudo) as unknown;
        if (Array.isArray(lista)) return lista.map(normalizarIndicador).filter((item): item is IndicadorActivo => item !== null);
      }
    } catch {
      // Se usa la lista del primer gráfico.
    }
    return cargarIndicadores(migrarDesde);
  }
  try {
    const crudo = almacen.getItem(CLAVE_INDICADORES_GLOBALES);
    if (crudo !== null) {
      const lista = JSON.parse(crudo) as unknown;
      if (!Array.isArray(lista)) return [];
      return lista.map(normalizarIndicador).filter((item): item is IndicadorActivo => item !== null);
    }
  } catch {
    return [];
  }
  const antiguos = leerIndicadores();
  const delSimbolo = migrarDesde ? antiguos[migrarDesde] : undefined;
  if (delSimbolo && delSimbolo.length > 0) return delSimbolo;
  return Object.values(antiguos).reduce<IndicadorActivo[]>((mayor, lista) => (lista.length > mayor.length ? lista : mayor), []);
}

export function guardarIndicadores(indicadores: IndicadorActivo[], panel = 0): void {
  almacen.setItem(panel > 0 ? `${CLAVE_INDICADORES_GLOBALES}.p${panel}` : CLAVE_INDICADORES_GLOBALES, JSON.stringify(indicadores));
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
    const datos = JSON.parse(almacen.getItem(CLAVE_VISTAS) ?? "{}") as Record<string, unknown>;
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
  almacen.setItem(CLAVE_VISTAS, JSON.stringify(mapa));
}

// ── Último gráfico abierto ────────────────────────────────────────────────
// Al abrir la app vuelves al mismo símbolo, temporalidad, tipo de gráfico,
// escala y comparaciones que tenías al cerrarla.

const CLAVE_SESION = "vistalocal.sesion.v1";

export type SesionGuardada = Pick<
  EstadoGrafico,
  "ticker" | "temporalidad" | "tipo" | "escala" | "cuadricula" | "comparaciones" | "opcionesComparacion"
>;

export function cargarSesion(panel = 0): Partial<SesionGuardada> {
  // Un gráfico nuevo de la cuadrícula empieza como el primero.
  if (panel > 0 && almacen.getItem(`${CLAVE_SESION}.p${panel}`) === null) return cargarSesion();
  try {
    const crudo = JSON.parse(almacen.getItem(panel > 0 ? `${CLAVE_SESION}.p${panel}` : CLAVE_SESION) ?? "{}") as Partial<Record<keyof SesionGuardada, unknown>>;
    const sesion: Partial<SesionGuardada> = {};
    if (typeof crudo.ticker === "string" && crudo.ticker.trim()) sesion.ticker = crudo.ticker;
    if (TEMPORALIDADES.some((item) => item.id === crudo.temporalidad)) sesion.temporalidad = crudo.temporalidad as TemporalidadId;
    if (TIPOS_GRAFICO.some((item) => item.id === crudo.tipo)) sesion.tipo = crudo.tipo as TipoGraficoId;
    if (ESCALAS.some((item) => item.id === crudo.escala)) sesion.escala = crudo.escala as EscalaId;
    if (typeof crudo.cuadricula === "boolean") sesion.cuadricula = crudo.cuadricula;
    if (Array.isArray(crudo.comparaciones)) {
      sesion.comparaciones = crudo.comparaciones.filter((item): item is string => typeof item === "string").slice(0, 3);
    }
    if (crudo.opcionesComparacion && typeof crudo.opcionesComparacion === "object") {
      sesion.opcionesComparacion = crudo.opcionesComparacion as SesionGuardada["opcionesComparacion"];
    }
    return sesion;
  } catch {
    return {};
  }
}

export function guardarSesion(estado: EstadoGrafico, panel = 0): void {
  const sesion: SesionGuardada = {
    ticker: estado.ticker,
    temporalidad: estado.temporalidad,
    tipo: estado.tipo,
    escala: estado.escala,
    cuadricula: estado.cuadricula,
    comparaciones: estado.comparaciones,
    opcionesComparacion: estado.opcionesComparacion,
  };
  almacen.setItem(panel > 0 ? `${CLAVE_SESION}.p${panel}` : CLAVE_SESION, JSON.stringify(sesion));
}
