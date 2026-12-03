import { useChartSession } from "@/state/chartSession";
import type { EscalaId } from "@/types/chart";

const OPCIONES: { id: EscalaId; etiqueta: string; titulo: string }[] = [
  { id: "normal", etiqueta: "Normal", titulo: "Escala normal" },
  { id: "percentage", etiqueta: "%", titulo: "Escala porcentual" },
  { id: "logarithmic", etiqueta: "Log", titulo: "Escala logarítmica" },
];

/** Selector de escala del eje de precios, en la esquina inferior derecha (fila del eje de tiempo). */
export function ControlEscala() {
  const { estado, cambiar } = useChartSession();

  return (
    <div
      className="pointer-events-auto absolute right-1 bottom-1 z-20 flex h-[22px] overflow-hidden rounded border border-tv-border shadow-lg"
      data-escala={estado.escala}
    >
      {OPCIONES.map((opcion) => {
        const activo = estado.escala === opcion.id;
        return (
          <button
            key={opcion.id}
            type="button"
            aria-label={opcion.titulo}
            aria-pressed={activo}
            title={opcion.titulo}
            onClick={() => cambiar({ escala: opcion.id })}
            className={`px-2 text-[11px] leading-none ${
              activo ? "bg-tv-accent font-semibold text-white" : "bg-tv-panel text-tv-muted hover:bg-tv-hover hover:text-tv-text"
            }`}
          >
            {opcion.etiqueta}
          </button>
        );
      })}
    </div>
  );
}
