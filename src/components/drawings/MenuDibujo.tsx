import { useState } from "react";
import { IconoCandado, IconoCheck, IconoCopiar, IconoPapelera } from "@/components/icons/Icons";
import type { BarraFlotante, EditorTexto, MenuContexto } from "@/components/chart/useDibujos";
import { PaletaColores } from "@/components/ui/PaletaColores";
import { nombreHerramienta } from "@/data/tools";
import { useChartSession } from "@/state/chartSession";
import type { EscalaId } from "@/types/chart";
import type { EstiloDibujo, EstiloLinea } from "@/types/drawing";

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
}: {
  menu: MenuContexto;
  onCerrar: () => void;
  onCopiar: () => void;
}) {
  const left = Math.max(8, Math.min(menu.x, window.innerWidth - 272));
  const top = Math.max(8, Math.min(menu.y, window.innerHeight - (menu.tipo === "dibujo" ? 400 : 160)));

  return (
    <div
      data-popup
      className="fixed z-50 w-64 rounded-md border border-tv-border bg-tv-panel py-2 shadow-2xl shadow-black/50"
      style={{ left, top }}
      onPointerDown={(evento) => evento.stopPropagation()}
    >
      {menu.tipo === "escala" ? (
        <MenuEscala onCerrar={onCerrar} />
      ) : (
        <MenuEstilo id={menu.id} onCerrar={onCerrar} onCopiar={onCopiar} />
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
}: {
  id: string;
  onCerrar: () => void;
  onCopiar: () => void;
}) {
  const { estado, actualizarDibujo, eliminarDibujo } = useChartSession();
  const dibujo = estado.dibujos.find((item) => item.id === id);
  if (!dibujo) return null;

  const cambiarEstilo = (parcial: Partial<EstiloDibujo>) => {
    actualizarDibujo(dibujo.id, { estilo: { ...dibujo.estilo, ...parcial } });
  };

  return (
    <>
      <p className="px-3 pb-1 text-[11px] tracking-wide text-tv-muted uppercase">{nombreHerramienta(dibujo.tipo)}</p>
      <div className="px-3 py-1">
        <PaletaColores valor={dibujo.estilo.color} onCambiar={(color) => cambiarEstilo({ color })} />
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
        Copiar y mover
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

/**
 * Barra que aparece al pulsar un dibujo, como la barra flotante de TradingView:
 * color, grosor, copiar (la copia sigue al ratón), bloquear y eliminar.
 */
export function BarraDibujo({
  barra,
  onCopiar,
  onCerrar,
}: {
  barra: BarraFlotante;
  onCopiar: () => void;
  onCerrar: () => void;
}) {
  const { estado, actualizarDibujo, eliminarDibujo } = useChartSession();
  const [paleta, setPaleta] = useState(false);
  const dibujo = estado.dibujos.find((item) => item.id === barra.id);
  if (!dibujo) return null;

  const ANCHO = 300;
  const left = Math.max(8, Math.min(barra.x - ANCHO / 2, window.innerWidth - ANCHO - 8));
  const arriba = barra.y - 60 > 8;
  const top = arriba ? barra.y - 56 : barra.y + 20;
  const cambiarEstilo = (parcial: Partial<EstiloDibujo>) =>
    actualizarDibujo(dibujo.id, { estilo: { ...dibujo.estilo, ...parcial } });

  return (
    <div
      data-barra-dibujo
      className="fixed z-40 flex h-10 items-center gap-0.5 rounded-md border border-tv-border bg-tv-panel px-1 shadow-xl shadow-black/40"
      style={{ left, top }}
      onPointerDown={(evento) => evento.stopPropagation()}
    >
      <div className="relative">
        <BotonBarra nombre="Color" onClick={() => setPaleta((actual) => !actual)} activo={paleta}>
          <span className="h-4 w-4 rounded-full border border-black/30" style={{ background: dibujo.estilo.color }} />
        </BotonBarra>
        {paleta ? (
          <div
            className={`absolute left-0 z-50 w-[244px] rounded-md border border-tv-border bg-tv-panel p-3 shadow-2xl shadow-black/50 ${
              arriba ? "top-full mt-1" : "bottom-full mb-1"
            }`}
          >
            <PaletaColores
              valor={dibujo.estilo.color}
              onCambiar={(color) => {
                cambiarEstilo({ color });
                setPaleta(false);
              }}
            />
          </div>
        ) : null}
      </div>
      <BotonBarra
        nombre={`Grosor ${dibujo.estilo.grosor}px (pulsa para cambiar)`}
        onClick={() => cambiarEstilo({ grosor: (dibujo.estilo.grosor % 4) + 1 })}
      >
        <span className="w-5 rounded-full bg-tv-text" style={{ height: dibujo.estilo.grosor }} />
      </BotonBarra>
      <Divisor />
      <BotonBarra nombre="Copiar: la copia sigue al ratón, haz clic para soltarla" onClick={onCopiar} texto="Copiar">
        <IconoCopiar size={16} />
      </BotonBarra>
      <BotonBarra
        nombre={dibujo.bloqueado ? "Desbloquear" : "Bloquear (no se podrá mover)"}
        activo={dibujo.bloqueado}
        onClick={() => actualizarDibujo(dibujo.id, { bloqueado: !dibujo.bloqueado })}
      >
        <IconoCandado size={16} abierto={!dibujo.bloqueado} />
      </BotonBarra>
      <Divisor />
      <BotonBarra
        nombre="Eliminar (Supr)"
        peligro
        texto="Eliminar"
        onClick={() => {
          eliminarDibujo(dibujo.id);
          onCerrar();
        }}
      >
        <IconoPapelera size={16} />
      </BotonBarra>
    </div>
  );
}

function BotonBarra({
  nombre,
  onClick,
  children,
  texto,
  activo = false,
  peligro = false,
}: {
  nombre: string;
  onClick: () => void;
  children: React.ReactNode;
  texto?: string;
  activo?: boolean;
  peligro?: boolean;
}) {
  return (
    <button
      type="button"
      title={nombre}
      aria-label={nombre}
      onClick={onClick}
      className={`flex h-8 min-w-8 items-center justify-center gap-1.5 rounded px-1.5 text-[13px] ${
        activo ? "bg-tv-hover text-tv-text" : peligro ? "text-tv-down hover:bg-tv-hover" : "text-tv-text hover:bg-tv-hover"
      }`}
    >
      {children}
      {texto ? <span>{texto}</span> : null}
    </button>
  );
}

function Divisor() {
  return <span className="mx-0.5 h-5 w-px bg-tv-border" />;
}
