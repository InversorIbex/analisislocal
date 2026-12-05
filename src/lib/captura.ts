import { invoke, isTauri } from "@tauri-apps/api/core";

import { tr } from "@/i18n";

/**
 * Captura del gráfico activo. El gráfico registra aquí la función que genera
 * la imagen (lightweight-charts ya incluye dibujos e indicadores en el lienzo).
 */
let generador: (() => HTMLCanvasElement | null) | null = null;

export function registrarCaptura(fn: (() => HTMLCanvasElement | null) | null) {
  generador = fn;
}

/** Hace la captura, la copia al portapapeles y la guarda. Devuelve dónde quedó. */
export async function capturarGrafico(): Promise<string> {
  const lienzo = generador?.();
  if (!lienzo) throw new Error(tr("No hay ningún gráfico que capturar."));
  const blob = await new Promise<Blob | null>((resolver) => lienzo.toBlob(resolver, "image/png"));
  if (!blob) throw new Error(tr("No se ha podido crear la imagen."));
  let copiada = false;
  try {
    await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
    copiada = true;
  } catch {
    // Sin permiso de portapapeles: al menos se guarda el archivo.
  }
  const sello = new Date().toISOString().slice(0, 19).replace(/[-:]/g, "").replace("T", "-");
  const nombre = `VistaLocal-${sello}`;
  let destino: string;
  if (isTauri()) {
    const bytes = Array.from(new Uint8Array(await blob.arrayBuffer()));
    destino = await invoke<string>("captura_guardar", { nombre, contenido: bytes });
  } else {
    const enlace = document.createElement("a");
    enlace.href = URL.createObjectURL(blob);
    enlace.download = `${nombre}.png`;
    enlace.click();
    URL.revokeObjectURL(enlace.href);
    destino = tr("{0}.png (Descargas)", nombre);
  }
  return copiada ? tr("Copiada al portapapeles y guardada en {0}", destino) : tr("Guardada en {0}", destino);
}
