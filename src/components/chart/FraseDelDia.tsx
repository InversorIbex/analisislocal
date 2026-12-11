import { useEffect, useState, type RefObject } from "react";
import type { IChartApi } from "lightweight-charts";
import { fraseDelDia, type Frase } from "@/i18n/frases";
import { useVerFrase } from "@/state/preferencias";

interface Posicion {
  top: number;
  right: number;
}

/**
 * Frase del día en la parte alta del panel de volumen (donde las barras
 * dejan un hueco), en letra pequeña y tenue: se lee, pero apenas tapa el
 * gráfico y deja pasar el ratón. Se quita en «Configuración del gráfico».
 */
export function FraseDelDia({
  graficoRef,
  contenedorRef,
  version,
}: {
  graficoRef: RefObject<IChartApi | null>;
  contenedorRef: RefObject<HTMLDivElement | null>;
  /** Cambia cuando se rehacen los paneles. */
  version: unknown;
}) {
  const visible = useVerFrase();
  const [frase, setFrase] = useState<Frase | null>(null);
  const [posicion, setPosicion] = useState<Posicion | null>(null);

  // La frase cambia a medianoche: se comprueba cada diez minutos.
  useEffect(() => {
    if (!visible) return;
    let vivo = true;
    let dia = -1;
    const cargar = () => {
      const hoy = new Date().getDate();
      if (hoy === dia) return;
      dia = hoy;
      void fraseDelDia().then((nueva) => {
        if (vivo) setFrase(nueva);
      });
    };
    cargar();
    const reloj = window.setInterval(cargar, 10 * 60_000);
    return () => {
      vivo = false;
      window.clearInterval(reloj);
    };
  }, [visible]);

  useEffect(() => {
    const grafico = graficoRef.current;
    const contenedor = contenedorRef.current;
    if (!visible || !grafico || !contenedor) return;
    let marco = 0;
    const medir = () => {
      cancelAnimationFrame(marco);
      marco = requestAnimationFrame(() => {
        const elemento = grafico.panes()[1]?.getHTMLElement();
        if (!elemento) return setPosicion(null);
        const top = elemento.getBoundingClientRect().top - contenedor.getBoundingClientRect().top + 3;
        const right = grafico.priceScale("right").width();
        setPosicion((previa) => (previa && previa.top === top && previa.right === right ? previa : { top, right }));
      });
    };
    medir();
    const observador = new ResizeObserver(medir);
    observador.observe(contenedor);
    for (const panel of grafico.panes()) {
      const elemento = panel.getHTMLElement();
      if (elemento) observador.observe(elemento);
    }
    return () => {
      cancelAnimationFrame(marco);
      observador.disconnect();
    };
  }, [graficoRef, contenedorRef, version, visible]);

  if (!visible || !frase || !posicion) return null;
  return (
    <div
      className="pointer-events-none absolute left-0 z-[5] flex justify-center px-16 select-none"
      style={{ top: posicion.top, right: posicion.right }}
      aria-hidden
    >
      <p className="max-w-[760px] min-w-0 truncate text-[11px] italic text-tv-muted opacity-70" title={`${frase.texto} — ${frase.autor}`}>
        “{frase.texto}” <span className="not-italic opacity-80">— {frase.autor}</span>
      </p>
    </div>
  );
}
