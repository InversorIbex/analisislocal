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
import { BarraDibujo, EditorAnotacion, MenuDibujo } from "@/components/drawings/MenuDibujo";
import { nombreCortoIndicador, nombreIndicador, resumenIndicador } from "@/data/indicators";
import { IconoEngranaje, IconoOjo } from "@/components/icons/Icons";
import { obtenerSimbolo } from "@/data/symbols";
import { formatoCambio, formatoFecha, formatoPrecio, formatoVolumen } from "@/lib/chart/format";
import { colorIndicador, estirarPaneles, montarIndicadores } from "@/lib/chart/pintarIndicadores";
import { esIntradia } from "@/lib/chart/sampleData";
import { crearSeriePrincipal, datosDeSerie } from "@/lib/chart/series";
import { opcionesGrafico, opcionesVolumen } from "@/lib/chart/theme";
import { cargarVelas } from "@/lib/market/yahoo";
import {
  periodoActualizacion,
  publicarActualizacion,
  useActualizacion,
} from "@/state/actualizacion";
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
  const mercadoRef = useRef<MercadoCargado | null>(null);
  mercadoRef.current = mercado;
  /** Símbolo + temporalidad + tipo ya pintados: si no cambian, una actualización solo refresca velas. */
  const firmaPintadaRef = useRef("");
  const actualizacion = useActualizacion();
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
        publicarActualizacion({ ultima: Date.now(), error: null });
      } catch (error) {
        if (controlador.signal.aborted || id !== peticionRef.current) return;
        const texto = error instanceof Error ? error.message : "No se han podido cargar los datos.";
        publicarCarga({ fase: "error", texto });
      }
    })();
    return () => controlador.abort();
  }, [estado.ticker, estado.temporalidad, estado.comparaciones]);

  // Actualización automática: vuelve a pedir los datos sin caché cada cierto tiempo.
  const refrescarRef = useRef<() => void>(() => undefined);
  useEffect(() => {
    let controlador: AbortController | null = null;
    const periodo = periodoActualizacion(estado.temporalidad);
    const refrescar = async () => {
      const clave = claveMercado(estado.ticker, estado.temporalidad, estado.comparaciones);
      // Mientras carga un símbolo nuevo no tiene sentido refrescar el anterior.
      if (mercadoRef.current?.clave !== clave || controlador) return;
      const id = peticionRef.current;
      controlador = new AbortController();
      const senal = controlador.signal;
      publicarActualizacion({ actualizando: true });
      try {
        const velas = await cargarVelas(estado.ticker, estado.temporalidad, senal, true);
        const extras = await Promise.all(
          estado.comparaciones.map((ticker) =>
            cargarVelas(ticker, estado.temporalidad, senal, true).catch(() => [] as Vela[]),
          ),
        );
        if (id !== peticionRef.current || senal.aborted) return;
        setMercado({ clave, velas, extras, refresco: true });
        publicarActualizacion({ ultima: Date.now(), error: null });
      } catch (error) {
        if (senal.aborted) return;
        publicarActualizacion({
          error: error instanceof Error ? error.message : "No se han podido actualizar los precios.",
        });
      } finally {
        controlador = null;
        publicarActualizacion({ actualizando: false });
      }
    };
    refrescarRef.current = () => void refrescar();

    if (!actualizacion.activa) {
      publicarActualizacion({ proxima: null });
      return () => controlador?.abort();
    }
    let ultimoIntento = Date.now();
    const programar = () => publicarActualizacion({ proxima: ultimoIntento + periodo });
    programar();
    const temporizador = window.setInterval(() => {
      // Con la ventana minimizada u oculta no se gasta ninguna petición.
      if (document.hidden) return;
      ultimoIntento = Date.now();
      programar();
      void refrescar();
    }, periodo);
    const alVolver = () => {
      if (document.hidden || Date.now() - ultimoIntento < periodo) return;
      ultimoIntento = Date.now();
      programar();
      void refrescar();
    };
    document.addEventListener("visibilitychange", alVolver);
    return () => {
      window.clearInterval(temporizador);
      document.removeEventListener("visibilitychange", alVolver);
      controlador?.abort();
    };
  }, [actualizacion.activa, estado.ticker, estado.temporalidad, estado.comparaciones]);

  // Botón «Actualizar ahora» de la barra inferior.
  useEffect(() => {
    if (actualizacion.solicitud > 0) refrescarRef.current();
  }, [actualizacion.solicitud]);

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
    const firma = `${clave}|${estado.tipo}`;
    if (listo.refresco && firmaPintadaRef.current === firma && serieRef.current) {
      actualizarVelas(grafico, volumen, velas, extras);
      return;
    }
    firmaPintadaRef.current = firma;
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

    volumen.setData(velas.map(barraVolumen));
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

  /** Refresca los datos sin recrear las series y conservando lo que el usuario está mirando. */
  function actualizarVelas(grafico: IChartApi, volumen: ISeriesApi<"Histogram">, velas: Vela[], extras: Vela[][]) {
    const serie = serieRef.current;
    if (!serie) return;
    const previas = velasRef.current;
    const escala = grafico.timeScale();
    const rango = escala.getVisibleLogicalRange();

    serie.setData(datosDeSerie(estado.tipo, velas) as never);
    volumen.setData(velas.map(barraVolumen));
    extras.forEach((datos, indice) => {
      comparacionesRef.current[indice]?.setData(datos.map((vela) => ({ time: vela.time, value: vela.close })));
    });
    velasRef.current = velas;
    extrasRef.current = extras;
    indiceRef.current = new Map(velas.map((vela, indice) => [vela.time, indice]));

    if (rango && previas.length > 0) {
      // Si el usuario estaba viendo la última vela, el gráfico avanza con las nuevas;
      // si estaba mirando el pasado, se queda exactamente en las mismas fechas.
      const siguiendo = rango.to >= previas.length - 1.5;
      const ultimaPrevia = previas[previas.length - 1];
      const nuevaPosicion = ultimaPrevia ? indiceRef.current.get(ultimaPrevia.time) : undefined;
      const desplazamiento = siguiendo
        ? velas.length - previas.length
        : nuevaPosicion !== undefined
          ? nuevaPosicion - (previas.length - 1)
          : 0;
      if (desplazamiento !== 0) {
        escala.setVisibleLogicalRange({ from: rango.from + desplazamiento, to: rango.to + desplazamiento });
      } else {
        escala.setVisibleLogicalRange(rango);
      }
    }
    publicarRef.current(null);
    puenteRef.current();
  }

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
      <div
        ref={contenedorRef}
        className={`h-full w-full ${interaccion.colocando ? "cursor-mover" : claseCursor(herramienta)}`} style={{ background: colores.fondo }} />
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
          onCopiar={interaccion.duplicar}
        />
      ) : null}
      {interaccion.barra ? (
        <BarraDibujo barra={interaccion.barra} onCopiar={interaccion.duplicar} onCerrar={interaccion.cerrarBarra} />
      ) : null}
      {interaccion.colocando ? (
        <div className="pointer-events-none absolute top-3 left-1/2 z-20 -translate-x-1/2 rounded-md border border-tv-accent/60 bg-tv-panel/95 px-3 py-1.5 text-[12px] shadow-lg">
          Mueve el ratón para colocar la copia y <b>haz clic</b> para soltarla · <span className="text-tv-muted">Esc cancela</span>
        </div>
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
  const { estado, quitarIndicador, actualizarIndicador, abrirAjustes } = useChartSession();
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
        <div className="mt-1 flex flex-col items-start gap-0.5">
          {estado.indicadores.map((indicador) => (
            <div
              key={indicador.uid}
              className={`group pointer-events-auto inline-flex items-center gap-1 rounded border border-transparent px-1 text-[12px] hover:border-tv-border hover:bg-tv-panel ${
                indicador.oculto ? "opacity-50" : ""
              }`}
            >
              <button
                type="button"
                title="Pulsa para cambiar sus valores"
                className="inline-flex items-center gap-1.5 py-0.5 text-tv-text"
                onClick={() => abrirAjustes({ modo: "editar", uid: indicador.uid })}
              >
                <span className="inline-block h-2 w-2 rounded-full" style={{ background: colorIndicador(indicador) }} />
                <span title={nombreIndicador(indicador.tipo)}>{nombreCortoIndicador(indicador.tipo)}</span>
                <span className="text-tv-muted tabular-nums">{resumenIndicador(indicador)}</span>
              </button>
              <span className="hidden items-center gap-0.5 group-hover:inline-flex">
                <BotonLeyenda
                  nombre={indicador.oculto ? "Mostrar" : "Ocultar"}
                  onClick={() => actualizarIndicador(indicador.uid, { oculto: !indicador.oculto })}
                >
                  <IconoOjo size={14} cerrado={indicador.oculto} />
                </BotonLeyenda>
                <BotonLeyenda nombre="Configuración" onClick={() => abrirAjustes({ modo: "editar", uid: indicador.uid })}>
                  <IconoEngranaje size={14} />
                </BotonLeyenda>
                <BotonLeyenda nombre="Eliminar" onClick={() => quitarIndicador(indicador.uid)}>
                  <span aria-hidden="true" className="text-[14px] leading-none">×</span>
                </BotonLeyenda>
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function BotonLeyenda({ nombre, onClick, children }: { nombre: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={nombre}
      title={nombre}
      onClick={onClick}
      className="flex h-5 w-5 items-center justify-center rounded text-tv-muted hover:bg-tv-hover hover:text-tv-text"
    >
      {children}
    </button>
  );
}

interface MercadoCargado {
  clave: string;
  velas: Vela[];
  extras: Vela[][];
  /** true si viene de la actualización automática (no hay que reencuadrar el gráfico). */
  refresco?: boolean;
}

function barraVolumen(vela: Vela) {
  return {
    time: vela.time,
    value: vela.volume,
    color: vela.close >= vela.open ? "rgba(8, 153, 129, 0.55)" : "rgba(242, 54, 69, 0.55)",
  };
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
