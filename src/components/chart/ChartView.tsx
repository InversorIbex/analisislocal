import { useEffect, useRef, useState } from "react";
import {
  ColorType,
  CrosshairMode,
  HistogramSeries,
  LineSeries,
  PriceScaleMode,
  createChart,
  type IChartApi,
  type ISeriesApi,
  type MouseEventParams,
  type SeriesType,
  type Time,
} from "lightweight-charts";
import { ControlEscala } from "@/components/chart/ControlEscala";
import { useDibujos } from "@/components/chart/useDibujos";
import { EditorAnotacion, MenuDibujo } from "@/components/drawings/MenuDibujo";
import { nombreIndicador } from "@/data/indicators";
import { obtenerSimbolo } from "@/data/symbols";
import { formatoCambio, formatoFecha, formatoPrecio, formatoVolumen } from "@/lib/chart/format";
import { colorIndicador, estirarPaneles, montarIndicadores } from "@/lib/chart/pintarIndicadores";
import { esIntradia } from "@/lib/chart/sampleData";
import { crearSeriePrincipal, datosDeSerie } from "@/lib/chart/series";
import { opcionesGrafico, opcionesVolumen } from "@/lib/chart/theme";
import { cargarVelas } from "@/lib/market/yahoo";
import { useCarga, publicarCarga } from "@/state/carga";
import { useChartSession } from "@/state/chartSession";
import { publicarLectura, useLectura, type LecturaVista } from "@/state/lectura";
import { coloresGrafico, useFondo, useTema } from "@/state/tema";
import {
  COLORES_COMPARACION,
  etiquetaTemporalidad,
  type EscalaId,
  type HerramientaId,
  type Iman,
} from "@/types/chart";
import type { Vela } from "@/types/market";

const MODO_ESCALA: Record<EscalaId, PriceScaleMode> = {
  normal: PriceScaleMode.Normal,
  percentage: PriceScaleMode.Percentage,
  logarithmic: PriceScaleMode.Logarithmic,
};

