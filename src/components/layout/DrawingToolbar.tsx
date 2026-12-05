import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArbolObjetos } from "@/components/layout/ArbolObjetos";
import {
  IconoCandado,
  IconoCapas,
  IconoHerramienta,
  IconoIman,
  IconoLapiz,
  IconoOjo,
  IconoPapelera,
  IconoRegla,
} from "@/components/icons/Icons";
import {
  GRUPOS_DIBUJO,
  HERRAMIENTA_MEDIR,
  HERRAMIENTA_ZOOM,
  HERRAMIENTAS_CURSOR,
  nombreHerramienta,
  type DefinicionHerramienta,
  type GrupoDibujo,
} from "@/data/tools";
import { useChartSession } from "@/state/chartSession";
import { alternarFavorita, useFavoritas } from "@/state/favoritas";
import type { HerramientaId } from "@/types/chart";

import { tr } from "@/i18n";

/** Tamaño de los iconos de la barra (los botones miden 38 px). */
const ICONO = 25;

const ETIQUETA_IMAN = {
  off: tr("Imán desactivado"),
  weak: tr("Imán débil: se pega al cierre"),
  strong: tr("Imán fuerte: se pega a apertura, máximo, mínimo y cierre"),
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

  // El menú desplegado no cambia ni se cierra al instante: así se puede ir en
  // diagonal hasta él aunque el ratón pase por encima de otro icono.
  const temporizador = useRef<number | undefined>(undefined);
  const programar = (accion: () => void, ms: number) => {
    window.clearTimeout(temporizador.current);
    temporizador.current = window.setTimeout(accion, ms);
  };
  useEffect(() => () => window.clearTimeout(temporizador.current), []);
  const entrarEnGrupo = (id: string) => {
    if (abierto === id) window.clearTimeout(temporizador.current);
    else if (abierto === null) {
      window.clearTimeout(temporizador.current);
      setAbierto(id);
    } else programar(() => setAbierto(id), 220);
  };
  const salirDeGrupo = () => programar(() => setAbierto(null), 300);

  const elegir = (id: HerramientaId, grupo?: string) => {
    if (grupo) setRecordada((actual) => ({ ...actual, [grupo]: id }));
    setHerramienta(id);
    window.clearTimeout(temporizador.current);
    setAbierto(null);
  };

  return (
    <aside className="relative z-20 flex w-[60px] shrink-0 flex-col items-center gap-px border-r border-tv-border bg-tv-bg py-1">
      {HERRAMIENTAS_CURSOR.map((item) => (
        <BotonSimple
          key={item.id}
          nombre={item.nombre}
          activo={herramienta === item.id}
          onClick={() => setHerramienta(item.id)}
        >
          <IconoHerramienta id={item.id} size={ICONO} />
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
            onMouseEnter={() => entrarEnGrupo(grupo.id)}
            onMouseLeave={salirDeGrupo}
          >
            <button
              type="button"
              aria-label={nombreHerramienta(visible)}
              aria-pressed={activo}
              onClick={() => elegir(visible, grupo.id)}
              className={claseBoton(activo)}
            >
              <IconoHerramienta id={visible} size={ICONO} />
              <Esquina />
            </button>
            {abierto === grupo.id && (
              <MenuGrupo grupo={grupo} herramienta={herramienta} onElegir={(id) => elegir(id, grupo.id)} />
            )}
          </div>
        );
      })}

      <Separador />
      <BotonSimple
        nombre={HERRAMIENTA_MEDIR.nombre}
        activo={herramienta === HERRAMIENTA_MEDIR.id}
        onClick={() => setHerramienta(herramienta === "measure" ? "crosshair" : "measure")}
      >
        <IconoRegla size={ICONO} />
      </BotonSimple>
      <BotonSimple
        nombre={HERRAMIENTA_ZOOM.nombre}
        activo={herramienta === HERRAMIENTA_ZOOM.id}
        onClick={() => setHerramienta(herramienta === "zoom" ? "crosshair" : "zoom")}
      >
        <IconoHerramienta id="zoom" size={ICONO} />
      </BotonSimple>

      <div className="mt-auto flex flex-col items-center gap-px">
        <Separador />
        <BotonSimple nombre={ETIQUETA_IMAN[iman]} activo={iman !== "off"} onClick={ciclarIman} acento={iman !== "off"}>
          <IconoIman size={ICONO} />
        </BotonSimple>
        <BotonSimple
          nombre={tr("Mantener la herramienta de dibujo")}
          activo={mantenerDibujo}
          onClick={() => setMantenerDibujo(!mantenerDibujo)}
          acento={mantenerDibujo}
        >
          <IconoLapiz size={ICONO} />
        </BotonSimple>
        <BotonSimple
          nombre={todosBloqueados ? tr("Desbloquear todos los dibujos") : tr("Bloquear todos los dibujos")}
          activo={todosBloqueados}
          acento={todosBloqueados}
          onClick={() => bloquearDibujos(!todosBloqueados)}
        >
          <IconoCandado size={ICONO} abierto={!todosBloqueados} />
        </BotonSimple>
        <BotonSimple
          nombre={ocultarDibujos ? tr("Mostrar dibujos") : tr("Ocultar dibujos")}
          activo={ocultarDibujos}
          onClick={() => setOcultarDibujos(!ocultarDibujos)}
        >
          <IconoOjo size={ICONO} cerrado={ocultarDibujos} />
        </BotonSimple>
        <BotonSimple nombre={tr("Eliminar dibujos")} activo={false} onClick={borrarDibujos}>
          <IconoPapelera size={ICONO} />
        </BotonSimple>
        <Separador />
        <div className="relative" onMouseDown={(evento) => evento.stopPropagation()}>
          <BotonSimple nombre={tr("Árbol de objetos")} activo={arbol} onClick={() => setArbol((actual) => !actual)}>
            <IconoCapas size={ICONO} />
          </BotonSimple>
          {arbol ? <ArbolObjetos onCerrar={() => setArbol(false)} /> : null}
        </div>
      </div>
    </aside>
  );
}

