import { IconoCheck } from "@/components/icons/Icons";
import type { EditorTexto, MenuContexto } from "@/components/chart/useDibujos";
import { useChartSession } from "@/state/chartSession";
import type { EscalaId } from "@/types/chart";
import { COLORES_DIBUJO, type EstiloDibujo, type EstiloLinea } from "@/types/drawing";

const ESCALAS_EJE: { id: EscalaId; etiqueta: string }[] = [
  { id: "normal", etiqueta: "Escala normal" },
  { id: "logarithmic", etiqueta: "Escala logarítmica" },
  { id: "percentage", etiqueta: "Escala porcentual" },
];

const TRAZOS: { id: EstiloLinea; etiqueta: string }[] = [
  { id: "solid", etiqueta: "Continua" },
  { id: "dashed", etiqueta: "Discontinua" },
  { id: "dotted", etiqueta: "Punteada" },
];

export function MenuDibujo({
  menu,
  onCerrar,
  onCopiar,
  onPegar,
  puedePegar,
}: {
  menu: MenuContexto;
  onCerrar: () => void;
  onCopiar: () => void;
  onPegar: () => void;
  puedePegar: boolean;
}) {
  const left = Math.max(8, Math.min(menu.x, window.innerWidth - 240));
  const top = Math.max(8, Math.min(menu.y, window.innerHeight - (menu.tipo === "dibujo" ? 380 : 160)));

  return (
    <div
      data-popup
      className="fixed z-50 w-56 rounded-md border border-tv-border bg-tv-panel py-2 shadow-2xl shadow-black/50"
      style={{ left, top }}
      onPointerDown={(evento) => evento.stopPropagation()}
    >
      {menu.tipo === "escala" ? (
        <MenuEscala onCerrar={onCerrar} />
      ) : (
        <MenuEstilo id={menu.id} onCerrar={onCerrar} onCopiar={onCopiar} onPegar={onPegar} puedePegar={puedePegar} />
      )}
    </div>
  );
}

function MenuEscala({ onCerrar }: { onCerrar: () => void }) {
  const { estado, cambiar } = useChartSession();
  return (
    <>
      <p className="px-3 pb-1 text-[11px] tracking-wide text-tv-muted uppercase">Eje de precios</p>
      {ESCALAS_EJE.map((opcion) => (
        <button
          key={opcion.id}
          type="button"
          className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-[13px] hover:bg-tv-hover"
          onClick={() => {
            cambiar({ escala: opcion.id });
            onCerrar();
          }}
        >
          <span className="flex h-4 w-4 items-center justify-center text-tv-accent">
            {estado.escala === opcion.id ? <IconoCheck size={14} /> : null}
          </span>
          {opcion.etiqueta}
        </button>
      ))}
    </>
  );
}

