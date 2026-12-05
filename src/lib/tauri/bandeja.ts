import { invoke, isTauri } from "@tauri-apps/api/core";
import { volcar } from "@/lib/almacen";

import { tr } from "@/i18n";

/**
 * Segundo plano: con alertas activas, cerrar la ventana la esconde en la
 * bandeja del sistema y las alertas siguen funcionando. Sin alertas, cerrar
 * cierra la app como siempre.
 */
let segundoPlano = false;
let avisado = false;

export function avisarSegundoPlano(activo: boolean) {
  segundoPlano = activo;
}

/**
 * Se llama al pedir cerrar la ventana. Devuelve true si la ventana se ha
 * escondido en la bandeja (y no hay que cerrar la app).
 */
export async function esconderEnBandeja(): Promise<boolean> {
  if (!isTauri() || !segundoPlano) return false;
  const { getCurrentWindow } = await import("@tauri-apps/api/window");
  await getCurrentWindow().hide();
  if (!avisado) {
    avisado = true;
    try {
      const { isPermissionGranted, sendNotification } = await import("@tauri-apps/plugin-notification");
      if (await isPermissionGranted()) {
        sendNotification({
          title: tr("VistaLocal sigue vigilando tus alertas"),
          body: tr("Está en la bandeja del sistema, junto al reloj. Para cerrarla del todo: clic derecho en su icono → Salir."),
        });
      }
    } catch {
      // Sin notificación: la app sigue en la bandeja igualmente.
    }
  }
  return true;
}

/** «Salir» desde el menú de la bandeja: guarda lo pendiente y cierra la app. */
export async function escucharSalida(): Promise<void> {
  if (!isTauri()) return;
  const { listen } = await import("@tauri-apps/api/event");
  await listen("vistalocal://salir", async () => {
    await volcar().catch(() => undefined);
    await invoke("salir_app");
  });
}
