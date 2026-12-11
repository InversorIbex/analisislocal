import { useEffect, useState, type RefObject } from "react";
import type { IChartApi } from "lightweight-charts";
import { diaDelAno, frase as fraseNumero, TOTAL_FRASES, type Frase } from "@/i18n/frases";
import { tr } from "@/i18n";
import { useColorFrase, useVerFrase } from "@/state/preferencias";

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
  colorTexto,
}: {
  graficoRef: RefObject<IChartApi | null>;
  contenedorRef: RefObject<HTMLDivElement | null>;
  /** Cambia cuando se rehacen los paneles. */
  version: unknown;
  /** Color del texto del gráfico (oscuro en fondos claros y claro en los oscuros). */
  colorTexto: string;
}) {
  const visible = useVerFrase();
  const colorElegido = useColorFrase();
  const [frase, setFrase] = useState<Frase | null>(null);
  /** Desplazamiento elegido con «Otra frase» (0 = la del día). */
  const [salto, setSalto] = useState(0);
  const [copiada, setCopiada] = useState(false);
  const [posicion, setPosicion] = useState<Posicion | null>(null);

  // La frase cambia a medianoche: se comprueba cada diez minutos.
  useEffect(() => {
    if (!visible) return;
    let vivo = true;
    let dia = -1;
    const cargar = () => {
      const hoy = diaDelAno(new Date());
      if (hoy === dia) return;
      dia = hoy;
      void fraseNumero(hoy + salto).then((nueva) => {
        if (vivo) setFrase(nueva);
      });
    };
    cargar();
    const reloj = window.setInterval(cargar, 10 * 60_000);
    return () => {
      vivo = false;
      window.clearInterval(reloj);
    };
  }, [visible, salto]);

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
  const copiar = () => {
    void navigator.clipboard?.writeText(`“${frase.texto}” — ${frase.autor}`).then(() => {
      setCopiada(true);
      window.setTimeout(() => setCopiada(false), 1500);
    });
  };
  const otra = () => setSalto((actual) => (actual + 1 + Math.floor(Math.random() * (TOTAL_FRASES - 1))) % TOTAL_FRASES);
  return (
    <div
      className="pointer-events-none absolute left-0 z-[5] flex justify-center px-16 select-none"
      style={{ top: posicion.top, right: posicion.right }}
    >
      <div className="group pointer-events-auto flex min-w-0 max-w-[820px] items-center gap-1.5">
        <p className="min-w-0 truncate text-[11px] italic" style={{ color: colorElegido === "auto" ? colorTexto : colorElegido, opacity: colorElegido === "auto" ? 0.72 : 0.95 }} title={`${frase.texto} — ${frase.autor}`}>
          “{frase.texto}” <span className="not-italic opacity-80">— {frase.autor}</span>
        </p>
        <span className="flex shrink-0 gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
          <button type="button" title={tr("Otra frase")} onClick={otra} className="rounded px-1 text-[11px] opacity-70 hover:bg-tv-hover hover:opacity-100" style={{ color: colorTexto }}>
            ↻
          </button>
          <button type="button" title={copiada ? tr("Copiada") : tr("Copiar la frase")} onClick={copiar} className="rounded px-1 text-[11px] opacity-70 hover:bg-tv-hover hover:opacity-100" style={{ color: colorTexto }}>
            {copiada ? "✓" : "⧉"}
          </button>
        </span>
      </div>
    </div>
  );
}
