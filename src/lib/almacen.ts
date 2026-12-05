import { invoke, isTauri } from "@tauri-apps/api/core";
import { useSyncExternalStore } from "react";

import { tr } from "@/i18n";

/**
 * Almacén de los datos del usuario.
 *
 * - En la app instalada, cada clave es un archivo JSON en `Documentos/VistaLocal/datos`.
 *   Al arrancar se leen todos a memoria; después las lecturas son instantáneas y
 *   las escrituras se vuelcan al disco poco después (y siempre antes de cerrar).
 * - En el navegador (desarrollo) se usa `localStorage`.
 *
 * Tiene la misma forma que `localStorage` (getItem / setItem / removeItem) para
 * que el resto del código no tenga que cambiar.
 */

const PREFIJO = "vistalocal.";
/** Marca de que ya se copiaron los datos de versiones anteriores (localStorage). */
const CLAVE_MIGRADO = "vistalocal.migrado";
const ESPERA = 300;

const memoria = new Map<string, string>();
const pendientes = new Map<string, string | null>();
let enDisco = false;
let temporizador = 0;
let carpeta = "";

// ── Estado del guardado (para avisar al usuario si falla) ────────────────

export interface EstadoGuardado {
  error: string | null;
  guardando: boolean;
}

let estado: EstadoGuardado = { error: null, guardando: false };
const oyentes = new Set<() => void>();

function publicar(parcial: Partial<EstadoGuardado>) {
  estado = { ...estado, ...parcial };
  for (const aviso of oyentes) aviso();
}

export function useEstadoGuardado(): EstadoGuardado {
  return useSyncExternalStore(
    (aviso) => {
      oyentes.add(aviso);
      return () => oyentes.delete(aviso);
    },
    () => estado,
    () => estado,
  );
}

// ── Nombres de archivo ────────────────────────────────────────────────────