export function ChartView() {
  const { estado, herramienta, iman } = useChartSession();
  const contenedorRef = useRef<HTMLDivElement>(null);
  const graficoRef = useRef<IChartApi | null>(null);
  const volumenRef = useRef<ISeriesApi<"Histogram"> | null>(null);
  const serieRef = useRef<ISeriesApi<SeriesType> | null>(null);
  const comparacionesRef = useRef<ISeriesApi<"Line">[]>([]);
  const velasRef = useRef<Vela[]>([]);
  const extrasRef = useRef<Vela[][]>([]);
  const indiceRef = useRef<Map<Time, number>>(new Map());
  const indicadoresSerieRef = useRef<ISeriesApi<SeriesType>[]>([]);
  const peticionRef = useRef(0);
  const publicarRef = useRef<(indice: number | null) => void>(() => undefined);
  const puenteRef = useRef<() => void>(() => undefined);
  const [mercado, setMercado] = useState<MercadoCargado | null>(null);
  const tema = useTema();
  const fondo = useFondo();
  const colores = coloresGrafico(tema, fondo);
  const carga = useCarga();

  publicarRef.current = (indice) => {
    const velas = velasRef.current;
    if (velas.length === 0) return;
    const posicion = indice === null ? velas.length - 1 : indice;
    const vela = velas[posicion];
    if (!vela) return;
    const previa = velas[posicion - 1];
    const base = previa?.close ?? vela.open;
    const cambio = vela.close - base;
    const cambioPct = base === 0 ? 0 : (cambio / base) * 100;
    const comparaciones = extrasRef.current.map((serie, orden) => {
      const punto = serie[posicion];
      const anterior = serie[posicion - 1];
      const origen = anterior?.close ?? punto?.open ?? 0;
      const pct = punto && origen !== 0 ? ((punto.close - origen) / origen) * 100 : 0;
      return {
        ticker: estado.comparaciones[orden] ?? "",
        color: COLORES_COMPARACION[orden] ?? COLORES_COMPARACION[0],
        cambioPct: pct,
      };
    });
    const lectura: LecturaVista = {
      firma: `${posicion}:${vela.close}:${comparaciones.map((item) => item.cambioPct.toFixed(2)).join(",")}`,
      tiempoTexto: formatoFecha(Number(vela.time), estado.temporalidad),
      open: vela.open,
      high: vela.high,
      low: vela.low,
      close: vela.close,
      volume: vela.volume,
      cambio,
      cambioPct,
      comparaciones,
    };
    publicarLectura(lectura);
  };

  useEffect(() => {
    const contenedor = contenedorRef.current;
    if (!contenedor) return;

    const grafico = createChart(contenedor, {
      ...opcionesGrafico,
      autoSize: true,
      localization: { locale: "es-ES" },
    });
    const volumen = grafico.addSeries(HistogramSeries, opcionesVolumen, 1);
    grafico.panes()[0]?.setStretchFactor(0.78);
    grafico.panes()[1]?.setStretchFactor(0.22);
    volumen.priceScale().applyOptions({ scaleMargins: { top: 0.15, bottom: 0 } });
    grafico.priceScale("right").applyOptions({ scaleMargins: { top: 0.08, bottom: 0.05 } });

    const alMover = (param: MouseEventParams<Time>) => {
      if (param.time === undefined) {
        publicarRef.current(null);
        return;
      }
      const indice = indiceRef.current.get(param.time);
      if (indice === undefined) return;
      publicarRef.current(indice);
    };

    grafico.subscribeCrosshairMove(alMover);
    graficoRef.current = grafico;
    volumenRef.current = volumen;

    return () => {
      grafico.unsubscribeCrosshairMove(alMover);
      grafico.remove();
      graficoRef.current = null;
      volumenRef.current = null;
      serieRef.current = null;
      comparacionesRef.current = [];
    };
  }, []);

  useEffect(() => {
    const grafico = graficoRef.current;
    if (!grafico) return;
    const color = estado.cuadricula ? colores.grid : "transparent";
    grafico.applyOptions({
      layout: {
        attributionLogo: false,
        background: { type: ColorType.Solid, color: colores.fondo },
        textColor: colores.texto,
        panes: {
          separatorColor: colores.borde,
          separatorHoverColor: colores.separadorHover,
        },
      },
      grid: {
        vertLines: { color },
        horzLines: { color },
      },
      rightPriceScale: { borderColor: colores.borde },
      timeScale: {
        borderColor: colores.borde,
        timeVisible: esIntradia(estado.temporalidad),
        secondsVisible: false,
      },
      crosshair: {
        mode: modoDeCruz(herramienta, iman),
        vertLine: { color: colores.cruz, labelBackgroundColor: colores.etiqueta },
        horzLine: { color: colores.cruz, labelBackgroundColor: colores.etiqueta },
      },
    });
    grafico.priceScale("right", 0).applyOptions({ mode: MODO_ESCALA[estado.escala] });
    serieRef.current?.priceScale().applyOptions({ mode: MODO_ESCALA[estado.escala] });
  }, [fondo, tema, estado.cuadricula, estado.escala, estado.temporalidad, herramienta, iman]);

  useEffect(() => {
    const id = ++peticionRef.current;
    const controlador = new AbortController();
    const clave = claveMercado(estado.ticker, estado.temporalidad, estado.comparaciones);
    publicarCarga({ fase: "cargando", texto: "Cargando datos de mercado…" });
    void (async () => {
      try {
        const velas = await cargarVelas(estado.ticker, estado.temporalidad, controlador.signal);
        const extras = await Promise.all(
          estado.comparaciones.map((ticker) =>
            cargarVelas(ticker, estado.temporalidad, controlador.signal).catch(() => [] as Vela[]),
          ),
        );
        if (id !== peticionRef.current) return;
        setMercado({ clave, velas, extras });
        publicarCarga({ fase: "listo", texto: "Yahoo Finance" });
      } catch (error) {
        if (controlador.signal.aborted || id !== peticionRef.current) return;
        const texto = error instanceof Error ? error.message : "No se han podido cargar los datos.";
        publicarCarga({ fase: "error", texto });
      }
    })();
    return () => controlador.abort();
  }, [estado.ticker, estado.temporalidad, estado.comparaciones]);

  useEffect(() => {
    const grafico = graficoRef.current;
    const volumen = volumenRef.current;
    if (!grafico || !volumen) return;

    const clave = claveMercado(estado.ticker, estado.temporalidad, estado.comparaciones);
    const listo = mercado && mercado.clave === clave ? mercado : null;
    if (!listo) {
      serieRef.current?.setData([]);
      volumen.setData([]);
      velasRef.current = [];
      extrasRef.current = [];
      for (const serie of comparacionesRef.current) {
        try {
          grafico.removeSeries(serie);
        } catch {
          // La serie ya no está en el gráfico.
        }
      }
      comparacionesRef.current = [];
      return;
    }

    const velas = listo.velas;
    const extras = listo.extras;
    velasRef.current = velas;
    extrasRef.current = extras;
    indiceRef.current = new Map(velas.map((vela, indice) => [vela.time, indice]));

    const anterior = serieRef.current;
    const principal = crearSeriePrincipal(grafico, estado.tipo, velas[0]?.close ?? 0);
    principal.setData(datosDeSerie(estado.tipo, velas) as never);
    serieRef.current = principal;
    if (anterior) grafico.removeSeries(anterior);

    for (const serie of comparacionesRef.current) grafico.removeSeries(serie);
    comparacionesRef.current = [];

    volumen.setData(
      velas.map((vela) => ({
        time: vela.time,
        value: vela.volume,
        color: vela.close >= vela.open ? "rgba(8, 153, 129, 0.55)" : "rgba(242, 54, 69, 0.55)",
      })),
    );
    volumen.moveToPane(1);
    volumen.priceScale().applyOptions({ scaleMargins: { top: 0.15, bottom: 0 } });

    extras.forEach((serie, indice) => {
      if (serie.length === 0) return;
      const color = COLORES_COMPARACION[indice] ?? COLORES_COMPARACION[0];
      const linea = grafico.addSeries(LineSeries, {
        color,
        lineWidth: 2,
        priceLineVisible: false,
        lastValueVisible: false,
      });
      linea.setData(serie.map((vela) => ({ time: vela.time, value: vela.close })));
      comparacionesRef.current.push(linea);
    });

    estirarPaneles(grafico);
    if (esIntradia(estado.temporalidad)) {
      const total = velas.length;
      grafico.timeScale().setVisibleLogicalRange({ from: Math.max(0, total - 140), to: total + 5 });
    } else {
      grafico.timeScale().fitContent();
    }
    principal.priceScale().applyOptions({ mode: MODO_ESCALA[estado.escala] });
    publicarRef.current(null);
    puenteRef.current();
  }, [mercado, estado.ticker, estado.temporalidad, estado.tipo, estado.comparaciones]);

  useEffect(() => {
    const grafico = graficoRef.current;
    const volumen = volumenRef.current;
    if (!grafico || !volumen) return;
    for (const serie of indicadoresSerieRef.current) {
      try {
        grafico.removeSeries(serie);
      } catch {
        // La serie ya no está en el gráfico.
      }
    }
    indicadoresSerieRef.current = [];
    const clave = claveMercado(estado.ticker, estado.temporalidad, estado.comparaciones);
    if (!mercado || mercado.clave !== clave || mercado.velas.length === 0) {
      estirarPaneles(grafico);
      return;
    }
    indicadoresSerieRef.current = montarIndicadores(grafico, mercado.velas, estado.indicadores);
    volumen.moveToPane(1);
    estirarPaneles(grafico);
  }, [mercado, estado.indicadores, estado.ticker, estado.temporalidad, estado.comparaciones]);

  const interaccion = useDibujos({ contenedorRef, serieRef, indiceRef, velasRef, puenteRef });
  const simbolo = obtenerSimbolo(estado.ticker);

  return (
    <div className="relative h-full min-h-0 w-full">
      <Leyenda
        ticker={estado.ticker}
        nombre={simbolo?.nombre ?? estado.ticker}
        mercado={simbolo?.mercado ?? ""}
        temporalidad={etiquetaTemporalidad(estado.temporalidad)}
      />
      <div ref={contenedorRef} className={`h-full w-full ${claseCursor(herramienta)}`} style={{ background: colores.fondo }} />
      <ControlEscala />
      {interaccion.editor ? (
        <EditorAnotacion
          editor={interaccion.editor}
          onValor={interaccion.setValor}
          onConfirmar={interaccion.confirmarTexto}
          onCancelar={interaccion.cancelarTexto}
        />
      ) : null}
      {carga.fase === "cargando" ? (
        <div className="pointer-events-none absolute top-16 left-3 z-10 text-[12px] text-tv-muted">
          Cargando datos de mercado…
        </div>
      ) : null}
      {carga.fase === "error" ? (
        <div className="absolute top-16 left-3 z-10 max-w-md rounded border border-tv-down/40 bg-tv-panel px-3 py-2 text-[12px] text-tv-down">
          {carga.texto}
        </div>
      ) : null}
      {interaccion.menu ? (
        <MenuDibujo
          menu={interaccion.menu}
          onCerrar={interaccion.cerrarMenu}
          onCopiar={interaccion.copiar}
          onPegar={interaccion.pegar}
          puedePegar={interaccion.puedePegar}
        />
      ) : null}
    </div>
  );
}

