import { useState } from "react";
import { IconoCerrar } from "@/components/icons/Icons";
import { condicionInicial, EditorCondicion } from "@/components/ui/EditorCondicion";
import { describirCondicion, FILTROS_RAPIDOS, type Condicion } from "@/lib/condiciones";

import { tr } from "@/i18n";

const campo = "h-8 w-full rounded border border-tv-border bg-tv-panel px-2 text-[12px] outline-none focus:border-tv-accent";

/** Lista de condiciones (todas a la vez): cada una se edita al pulsarla; se añaden rápidas o personalizadas. */
export function ListaCondiciones({ condiciones, onCambiar }: { condiciones: Condicion[]; onCambiar: (lista: Condicion[]) => void }) {
  const [editando, setEditando] = useState<number | null>(null);
  return (
    <div className="flex flex-col gap-1.5">
      {condiciones.map((condicion, indice) => (
        <div key={indice} className="rounded border border-tv-border">
          <div className="flex items-center gap-1 px-2 py-1.5">
            <button
              type="button"
              className="min-w-0 flex-1 truncate text-left hover:text-tv-accent"
              title={tr("Editar condición")}
              onClick={() => setEditando(editando === indice ? null : indice)}
            >
              {indice > 0 ? <span className="text-tv-muted">y </span> : null}
              {describirCondicion(condicion)}
            </button>
            <button
              type="button"
              aria-label={tr("Quitar condición")}
              className="text-tv-muted hover:text-tv-down"
              onClick={() => {
                onCambiar(condiciones.filter((_, i) => i !== indice));
                setEditando(null);
              }}
            >
              <IconoCerrar size={12} />
            </button>
          </div>
          {editando === indice ? (
            <div className="border-t border-tv-border p-2">
              <EditorCondicion
                condicion={condicion}
                onCambiar={(nueva) => onCambiar(condiciones.map((c, i) => (i === indice ? nueva : c)))}
              />
            </div>
          ) : null}
        </div>
      ))}
      <div className="flex gap-2">
        <select
          className={`${campo} flex-1`}
          value=""
          onChange={(e) => {
            const filtro = FILTROS_RAPIDOS.find((item) => item.id === e.target.value);
            if (filtro) onCambiar([...condiciones, ...filtro.condiciones]);
          }}
        >
          <option value="">{tr("+ Añadir condición rápida…")}</option>
          {FILTROS_RAPIDOS.map((filtro) => (
            <option key={filtro.id} value={filtro.id}>
              {filtro.etiqueta}
            </option>
          ))}
        </select>
        <button
          type="button"
          className="shrink-0 rounded border border-tv-border px-2 hover:bg-tv-hover"
          onClick={() => {
            onCambiar([...condiciones, condicionInicial()]);
            setEditando(condiciones.length);
          }}
        >
          {tr("+ Personalizada")}
        </button>
      </div>
    </div>
  );
}
