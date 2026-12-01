import { useState } from "react";
import { ArbolObjetos } from "@/components/layout/ArbolObjetos";
import {
  IconoCandado,
  IconoCapas,
  IconoHerramienta,
  IconoIman,
  IconoLapiz,
  IconoOjo,
  IconoPapelera,
} from "@/components/icons/Icons";
import {
  GRUPOS_DIBUJO,
  HERRAMIENTAS_CURSOR,
  nombreHerramienta,
  type DefinicionHerramienta,
} from "@/data/tools";
import { useChartSession } from "@/state/chartSession";
import type { HerramientaId } from "@/types/chart";

const ETIQUETA_IMAN = {
  off: "Imán desactivado",
  weak: "Imán débil: se pega al cierre",
  strong: "Imán fuerte: se pega a apertura, máximo, mínimo y cierre",
} as const;

export function DrawingToolbar() {
  const {
    herramienta,
    setHerramienta,
    iman,
    ciclarIman,
    mantenerDibujo,
    setMantenerDibujo,
    ocultarDibujos,
    setOcultarDibujos,
    borrarDibujos,
    bloquearDibujos,
    estado,
  } = useChartSession();
  const [arbol, setArbol] = useState(false);
  const todosBloqueados = estado.dibujos.length > 0 && estado.dibujos.every((dibujo) => dibujo.bloqueado);
  const [abierto, setAbierto] = useState<string | null>(null);
  const [recordada, setRecordada] = useState<Record<string, HerramientaId>>({});

  const elegir = (id: HerramientaId, grupo?: string) => {
    if (grupo) setRecordada((actual) => ({ ...actual, [grupo]: id }));
    setHerramienta(id);
    setAbierto(null);
  };

  return (
    <aside className="relative z-20 flex w-12 shrink-0 flex-col items-center border-r border-tv-border bg-tv-bg py-1">
      {HERRAMIENTAS_CURSOR.map((item) => (
        <BotonSimple
          key={item.id}
          nombre={item.nombre}
          activo={herramienta === item.id}
          onClick={() => setHerramienta(item.id)}
        >
          <IconoHerramienta id={item.id} />
        </BotonSimple>
      ))}

      <Separador />

      {GRUPOS_DIBUJO.map((grupo) => {
        const visible =
          grupo.herramientas.find((item) => item.id === herramienta)?.id ??
          recordada[grupo.id] ??
          grupo.herramientas[0]?.id;
        if (!visible) return null;
        const activo = grupo.herramientas.some((item) => item.id === herramienta);
        return (
          <div
            key={grupo.id}
            className="relative"
            onMouseEnter={() => setAbierto(grupo.id)}
            onMouseLeave={() => setAbierto((actual) => (actual === grupo.id ? null : actual))}
          >
            <button
              type="button"
              aria-label={nombreHerramienta(visible)}
              aria-pressed={activo}
              onClick={() => elegir(visible, grupo.id)}
              className={claseBoton(activo)}
            >
              <IconoHerramienta id={visible} />
              <Esquina />
            </button>
            {abierto === grupo.id && (
              <ul
                data-popup
                className="absolute top-0 left-full z-40 w-64 rounded-md border border-tv-border bg-tv-panel py-1 shadow-2xl shadow-black/50"
              >
                <li className="px-3 pt-1 pb-1 text-[11px] tracking-wide text-tv-muted uppercase">{grupo.nombre}</li>
                {grupo.herramientas.map((item) => (
                  <FilaFlyout
                    key={item.id}
                    item={item}
                    activo={herramienta === item.id}
                    onClick={() => elegir(item.id, grupo.id)}
                  />
                ))}
              </ul>
            )}
          </div>
        );
      })}

      <div className="mt-auto flex flex-col items-center">
        <Separador />
        <BotonSimple nombre={ETIQUETA_IMAN[iman]} activo={iman !== "off"} onClick={ciclarIman} acento={iman !== "off"}>
          <IconoIman />
        </BotonSimple>
        <BotonSimple
          nombre="Mantener la herramienta de dibujo"
          activo={mantenerDibujo}
          onClick={() => setMantenerDibujo(!mantenerDibujo)}
          acento={mantenerDibujo}
        >
          <IconoLapiz />
        </BotonSimple>
        <BotonSimple
          nombre={todosBloqueados ? "Desbloquear todos los dibujos" : "Bloquear todos los dibujos"}
          activo={todosBloqueados}
          acento={todosBloqueados}
          onClick={() => bloquearDibujos(!todosBloqueados)}
        >
          <IconoCandado abierto={!todosBloqueados} />
        </BotonSimple>
        <BotonSimple
          nombre={ocultarDibujos ? "Mostrar dibujos" : "Ocultar dibujos"}
          activo={ocultarDibujos}
          onClick={() => setOcultarDibujos(!ocultarDibujos)}
        >
          <IconoOjo cerrado={ocultarDibujos} />
        </BotonSimple>
        <BotonSimple nombre="Eliminar dibujos" activo={false} onClick={borrarDibujos}>
          <IconoPapelera />
        </BotonSimple>
        <Separador />
        <div className="relative" onMouseDown={(evento) => evento.stopPropagation()}>
          <BotonSimple nombre="Árbol de objetos" activo={arbol} onClick={() => setArbol((actual) => !actual)}>
            <IconoCapas />
          </BotonSimple>
          {arbol ? <ArbolObjetos onCerrar={() => setArbol(false)} /> : null}
        </div>
      </div>
    </aside>
  );
}

function BotonSimple({
  nombre,
  activo,
  acento = false,
  onClick,
  children,
}: {
  nombre: string;
  activo: boolean;
  acento?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={nombre}
      aria-pressed={activo}
      onClick={onClick}
      className={`group relative ${claseBoton(activo)} ${acento ? "text-tv-accent" : ""}`}
    >
      {children}
      <span className="pointer-events-none absolute top-1/2 left-full z-50 ml-2 hidden -translate-y-1/2 rounded bg-tv-chip px-2 py-1 text-[12px] whitespace-nowrap text-tv-text shadow-lg group-hover:block">
        {nombre}
      </span>
    </button>
  );
}

function FilaFlyout({
  item,
  activo,
  onClick,
}: {
  item: DefinicionHerramienta;
  activo: boolean;
  onClick: () => void;
}) {
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        className={`flex w-full items-center gap-2 px-3 py-1.5 text-left text-[13px] ${
          activo ? "bg-tv-hover text-tv-text" : "text-tv-text hover:bg-tv-hover"
        }`}
      >
        <IconoHerramienta id={item.id} size={16} />
        <span className="flex-1">{item.nombre}</span>
        {item.atajo ? <span className="text-[11px] text-tv-muted">{item.atajo}</span> : null}
      </button>
    </li>
  );
}

function Separador() {
  return <div className="my-1 h-px w-5 bg-tv-border" />;
}

function Esquina() {
  return (
    <svg width="6" height="6" viewBox="0 0 6 6" className="absolute right-0.5 bottom-0.5 text-tv-muted" aria-hidden="true">
      <path d="M6 0v6H0" fill="currentColor" />
    </svg>
  );
}

function claseBoton(activo: boolean): string {
  return `relative flex h-8 w-8 items-center justify-center rounded ${
    activo ? "bg-tv-hover text-tv-text" : "text-tv-muted hover:bg-tv-hover hover:text-tv-text"
  }`;
}
