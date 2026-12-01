import { useEffect, useState } from "react";
import { nombreHerramienta } from "@/data/tools";
import { formatoCambio, formatoPrecio } from "@/lib/chart/format";
import { obtenerInfoApp } from "@/lib/tauri/commands";
import { useCarga } from "@/state/carga";
import { useChartSession } from "@/state/chartSession";
import { useLectura } from "@/state/lectura";
import { etiquetaEscala } from "@/types/chart";

export function StatusBar() {
  const { estado, herramienta } = useChartSession();
  const lectura = useLectura();
  const carga = useCarga();
  const [info, setInfo] = useState("VistaLocal 0.1.0");
  const alcista = lectura.cambio >= 0;
  const herramientaActiva = herramienta !== "crosshair" && herramienta !== "cursor";

  useEffect(() => {
    void obtenerInfoApp().then((texto) => {
      if (texto) setInfo(texto);
    });
  }, []);

  return (
    <footer className="flex h-[26px] shrink-0 items-center gap-3 border-t border-tv-border bg-tv-bg px-3 text-[11px] text-tv-muted">
      <span className="tabular-nums text-tv-text">{lectura.tiempoTexto}</span>
      <span className="tabular-nums text-tv-text">{formatoPrecio.format(lectura.close)}</span>
      <span className={`tabular-nums ${alcista ? "text-tv-up" : "text-tv-down"}`}>
        {formatoCambio.format(lectura.cambio)} ({formatoCambio.format(lectura.cambioPct)}%)
      </span>
      <span className={carga.fase === "error" ? "text-tv-down" : ""}>{carga.texto}</span>
      {herramientaActiva ? (
        <span className="text-tv-text">
          {nombreHerramienta(herramienta)}
          <span className="text-tv-muted"> · Esc para la cruz</span>
        </span>
      ) : null}
      <span className="ml-auto">{etiquetaEscala(estado.escala)}</span>
      <span>UTC</span>
      <span>{info}</span>
    </footer>
  );
}
