import { useEffect, useState, type RefObject } from "react";
import type { IChartApi, ISeriesApi, SeriesType } from "lightweight-charts";
import { IconoEngranaje, IconoOjo } from "@/components/icons/Icons";
import { nombreCortoIndicador, nombreIndicador, resumenIndicador } from "@/data/indicators";
import { metaSerie } from "@/lib/chart/pintarIndicadores";
import { useChartSession } from "@/state/chartSession";

import { tr } from "@/i18n";

interface PanelIndicador {
  uid: string;
  top: number;
  right: number;
}

/**
 * Botones en la esquina superior derecha de cada panel de indicador (RSI,
 * MACD…): configuración, ocultar y eliminar, siempre a la vista.
 */
export function ControlesPaneles({
  graficoRef,
  contenedorRef,
  seriesRef,
  version,
}: {
  graficoRef: RefObject<IChartApi | null>;
  contenedorRef: RefObject<HTMLDivElement | null>;
  seriesRef: RefObject<ISeriesApi<SeriesType>[]>;
  /** Cambia cada vez que se vuelven a pintar los indicadores. */
  version: unknown;
}) {
  const { estado, quitarIndicador, actualizarIndicador, abrirAjustes } = useChartSession();
  const [paneles, setPaneles] = useState<PanelIndicador[]>([]);

  useEffect(() => {
    const grafico = graficoRef.current;
    const contenedor = contenedorRef.current;
    if (!grafico || !contenedor) return;
    let marco = 0;
    const medir = () => {
      cancelAnimationFrame(marco);
      marco = requestAnimationFrame(() => {
        const caja = contenedor.getBoundingClientRect();
        const paneles = grafico.panes();
        const escala = grafico.priceScale("right").width();
        const vistos = new Set<string>();
        const lista: PanelIndicador[] = [];
        for (const serie of seriesRef.current ?? []) {
          const meta = metaSerie(serie);
          let indice: number;
          try {
            indice = serie.getPane().paneIndex();
          } catch {
            continue;
          }
          // El panel 0 es el precio y el 1 el volumen: solo los de abajo tienen botones propios.
          if (!meta || indice < 2 || vistos.has(meta.uid)) continue;
          const elemento = paneles[indice]?.getHTMLElement();
          if (!elemento) continue;
          vistos.add(meta.uid);
          lista.push({ uid: meta.uid, top: elemento.getBoundingClientRect().top - caja.top + 4, right: escala + 6 });
        }
        setPaneles((previo) => (JSON.stringify(previo) === JSON.stringify(lista) ? previo : lista));
      });
    };
    medir();
    // Al arrastrar los separadores o cambiar el tamaño de la ventana cambian las alturas.
    const observador = new ResizeObserver(medir);
    observador.observe(contenedor);
    for (const panel of grafico.panes()) {
      const elemento = panel.getHTMLElement();
      if (elemento) observador.observe(elemento);
    }
    grafico.timeScale().subscribeVisibleLogicalRangeChange(medir);
    return () => {
      cancelAnimationFrame(marco);
      observador.disconnect();
      grafico.timeScale().unsubscribeVisibleLogicalRangeChange(medir);
    };
  }, [graficoRef, contenedorRef, seriesRef, version]);

  return (
    <>
      {paneles.map((panel) => {
        const indicador = estado.indicadores.find((item) => item.uid === panel.uid);
        if (!indicador) return null;
        return (
          <div
            key={panel.uid}
            onMouseDown={(evento) => evento.stopPropagation()}
            className="absolute z-10 flex items-center gap-0.5 rounded border border-tv-border/60 bg-tv-panel/85 px-1 text-[11px] shadow-sm"
            style={{ top: panel.top, right: panel.right }}
          >
            <span className="px-1 text-tv-muted" title={nombreIndicador(indicador.tipo)}>
              {nombreCortoIndicador(indicador.tipo)} {resumenIndicador(indicador)}
            </span>
            <Boton nombre={tr("Configuración")} onClick={() => abrirAjustes({ modo: "editar", uid: indicador.uid })}>
              <IconoEngranaje size={13} />
            </Boton>
            <Boton nombre={tr("Ocultar")} onClick={() => actualizarIndicador(indicador.uid, { oculto: true })}>
              <IconoOjo size={13} />
            </Boton>
            <Boton nombre={tr("Eliminar indicador")} onClick={() => quitarIndicador(indicador.uid)} peligro>
              <span aria-hidden="true" className="text-[16px] leading-none">×</span>
            </Boton>
          </div>
        );
      })}
    </>
  );
}

function Boton({
  nombre,
  onClick,
  peligro = false,
  children,
}: {
  nombre: string;
  onClick: () => void;
  peligro?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={nombre}
      title={nombre}
      onClick={onClick}
      className={`flex h-5 w-5 items-center justify-center rounded text-tv-muted hover:bg-tv-hover ${
        peligro ? "hover:text-tv-down" : "hover:text-tv-text"
      }`}
    >
      {children}
    </button>
  );
}
