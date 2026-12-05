import { COLORES_DIBUJO } from "@/types/drawing";

import { tr } from "@/i18n";

/** Rejilla de colores con un selector libre al final para cualquier otro tono. */
export function PaletaColores({ valor, onCambiar }: { valor: string; onCambiar: (color: string) => void }) {
  const personalizado = !COLORES_DIBUJO.some((color) => color.toLowerCase() === valor.toLowerCase());
  return (
    <div>
      <div className="grid grid-cols-10 gap-1">
        {COLORES_DIBUJO.map((color) => {
          const activo = color.toLowerCase() === valor.toLowerCase();
          return (
            <button
              key={color}
              type="button"
              aria-label={tr("Color {0}", color)}
              title={color}
              onClick={() => onCambiar(color)}
              className={`h-[18px] w-[18px] rounded-[3px] border transition-transform hover:scale-110 ${
                activo ? "border-tv-text ring-1 ring-tv-text" : "border-black/20"
              }`}
              style={{ background: color }}
            />
          );
        })}
      </div>
      <label className="mt-2 flex cursor-pointer items-center gap-2 text-[12px] text-tv-muted hover:text-tv-text">
        <span
          className={`relative h-[18px] w-[18px] overflow-hidden rounded-[3px] border ${
            personalizado ? "border-tv-text ring-1 ring-tv-text" : "border-tv-border"
          }`}
          style={{ background: personalizado ? valor : "conic-gradient(red, yellow, lime, cyan, blue, magenta, red)" }}
        >
          <input
            type="color"
            value={/^#[0-9a-f]{6}$/i.test(valor) ? valor : "#2962ff"}
            onChange={(evento) => onCambiar(evento.target.value)}
            className="absolute inset-0 cursor-pointer opacity-0"
          />
        </span>
        {tr("Color personalizado")}
      </label>
    </div>
  );
}