/** Clave → nombre de archivo seguro (solo letras, números, . _ - y %XX). */
export function nombreArchivo(clave: string): string {
  return encodeURIComponent(clave).replace(/[!~*'()]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
}

function claveDeArchivo(nombre: string): string | null {
  try {
    return decodeURIComponent(nombre);
  } catch {
    return null;
  }
}

// ── Arranque y migración ─────────────────────────────────────────────────

/**
 * Carga los datos. La primera vez que se usa la versión con archivos, copia lo
 * que hubiera en `localStorage` (versiones anteriores) para no perder nada.
 */
export async function iniciarAlmacen(): Promise<void> {
  if (!isTauri()) {
    enDisco = false;
    return;
  }
  try {
    const archivos = await invoke<Record<string, string>>("datos_leer_todo");
    carpeta = await invoke<string>("datos_carpeta").catch(() => "");
    for (const [nombre, contenido] of Object.entries(archivos)) {
      const clave = claveDeArchivo(nombre);
      if (clave) memoria.set(clave, contenido);
    }
    enDisco = true;
    if (!memoria.has(CLAVE_MIGRADO)) migrarDesdeLocalStorage();
  } catch (error) {
    // Si no se puede usar la carpeta, se sigue con localStorage y se avisa.
    enDisco = false;
    publicar({ error: tr("No se pueden leer tus datos del disco ({0}). Se usará el almacenamiento interno.", String(error)) });
  }
}

/**
 * Copia una sola vez lo que hubiera en `localStorage`. Los datos antiguos tienen
 * prioridad sobre archivos que solo tengan valores por defecto; `localStorage`
 * no se borra (queda como respaldo).
 */
function migrarDesdeLocalStorage() {
  try {
    for (let i = 0; i < localStorage.length; i += 1) {
      const clave = localStorage.key(i);
      if (!clave?.startsWith(PREFIJO)) continue;
      const valor = localStorage.getItem(clave);
      if (valor !== null && valor !== "[]" && valor !== "{}") setItem(clave, valor);
    }
  } catch {
    // Sin datos antiguos.
  }
  setItem(CLAVE_MIGRADO, new Date().toISOString());
}

// ── API tipo localStorage ────────────────────────────────────────────────

function getItem(clave: string): string | null {
  if (!enDisco) {
    try {
      return localStorage.getItem(clave);
    } catch {
      return null;
    }
  }
  return memoria.get(clave) ?? null;
}

function setItem(clave: string, valor: string): void {
  if (!enDisco) {
    try {
      localStorage.setItem(clave, valor);
      if (estado.error) publicar({ error: null });
    } catch {
      publicar({
        error: tr("No queda espacio para guardar tus datos. Exporta una copia de seguridad y borra dibujos que no uses."),
      });
    }
    return;
  }
  if (memoria.get(clave) === valor) return;
  memoria.set(clave, valor);
  programar(clave, valor);
}

function removeItem(clave: string): void {
  if (!enDisco) {
    try {
      localStorage.removeItem(clave);
    } catch {
      // Nada que borrar.
    }
    return;
  }
  if (!memoria.has(clave)) return;
  memoria.delete(clave);
  programar(clave, null);
}

/** Claves guardadas que empiezan por `prefijo`. */
function claves(prefijo = PREFIJO): string[] {
  if (enDisco) return [...memoria.keys()].filter((clave) => clave.startsWith(prefijo));
  const salida: string[] = [];
  try {
    for (let i = 0; i < localStorage.length; i += 1) {
      const clave = localStorage.key(i);
      if (clave?.startsWith(prefijo)) salida.push(clave);
    }
  } catch {
    // Sin acceso.
  }
  return salida;
}

export const almacen = { getItem, setItem, removeItem, claves };

// ── Volcado al disco ─────────────────────────────────────────────────────

function programar(clave: string, valor: string | null) {
  pendientes.set(clave, valor);
  window.clearTimeout(temporizador);
  temporizador = window.setTimeout(() => void volcar(), ESPERA);
}

/** Escribe ya todo lo pendiente (se llama también al cerrar la ventana). */
export async function volcar(): Promise<void> {
  window.clearTimeout(temporizador);
  if (pendientes.size === 0) return;
  const lote = [...pendientes.entries()];
  pendientes.clear();
  publicar({ guardando: true });
  const fallos: string[] = [];
  await Promise.all(
    lote.map(async ([clave, valor]) => {
      try {
        if (valor === null) await invoke("datos_borrar", { nombre: nombreArchivo(clave) });
        else await invoke("datos_guardar", { nombre: nombreArchivo(clave), contenido: valor });
      } catch (error) {
        fallos.push(String(error));
        // Se reintenta en el siguiente volcado, salvo que ya haya un valor más nuevo.
        if (!pendientes.has(clave)) pendientes.set(clave, valor);
      }
    }),
  );
  publicar({
    guardando: false,
    error: fallos.length > 0 ? tr("No se han podido guardar tus cambios: {0}", fallos[0]) : null,
  });
  if (fallos.length > 0) temporizador = window.setTimeout(() => void volcar(), 5000);
}

// ── Copias de seguridad ──────────────────────────────────────────────────

export interface CopiaSeguridad {
  app: "VistaLocal";
  version: 1;
  fecha: string;
  datos: Record<string, string>;
}

export function crearCopia(): CopiaSeguridad {
  const datos: Record<string, string> = {};
  for (const clave of claves()) {
    const valor = getItem(clave);
    if (valor !== null) datos[clave] = valor;
  }
  return { app: "VistaLocal", version: 1, fecha: new Date().toISOString(), datos };
}

/** Guarda la copia: en la app, en `Documentos/VistaLocal/copias`; en el navegador, como descarga. */
export async function exportarCopia(): Promise<string> {
  const copia = crearCopia();
  const texto = JSON.stringify(copia, null, 1);
  const sello = copia.fecha.slice(0, 19).replace(/[-:]/g, "").replace("T", "-");
  const nombre = `VistaLocal-copia-${sello}`;
  if (isTauri()) {
    return invoke<string>("datos_exportar", { nombre, contenido: texto });
  }
  const enlace = document.createElement("a");
  enlace.href = URL.createObjectURL(new Blob([texto], { type: "application/json" }));
  enlace.download = `${nombre}.json`;
  enlace.click();
  URL.revokeObjectURL(enlace.href);
  return tr("{0}.json (Descargas)", nombre);
}

/**
 * Restaura una copia. Sustituye los datos actuales por los de la copia
 * (antes se guarda automáticamente una copia de lo que había, por si acaso).
 */
export async function importarCopia(texto: string): Promise<number> {
  let copia: CopiaSeguridad;
  try {
    copia = JSON.parse(texto) as CopiaSeguridad;
  } catch {
    throw new Error(tr("El archivo no es una copia de VistaLocal válida."));
  }
  if (copia?.app !== "VistaLocal" || !copia.datos || typeof copia.datos !== "object") {
    throw new Error(tr("El archivo no es una copia de VistaLocal válida."));
  }
  await exportarCopia().catch(() => undefined);
  for (const clave of claves()) if (!(clave in copia.datos)) removeItem(clave);
  let total = 0;
  for (const [clave, valor] of Object.entries(copia.datos)) {
    if (!clave.startsWith(PREFIJO) || typeof valor !== "string") continue;
    setItem(clave, valor);
    total += 1;
  }
  await volcar();
  return total;
}

export function carpetaDatos(): string {
  return carpeta;
}

export function guardaEnDisco(): boolean {
  return enDisco;
}

export async function abrirCarpeta(copias = false): Promise<void> {
  if (isTauri()) await invoke("datos_abrir_carpeta", { copias });
}
