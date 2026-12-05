import { useRef } from "react";
import { IconoHerramienta } from "@/components/icons/Icons";
import { nombreHerramienta } from "@/data/tools";
import { useChartSession } from "@/state/chartSession";
import { fijarPosicionFavoritas, useFavoritas, usePosicionFavoritas } from "@/state/favoritas";

import { tr } from "@/i18n";

/**
 * Barra flotante con las herramientas favoritas (las marcadas con ★ en los
 * desplegables de la izquierda). Se arrastra por el asa de la izquierda y
 * recuerda dónde la dejaste.
 */
export function BarraFavoritas() {
  const favoritas = useFavoritas();
  const posicion = usePosicionFavoritas();
  const { herramienta, setHerramienta } = useChartSession();
  const cajaRef = useRef<HTMLDivElement>(null);
  if (favoritas.length === 0) return null;

  const arrastrar = (evento: React.PointerEvent) => {
    const caja = cajaRef.current;
    const padre = caja?.parentElement;
    if (!caja || !padre) return;
    evento.preventDefault();
    const inicio = { x: evento.clientX, y: evento.clientY };
    const origen = { x: caja.offsetLeft, y: caja.offsetTop };
    const mover = (e: PointerEvent) => {
      const x = Math.max(0, Math.min(padre.clientWidth - caja.offsetWidth, origen.x + e.clientX - inicio.x));
      const y = Math.max(0, Math.min(padre.clientHeight - caja.offsetHeight, origen.y + e.clientY - inicio.y));
      caja.style.left = `${x}px`;
      caja.style.top = `${y}px`;
      caja.style.transform = "none";
    };
    const soltar = () => {
      window.removeEventListener("pointermove", mover);
      window.removeEventListener("pointerup", soltar);
      fijarPosicionFavoritas({ x: caja.offsetLeft, y: caja.offsetTop });
    };
    window.addEventListener("pointermove", mover);
    window.addEventListener("pointerup", soltar);
  };

  return (
    <div
      ref={cajaRef}
      data-popup-barra
      className="absolute z-20 flex items-center gap-0.5 rounded-md border border-tv-border bg-tv-panel p-0.5 shadow-xl shadow-black/40"
      style={posicion ? { left: posicion.x, top: posicion.y } : { left: "50%", top: 6, transform: "translateX(-50%)" }}
      onPointerDown={(evento) => evento.stopPropagation()}
    >
      <span
        title={tr("Arrastra para mover la barra")}
        onPointerDown={arrastrar}
        className="flex h-8 w-3 cursor-grab items-center justify-center text-tv-muted"
      >
        <svg width="6" height="14" viewBox="0 0 6 14" aria-hidden="true">
          {[1, 5, 9, 13].map((y) => (
            <g key={y}>
              <circle cx="1.5" cy={y} r="1" fill="currentColor" />
              <circle cx="4.5" cy={y} r="1" fill="currentColor" />
            </g>
          ))}
        </svg>
      </span>
      {favoritas.map((id) => (
        <button
          key={id}
          type="button"
          title={nombreHerramienta(id)}
          aria-label={nombreHerramienta(id)}
          aria-pressed={herramienta === id}
          onClick={() => setHerramienta(herramienta === id ? "crosshair" : id)}
          className={`flex h-8 w-8 items-center justify-center rounded ${
            herramienta === id ? "bg-tv-hover text-tv-accent" : "text-tv-muted hover:bg-tv-hover hover:text-tv-text"
          }`}
        >
          <IconoHerramienta id={id} size={20} />
        </button>
      ))}
    </div>
  );
}
