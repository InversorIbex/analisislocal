import { useChartSession } from "@/state/chartSession";
import { fijarAjusteDividendos, useAjusteDividendos } from "@/state/preferencias";
import type { EscalaId } from "@/types/chart";

import { tr } from "@/i18n";

const OPCIONES: { id: EscalaId; etiqueta: string; titulo: string }[] = [
  { id: "normal", etiqueta: tr("Normal"), titulo: tr("Escala normal") },
  { id: "percentage", etiqueta: "%", titulo: tr("Escala porcentual") },
  { id: "logarithmic", etiqueta: tr("Log"), titulo: tr("Escala logarítmica") },
];

/** Selector de escala del eje de precios, en la esquina inferior derecha (fila del eje de tiempo). */
export function ControlEscala() {
  const { estado, cambiar } = useChartSession();
  const ajuste = useAjusteDividendos();
  const conAjuste = estado.temporalidad === "1D" || estado.temporalidad === "1W" || estado.temporalidad === "1M";

  return (
    <div className="pointer-events-none absolute right-1 bottom-1 z-20 flex items-center gap-1">
      <button
        type="button"
        aria-pressed={ajuste}
        onClick={() => fijarAjusteDividendos(!ajuste)}
        title={
          ajuste
            ? tr("Precios ajustados por dividendos (rentabilidad total). Pulsa para ver los precios reales sin ajustar.")
            : tr("Precios reales, sin ajustar por dividendos. Pulsa para ajustarlos.")
        }
        className={`pointer-events-auto h-[22px] rounded border px-2 text-[11px] leading-none font-semibold shadow-lg ${
          ajuste ? "border-tv-accent bg-tv-accent text-white" : "border-tv-border bg-tv-panel text-tv-muted hover:text-tv-text"
        } ${conAjuste ? "" : "opacity-50"}`}
      >
        ADJ
      </button>
    <div
      className="pointer-events-auto flex h-[22px] overflow-hidden rounded border border-tv-border shadow-lg"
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
    </div>
  );
}
