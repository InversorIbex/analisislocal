import { useEffect, useRef, useState, type RefObject } from "react";
import type { IChartApi } from "lightweight-charts";
import { IconoCerrar } from "@/components/icons/Icons";
import { formatoFecha } from "@/lib/chart/format";
import { useChartSession } from "@/state/chartSession";
import {
  VELOCIDADES,
  cancelarEleccion,
  elegirInicio,
  fijarCorte,
  fijarIntervalo,
  fijarReproduciendo,
  salirRepeticion,
  useRepeticion,
} from "@/state/repeticion";
import type { Vela } from "@/types/market";

import { tr } from "@/i18n";

/** Capa sobre el gráfico mientras eliges la vela desde la que empieza la repetición. */
export function SelectorInicioRepeticion({ graficoRef, velas }: { graficoRef: RefObject<IChartApi | null>; velas: Vela[] }) {
  const [x, setX] = useState<number | null>(null);
  const capaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const alTeclear = (evento: KeyboardEvent) => {
      if (evento.key === "Escape") cancelarEleccion();
    };
    window.addEventListener("keydown", alTeclear);
    return () => window.removeEventListener("keydown", alTeclear);
  }, []);

  const anchoEscala = () => graficoRef.current?.timeScale().width() ?? 0;
  const posicion = (clientX: number) => {
    const caja = capaRef.current?.getBoundingClientRect();
    if (!caja) return null;
    return Math.min(anchoEscala(), Math.max(0, clientX - caja.left));
  };

  return (
    <div
      ref={capaRef}
      className="absolute inset-0 z-30 cursor-crosshair"
      onMouseMove={(evento) => setX(posicion(evento.clientX))}
      onMouseLeave={() => setX(null)}
      onClick={(evento) => {
        const grafico = graficoRef.current;
        const px = posicion(evento.clientX);
        if (!grafico || px === null || velas.length === 0) return;
        const logico = grafico.timeScale().coordinateToLogical(px);
        if (logico === null) return;
        const indice = Math.min(velas.length - 1, Math.max(1, Math.round(Number(logico))));
        const vela = velas[indice];
        if (vela) fijarCorte(Number(vela.time));
      }}
    >
      {x !== null ? (
        <>
          <div className="pointer-events-none absolute top-0 bottom-7 border-l-2 border-dashed border-tv-accent" style={{ left: x }} />
          <div
            className="pointer-events-none absolute top-0 bottom-7 bg-black/35"
            style={{ left: x, width: Math.max(0, anchoEscala() - x) }}
          />
        </>
      ) : null}
      <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 rounded-md border border-tv-accent/60 bg-tv-panel/95 px-3 py-1.5 text-[12px] shadow-lg">
        <b>{tr("Repetición:")}</b> {" "}{tr("haz clic en la vela desde la que quieres empezar ·")}{" "} <span className="text-tv-muted">{tr("Esc cancela")}</span>
      </div>
    </div>
  );
}

/** Mandos de la repetición: elegir inicio, vela atrás/adelante, reproducir, velocidad y salir. */
export function BarraRepeticion({ velas }: { velas: Vela[] }) {
  const repeticion = useRepeticion();
  const { estado } = useChartSession();
  const { corte, reproduciendo, intervalo } = repeticion;

  const indiceCorte = () => {
    if (corte === null) return -1;
    let indice = velas.length - 1;
    while (indice > 0 && Number(velas[indice]?.time) > corte) indice--;
    return indice;
  };
  const moverRef = useRef<(paso: number) => boolean>(() => false);
  moverRef.current = (paso) => {
    if (corte === null) return false;
    const destino = velas[indiceCorte() + paso];
    if (!destino || indiceCorte() + paso < 1) return false;
    fijarCorte(Number(destino.time));
    return true;
  };

  // Reproducción automática: avanza una vela cada `intervalo` ms y se para al llegar al final.
  useEffect(() => {
    if (!reproduciendo || corte === null) return;
    const temporizador = window.setInterval(() => {
      if (!moverRef.current(1)) fijarReproduciendo(false);
    }, intervalo);
    return () => window.clearInterval(temporizador);
  }, [reproduciendo, intervalo, corte === null]);

  // Atajos: Mayús+→ avanza, Mayús+← retrocede, Mayús+Espacio reproduce/pausa.
  useEffect(() => {
    const alTeclear = (evento: KeyboardEvent) => {
      const destino = evento.target as HTMLElement | null;
      if (!evento.shiftKey || destino?.closest("input, textarea, select, [contenteditable]")) return;
      if (evento.key === "ArrowRight") moverRef.current(1);
      else if (evento.key === "ArrowLeft") moverRef.current(-1);
      else if (evento.key === " ") fijarReproduciendo(!reproduciendo);
      else return;
      evento.preventDefault();
    };
    window.addEventListener("keydown", alTeclear);
    return () => window.removeEventListener("keydown", alTeclear);
  }, [reproduciendo]);

  const sinCorte = corte === null;
  const alFinal = !sinCorte && indiceCorte() >= velas.length - 1;
  const boton =
    "flex h-7 min-w-7 items-center justify-center rounded px-1.5 text-tv-text hover:bg-tv-hover disabled:cursor-default disabled:opacity-40 disabled:hover:bg-transparent";

  return (
    <div className="absolute bottom-9 left-1/2 z-30 flex -translate-x-1/2 items-center gap-1 rounded-md border border-tv-border bg-tv-panel/95 px-2 py-1 text-[12px] shadow-2xl shadow-black/50">
      <span className="mr-1 font-semibold text-tv-accent">{tr("Repetición")}</span>
      <button type="button" className={boton} title={tr("Elegir la vela de inicio")} onClick={elegirInicio}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
          <path d="M12 3v18M5 12h4M15 12h4" />
        </svg>
      </button>
      <button type="button" className={boton} title={tr("Vela anterior (Mayús+←)")} disabled={sinCorte} onClick={() => moverRef.current(-1)}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M6 5h2v14H6zM19 5v14L9 12z" />
        </svg>
      </button>
      <button
        type="button"
        className={boton}
        title={reproduciendo ? tr("Pausa (Mayús+Espacio)") : tr("Reproducir (Mayús+Espacio)")}
        disabled={sinCorte || (alFinal && !reproduciendo)}
        onClick={() => fijarReproduciendo(!reproduciendo)}
      >
        {reproduciendo ? (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M6 5h4v14H6zM14 5h4v14h-4z" />
          </svg>
        ) : (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M7 5v14l12-7z" />
          </svg>
        )}
      </button>
      <button type="button" className={boton} title={tr("Vela siguiente (Mayús+→)")} disabled={sinCorte || alFinal} onClick={() => moverRef.current(1)}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M16 5h2v14h-2zM5 5v14l10-7z" />
        </svg>
      </button>
      <select
        className="h-7 rounded border border-tv-border bg-tv-panel px-1 text-tv-text"
        title={tr("Velocidad")}
        value={intervalo}
        onChange={(evento) => fijarIntervalo(Number(evento.target.value))}
      >
        {VELOCIDADES.map((velocidad) => (
          <option key={velocidad.ms} value={velocidad.ms}>
            {velocidad.etiqueta}
          </option>
        ))}
      </select>
      <span className="mx-1 min-w-[96px] text-center text-tv-muted tabular-nums">
        {sinCorte ? tr("Elige inicio") : formatoFecha(corte, estado.temporalidad)}
      </span>
      <button type="button" className={boton} title={tr("Salir de la repetición")} onClick={salirRepeticion}>
        <IconoCerrar size={14} />
      </button>
    </div>
  );
}
