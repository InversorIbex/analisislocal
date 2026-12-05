import { useRef } from "react";
import { IconoCandado, IconoEngranaje, IconoHerramienta, IconoOjo, IconoPapelera } from "@/components/icons/Icons";
import { nombreIndicador, resumenIndicador } from "@/data/indicators";
import { nombreHerramienta } from "@/data/tools";
import { colorIndicador } from "@/lib/chart/pintarIndicadores";
import { useCerrarAlExterior } from "@/lib/ui/useCerrarAlExterior";
import { useChartSession } from "@/state/chartSession";

import { tr } from "@/i18n";

/** Panel «Árbol de objetos»: todo lo que hay en el gráfico, con ocultar, bloquear y eliminar. */
export function ArbolObjetos({ onCerrar }: { onCerrar: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const { estado, actualizarDibujo, eliminarDibujo, actualizarIndicador, quitarIndicador, abrirAjustes } =
    useChartSession();
  useCerrarAlExterior(ref, true, onCerrar);
  const dibujos = [...estado.dibujos].reverse();

  return (
    <div
      ref={ref}
      data-popup
      className="absolute bottom-1 left-full z-40 ml-1 flex max-h-[70vh] w-72 flex-col rounded-md border border-tv-border bg-tv-panel shadow-2xl shadow-black/50"
    >
      <header className="flex h-10 shrink-0 items-center border-b border-tv-border px-3 text-[13px] font-semibold">
        {tr("Árbol de objetos")}
        <span className="ml-auto text-[11px] font-normal text-tv-muted">
          {estado.ticker} · {estado.temporalidad}
        </span>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto py-1">
        <Seccion titulo={tr("Indicadores ({0})", estado.indicadores.length)} />
        {estado.indicadores.length === 0 ? <Vacio texto={tr("Sin indicadores")} /> : null}
        {estado.indicadores.map((indicador) => (
          <Fila
            key={indicador.uid}
            atenuada={indicador.oculto}
            icono={<span className="h-2.5 w-2.5 rounded-full" style={{ background: colorIndicador(indicador) }} />}
            texto={`${nombreIndicador(indicador.tipo)} ${resumenIndicador(indicador)}`}
          >
            <Accion
              nombre={indicador.oculto ? tr("Mostrar") : tr("Ocultar")}
              onClick={() => actualizarIndicador(indicador.uid, { oculto: !indicador.oculto })}
            >
              <IconoOjo size={15} cerrado={indicador.oculto} />
            </Accion>
            <Accion nombre={tr("Configuración")} onClick={() => abrirAjustes({ modo: "editar", uid: indicador.uid })}>
              <IconoEngranaje size={15} />
            </Accion>
            <Accion nombre={tr("Eliminar")} onClick={() => quitarIndicador(indicador.uid)}>
              <IconoPapelera size={15} />
            </Accion>
          </Fila>
        ))}

        <Seccion titulo={tr("Dibujos ({0})", dibujos.length)} />
        {dibujos.length === 0 ? <Vacio texto={tr("Sin dibujos en este gráfico")} /> : null}
        {dibujos.map((dibujo) => (
          <Fila
            key={dibujo.id}
            atenuada={dibujo.oculto}
            icono={
              <span style={{ color: dibujo.estilo.color }}>
                <IconoHerramienta id={dibujo.tipo} size={16} />
              </span>
            }
            texto={dibujo.texto ? `${nombreHerramienta(dibujo.tipo)}: ${dibujo.texto}` : nombreHerramienta(dibujo.tipo)}
          >
            <Accion
              nombre={dibujo.oculto ? tr("Mostrar") : tr("Ocultar")}
              onClick={() => actualizarDibujo(dibujo.id, { oculto: !dibujo.oculto })}
            >
              <IconoOjo size={15} cerrado={dibujo.oculto} />
            </Accion>
            <Accion
              nombre={dibujo.bloqueado ? tr("Desbloquear") : tr("Bloquear")}
              activo={dibujo.bloqueado}
              onClick={() => actualizarDibujo(dibujo.id, { bloqueado: !dibujo.bloqueado })}
            >
              <IconoCandado size={15} abierto={!dibujo.bloqueado} />
            </Accion>
            <Accion nombre={tr("Eliminar")} onClick={() => eliminarDibujo(dibujo.id)}>
              <IconoPapelera size={15} />
            </Accion>
          </Fila>
        ))}
      </div>
    </div>
  );
}

function Seccion({ titulo }: { titulo: string }) {
  return <p className="px-3 pt-2 pb-1 text-[11px] tracking-wide text-tv-muted uppercase">{titulo}</p>;
}

function Vacio({ texto }: { texto: string }) {
  return <p className="px-3 py-1 text-[12px] text-tv-muted">{texto}</p>;
}

function Fila({
  icono,
  texto,
  atenuada,
  children,
}: {
  icono: React.ReactNode;
  texto: string;
  atenuada?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className={`group flex h-8 items-center gap-2 px-3 hover:bg-tv-hover ${atenuada ? "opacity-50" : ""}`}>
      <span className="flex w-4 shrink-0 items-center justify-center">{icono}</span>
      <span className="min-w-0 flex-1 truncate text-[13px]">{texto}</span>
      <span className="flex shrink-0 items-center gap-0.5 opacity-60 group-hover:opacity-100">{children}</span>
    </div>
  );
}

function Accion({
  nombre,
  onClick,
  activo = false,
  children,
}: {
  nombre: string;
  onClick: () => void;
  activo?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={nombre}
      title={nombre}
      onClick={onClick}
      className={`flex h-6 w-6 items-center justify-center rounded hover:bg-tv-chip ${activo ? "text-tv-accent" : "text-tv-muted hover:text-tv-text"}`}
    >
      {children}
    </button>
  );
}