function MenuEstilo({
  id,
  onCerrar,
  onCopiar,
  onPegar,
  puedePegar,
}: {
  id: string;
  onCerrar: () => void;
  onCopiar: () => void;
  onPegar: () => void;
  puedePegar: boolean;
}) {
  const { estado, actualizarDibujo, eliminarDibujo } = useChartSession();
  const dibujo = estado.dibujos.find((item) => item.id === id);
  if (!dibujo) return null;

  const cambiarEstilo = (parcial: Partial<EstiloDibujo>) => {
    actualizarDibujo(dibujo.id, { estilo: { ...dibujo.estilo, ...parcial } });
  };

  return (
    <>
      <p className="px-3 pb-1 text-[11px] tracking-wide text-tv-muted uppercase">Estilo</p>
      <div className="flex gap-1 px-3 py-1">
        {COLORES_DIBUJO.map((color) => (
          <button
            key={color}
            type="button"
            aria-label={`Color ${color}`}
            className={`h-5 w-5 rounded-full border ${dibujo.estilo.color === color ? "border-white" : "border-transparent"}`}
            style={{ background: color }}
            onClick={() => cambiarEstilo({ color })}
          />
        ))}
      </div>
      <div className="mt-1 flex gap-1 px-3">
        {[1, 2, 3, 4].map((grosor) => (
          <button
            key={grosor}
            type="button"
            aria-label={`Grosor ${grosor}`}
            onClick={() => cambiarEstilo({ grosor })}
            className={`flex h-7 flex-1 items-center justify-center rounded ${
              dibujo.estilo.grosor === grosor ? "bg-tv-hover" : "hover:bg-tv-hover"
            }`}
          >
            <span className="w-4 rounded-full bg-tv-text" style={{ height: grosor }} />
          </button>
        ))}
      </div>
      <div className="mt-1 flex gap-1 px-3">
        {TRAZOS.map((trazo) => (
          <button
            key={trazo.id}
            type="button"
            onClick={() => cambiarEstilo({ estilo: trazo.id })}
            className={`flex-1 rounded px-1 py-1 text-[11px] ${
              dibujo.estilo.estilo === trazo.id ? "bg-tv-hover text-tv-text" : "text-tv-muted hover:bg-tv-hover"
            }`}
          >
            {trazo.etiqueta}
          </button>
        ))}
      </div>
      <label className="mt-2 flex items-center gap-2 px-3 text-[12px] text-tv-muted">
        Opacidad
        <input
          type="range"
          min={20}
          max={100}
          value={dibujo.estilo.opacidad}
          onChange={(evento) => cambiarEstilo({ opacidad: Number(evento.target.value) })}
          className="flex-1 accent-tv-accent"
        />
      </label>
      <div className="mx-3 my-2 h-px bg-tv-border" />
      <button
        type="button"
        className="block w-full px-3 py-1.5 text-left text-[13px] hover:bg-tv-hover"
        onClick={() => {
          onCopiar();
          onCerrar();
        }}
      >
        Copiar
      </button>
      <button
        type="button"
        disabled={!puedePegar}
        className="block w-full px-3 py-1.5 text-left text-[13px] hover:bg-tv-hover disabled:opacity-40"
        onClick={() => {
          onPegar();
          onCerrar();
        }}
      >
        Pegar
      </button>
      <button
        type="button"
        className="block w-full px-3 py-1.5 text-left text-[13px] hover:bg-tv-hover"
        onClick={() => actualizarDibujo(dibujo.id, { bloqueado: !dibujo.bloqueado })}
      >
        {dibujo.bloqueado ? "Desbloquear" : "Bloquear"}
      </button>
      <button
        type="button"
        className="block w-full px-3 py-1.5 text-left text-[13px] text-tv-down hover:bg-tv-hover"
        onClick={() => {
          eliminarDibujo(dibujo.id);
          onCerrar();
        }}
      >
        Eliminar
      </button>
    </>
  );
}

export function EditorAnotacion({
  editor,
  onValor,
  onConfirmar,
  onCancelar,
}: {
  editor: EditorTexto;
  onValor: (valor: string) => void;
  onConfirmar: () => void;
  onCancelar: () => void;
}) {
  const comun = {
    autoFocus: true,
    value: editor.valor,
    onChange: (evento: { target: { value: string } }) => onValor(evento.target.value),
    onKeyDown: (evento: { key: string; preventDefault: () => void; stopPropagation: () => void }) => {
      evento.stopPropagation();
      if (evento.key === "Enter" && editor.tipo === "text") {
        evento.preventDefault();
        onConfirmar();
      }
      if (evento.key === "Escape") {
        evento.preventDefault();
        onCancelar();
      }
    },
    placeholder: editor.tipo === "note" ? "Nota" : "Texto",
    className:
      "absolute z-30 rounded border border-tv-accent bg-tv-panel px-2 py-1 text-[13px] text-tv-text outline-none",
    style: { left: editor.x, top: editor.y },
  };

  if (editor.tipo === "note") {
    return (
      <textarea
        {...comun}
        rows={3}
        onKeyDown={(evento) => {
          evento.stopPropagation();
          if (evento.key === "Enter" && (evento.ctrlKey || evento.metaKey)) {
            evento.preventDefault();
            onConfirmar();
          }
          if (evento.key === "Escape") {
            evento.preventDefault();
            onCancelar();
          }
        }}
      />
    );
  }
  return <input {...comun} />;
}