function Leyenda({
  ticker,
  nombre,
  mercado,
  temporalidad,
}: {
  ticker: string;
  nombre: string;
  mercado: string;
  temporalidad: string;
}) {
  const lectura = useLectura();
  const { estado, quitarIndicador } = useChartSession();
  const alcista = lectura.cambio >= 0;

  return (
    <div className="pointer-events-none absolute top-2 left-3 z-10 max-w-[calc(100%-88px)] text-[13px] leading-5">
      <div className="flex flex-wrap items-center gap-x-2">
        <span className="font-semibold">{ticker}</span>
        <span className="truncate text-tv-muted">{nombre}</span>
        <span className="text-tv-muted">· {temporalidad}</span>
        {mercado ? <span className="text-tv-muted">{mercado}</span> : null}
      </div>
      <div className="flex flex-wrap gap-x-3 tabular-nums">
        <Campo etiqueta="A" valor={formatoPrecio.format(lectura.open)} />
        <Campo etiqueta="Máx" valor={formatoPrecio.format(lectura.high)} />
        <Campo etiqueta="Mín" valor={formatoPrecio.format(lectura.low)} />
        <Campo etiqueta="Cierre" valor={formatoPrecio.format(lectura.close)} />
        <span className={alcista ? "text-tv-up" : "text-tv-down"}>
          {formatoCambio.format(lectura.cambio)} ({formatoCambio.format(lectura.cambioPct)}%)
        </span>
        <Campo etiqueta="Vol" valor={formatoVolumen.format(lectura.volume)} />
      </div>
      {lectura.comparaciones.length > 0 && (
        <div className="flex flex-wrap gap-x-3">
          {lectura.comparaciones.map((item) => (
            <span key={item.ticker} className="inline-flex items-center gap-1.5 tabular-nums">
              <span className="inline-block h-2 w-2 rounded-full" style={{ background: item.color }} />
              <span>{item.ticker}</span>
              <span className={item.cambioPct >= 0 ? "text-tv-up" : "text-tv-down"}>
                {formatoCambio.format(item.cambioPct)}%
              </span>
            </span>
          ))}
        </div>
      )}
      {estado.indicadores.length > 0 && (
        <div className="mt-1 flex flex-wrap gap-1.5">
          {estado.indicadores.map((indicador) => (
            <button
              key={indicador.uid}
              type="button"
              className="pointer-events-auto inline-flex items-center gap-1 rounded bg-tv-hover px-1.5 py-0.5 text-[12px] text-tv-text"
              onClick={() => quitarIndicador(indicador.uid)}
            >
              <span className="inline-block h-2 w-2 rounded-full" style={{ background: colorIndicador(indicador.tipo) }} />
              {nombreIndicador(indicador.tipo)}
              {muestraPeriodo(indicador.tipo) ? ` ${indicador.periodo}` : ""}
              <span aria-hidden="true">×</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function muestraPeriodo(tipo: string): boolean {
  return tipo === "sma" || tipo === "ema" || tipo === "vwma" || tipo === "bb" || tipo === "rsi" || tipo === "stoch" || tipo === "cci" || tipo === "atr" || tipo === "supertrend";
}

interface MercadoCargado {
  clave: string;
  velas: Vela[];
  extras: Vela[][];
}

function claveMercado(ticker: string, temporalidad: string, comparaciones: readonly string[]): string {
  return `${ticker}|${temporalidad}|${comparaciones.join(",")}`;
}

function Campo({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  return (
    <span>
      <span className="text-tv-muted">{etiqueta} </span>
      <span>{valor}</span>
    </span>
  );
}

function modoDeCruz(herramienta: HerramientaId, iman: Iman): CrosshairMode {
  if (herramienta === "cursor") return CrosshairMode.Hidden;
  if (iman === "strong") return CrosshairMode.MagnetOHLC;
  if (iman === "weak") return CrosshairMode.Magnet;
  return CrosshairMode.Normal;
}

function claseCursor(herramienta: HerramientaId): string {
  if (herramienta === "cursor") return "cursor-seleccion";
  if (herramienta === "text" || herramienta === "note") return "cursor-texto";
  return "cursor-cruz";
}
