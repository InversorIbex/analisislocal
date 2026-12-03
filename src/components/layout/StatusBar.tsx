import { useEffect, useState } from "react";
import { abrirAvisoLegal, IndicadorGuardado } from "@/components/layout/Avisos";
import { nombreHerramienta } from "@/data/tools";
import { formatoCambio, formatoPrecio } from "@/lib/chart/format";
import { obtenerInfoApp } from "@/lib/tauri/commands";
import {
  actualizarAhora,
  alternarActualizacion,
  periodoActualizacion,
  useActualizacion,
} from "@/state/actualizacion";
import { useCarga } from "@/state/carga";
import { useChartSession } from "@/state/chartSession";
import { useLectura } from "@/state/lectura";
import { etiquetaEscala, type TemporalidadId } from "@/types/chart";

export function StatusBar() {
  const { estado, herramienta } = useChartSession();
  const lectura = useLectura();
  const carga = useCarga();
  const [info, setInfo] = useState("VistaLocal 0.3.0");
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
      {carga.fase === "error" ? (
        <span className="text-tv-down">{carga.texto}</span>
      ) : carga.fase === "sin-conexion" ? (
        <span className="text-[#f7a600]">⚠ {carga.texto}</span>
      ) : (
        <EnDirecto temporalidad={estado.temporalidad} cargando={carga.fase === "cargando"} />
      )}
      {herramientaActiva ? (
        <span className="text-tv-text">
          {nombreHerramienta(herramienta)}
          <span className="text-tv-muted"> · Esc para la cruz</span>
        </span>
      ) : null}
      <span className="ml-auto">
        <IndicadorGuardado />
      </span>
      <button type="button" className="hover:text-tv-text" onClick={abrirAvisoLegal}>
        Aviso legal
      </button>
      <span>{etiquetaEscala(estado.escala)}</span>
      <span>UTC</span>
      <span>{info}</span>
    </footer>
  );
}

function textoPeriodo(ms: number): string {
  return ms < 60_000 ? `${ms / 1000} s` : `${ms / 60_000} min`;
}

function hace(ms: number): string {
  const segundos = Math.max(0, Math.round(ms / 1000));
  if (segundos < 5) return "ahora mismo";
  if (segundos < 60) return `hace ${segundos} s`;
  const minutos = Math.floor(segundos / 60);
  if (minutos < 60) return `hace ${minutos} min`;
  return `hace ${Math.floor(minutos / 60)} h`;
}

/** Estado de la actualización automática: punto verde «En directo», última hora, pausa y refresco manual. */
function EnDirecto({ temporalidad, cargando }: { temporalidad: TemporalidadId; cargando: boolean }) {
  const actualizacion = useActualizacion();
  const [ahora, setAhora] = useState(() => Date.now());
  useEffect(() => {
    const reloj = window.setInterval(() => setAhora(Date.now()), 1000);
    return () => window.clearInterval(reloj);
  }, []);

  const periodo = periodoActualizacion(temporalidad);
  const hora = actualizacion.ultima
    ? new Date(actualizacion.ultima).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit", second: "2-digit" })
    : null;
  const restante = actualizacion.proxima ? Math.max(0, Math.ceil((actualizacion.proxima - ahora) / 1000)) : null;
  const ayuda = [
    actualizacion.activa
      ? `Los precios se actualizan solos cada ${textoPeriodo(periodo)} en esta temporalidad.`
      : "Actualización automática en pausa.",
    hora ? `Última actualización: ${hora}.` : "",
    "Datos de Yahoo Finance: según el mercado pueden llegar con unos 15 min de retraso.",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <span className="flex items-center gap-1.5" title={ayuda}>
      <span className="relative flex h-2 w-2">
        {actualizacion.activa && !actualizacion.error ? (
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-tv-up opacity-60" />
        ) : null}
        <span
          className={`relative inline-flex h-2 w-2 rounded-full ${
            actualizacion.error ? "bg-tv-down" : actualizacion.activa ? "bg-tv-up" : "bg-tv-muted"
          }`}
        />
      </span>
      {cargando ? (
        <span>Cargando…</span>
      ) : actualizacion.error ? (
        <span className="text-tv-down">
          No se pudo actualizar{restante !== null && actualizacion.activa ? ` · reintento en ${restante} s` : ""}
        </span>
      ) : (
        <span className={actualizacion.activa ? "text-tv-text" : ""}>
          {actualizacion.activa ? "En directo" : "En pausa"}
          {actualizacion.ultima ? (
            <span className="text-tv-muted"> · actualizado {hace(ahora - actualizacion.ultima)}</span>
          ) : null}
          {actualizacion.activa ? <span className="text-tv-muted"> · cada {textoPeriodo(periodo)}</span> : null}
        </span>
      )}
      <button
        type="button"
        aria-label="Actualizar ahora"
        title="Actualizar ahora"
        onClick={actualizarAhora}
        disabled={actualizacion.actualizando || cargando}
        className="ml-0.5 flex h-[18px] w-[18px] items-center justify-center rounded hover:bg-tv-hover hover:text-tv-text disabled:opacity-50"
      >
        <svg
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          className={actualizacion.actualizando ? "animate-spin" : ""}
          aria-hidden="true"
        >
          <path d="M20 12a8 8 0 1 1-2.3-5.6" />
          <path d="M20 4v5h-5" />
        </svg>
      </button>
      <button
        type="button"
        aria-label={actualizacion.activa ? "Pausar actualización automática" : "Reanudar actualización automática"}
        title={actualizacion.activa ? "Pausar actualización automática" : "Reanudar actualización automática"}
        onClick={alternarActualizacion}
        className="flex h-[18px] w-[18px] items-center justify-center rounded hover:bg-tv-hover hover:text-tv-text"
      >
        {actualizacion.activa ? (
          <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
            <rect x="1.5" y="1" width="2.5" height="8" fill="currentColor" />
            <rect x="6" y="1" width="2.5" height="8" fill="currentColor" />
          </svg>
        ) : (
          <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
            <path d="M2 1v8l7-4Z" fill="currentColor" />
          </svg>
        )}
      </button>
    </span>
  );
}
