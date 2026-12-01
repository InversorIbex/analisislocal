import { invoke, isTauri } from "@tauri-apps/api/core";

export async function obtenerInfoApp(): Promise<string | null> {
  if (!isTauri()) return null;
  return invoke<string>("app_info");
}

export async function alternarPantallaCompleta(): Promise<boolean> {
  if (isTauri()) {
    const { getCurrentWindow } = await import("@tauri-apps/api/window");
    const ventana = getCurrentWindow();
    const activa = await ventana.isFullscreen();
    await ventana.setFullscreen(!activa);
    return !activa;
  }
  if (document.fullscreenElement) {
    await document.exitFullscreen();
    return false;
  }
  await document.documentElement.requestFullscreen();
  return true;
}
