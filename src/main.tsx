import React from "react";
import ReactDOM from "react-dom/client";
import { isTauri } from "@tauri-apps/api/core";
import { iniciarAlmacen, volcar } from "@/lib/almacen";
import { cargarIdioma } from "@/i18n";
import "./index.css";

/**
 * Primero se cargan los datos del usuario (archivos en Documentos/VistaLocal);
 * después se importa la app, porque varios módulos leen sus ajustes al cargarse.
 */
async function arrancar() {
  await iniciarAlmacen();
  await cargarIdioma();
  await import("./state/tema");
  const { default: App } = await import("./App");

  // Antes de cerrar o recargar, se escribe en disco lo que quede pendiente.
  window.addEventListener("pagehide", () => void volcar());
  if (isTauri()) {
    const { getCurrentWindow } = await import("@tauri-apps/api/window");
    const { escucharSalida, esconderEnBandeja } = await import("@/lib/tauri/bandeja");
    await escucharSalida();
    await getCurrentWindow().onCloseRequested(async (evento) => {
      await volcar();
      // Con alertas activas la ventana se esconde en la bandeja en vez de cerrarse.
      if (await esconderEnBandeja()) evento.preventDefault();
    });
  }

  ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  );
}

void arrancar();