/**
 * Menú desplegable de un grupo de herramientas. Se coloca junto a su icono pero
 * siempre dentro de la pantalla: en los grupos de abajo sube lo necesario y,
 * si no cabe entero, se puede desplazar.
 */
function MenuGrupo({
  grupo,
  herramienta,
  onElegir,
}: {
  grupo: GrupoDibujo;
  herramienta: HerramientaId;
  onElegir: (id: HerramientaId) => void;
}) {
  const ref = useRef<HTMLUListElement>(null);
  const [posicion, setPosicion] = useState<{ top: number; left: number } | null>(null);
  useLayoutEffect(() => {
    const menu = ref.current;
    const ancla = menu?.parentElement;
    if (!menu || !ancla) return;
    const caja = ancla.getBoundingClientRect();
    const margen = 8;
    const alto = Math.min(menu.scrollHeight, window.innerHeight - margen * 2);
    const top = Math.max(margen, Math.min(caja.top, window.innerHeight - alto - margen));
    setPosicion({ top, left: caja.right });
  }, []);
  return (
    <ul
      ref={ref}
      data-popup
      style={posicion ? { top: posicion.top, left: posicion.left } : { visibility: "hidden" }}
      className="fixed z-40 max-h-[calc(100vh-16px)] w-80 overflow-y-auto rounded-md border border-tv-border bg-tv-panel py-1 shadow-2xl shadow-black/50"
    >
      {grupo.secciones.map((seccion, indice) => (
        <li key={seccion.nombre}>
          {indice > 0 ? <div className="mx-3 my-1 h-px bg-tv-border" /> : null}
          <p className="px-3 pt-1.5 pb-1 text-[11px] tracking-wide text-tv-muted uppercase">{seccion.nombre}</p>
          <ul>
            {seccion.herramientas.map((item) => (
              <FilaFlyout key={item.id} item={item} activo={herramienta === item.id} onClick={() => onElegir(item.id)} />
            ))}
          </ul>
        </li>
      ))}
    </ul>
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
  const favoritas = useFavoritas();
  const favorita = favoritas.includes(item.id);
  return (
    <li className="group/fila relative">
      <button
        type="button"
        onClick={onClick}
        className={`flex w-full items-center gap-3 px-3 py-2 text-left text-[14px] ${
          activo ? "bg-tv-hover text-tv-text" : "text-tv-text hover:bg-tv-hover"
        }`}
      >
        <IconoHerramienta id={item.id} size={22} />
        <span className="flex-1">{item.nombre}</span>
        {item.atajo ? <span className="text-[11px] text-tv-muted">{item.atajo}</span> : null}
        <span className="w-6" />
      </button>
      <button
        type="button"
        aria-label={favorita ? tr("Quitar de favoritas") : tr("Añadir a la barra de favoritas")}
        title={favorita ? tr("Quitar de favoritas") : tr("Añadir a la barra de favoritas")}
        onClick={() => alternarFavorita(item.id)}
        className={`absolute top-1/2 right-2 -translate-y-1/2 text-[15px] leading-none ${
          favorita ? "text-[#f7c948]" : "text-tv-muted opacity-0 group-hover/fila:opacity-100 hover:text-[#f7c948]"
        }`}
      >
        {favorita ? "★" : "☆"}
      </button>
    </li>
  );
}

function Separador() {
  return <div className="my-1 h-px w-8 bg-tv-border" />;
}

function Esquina() {
  return (
    <svg width="8" height="8" viewBox="0 0 6 6" className="absolute right-0.5 bottom-0.5 text-tv-muted" aria-hidden="true">
      <path d="M6 0v6H0" fill="currentColor" />
    </svg>
  );
}

function claseBoton(activo: boolean): string {
  // 44 px de alto si cabe; en pantallas bajas se encoge para que quepan todos los botones.
  return `relative flex h-[clamp(30px,calc((100vh_-_120px)/18),44px)] w-[44px] shrink-0 items-center justify-center rounded-md ${
    activo ? "bg-tv-hover text-tv-text" : "text-tv-muted hover:bg-tv-hover hover:text-tv-text"
  }`;
}
