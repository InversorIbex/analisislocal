import { useEffect, useMemo, useRef, useState } from "react";
import {
  ColorType,
  CrosshairMode,
  HistogramSeries,
  LineSeries,
  LineStyle,
  type IPriceLine,
  PriceScaleMode,
  createChart,
  type IChartApi,
  type ISeriesApi,
  type MouseEventParams,
  type SeriesType,
  type Time,
} from "lightweight-charts";
import { ControlEscala } from "@/components/chart/ControlEscala";
import { useDibujos, type IndicadorBajo } from "@/components/chart/useDibujos";
import { BarraDibujo, EditorAnotacion, MenuDibujo } from "@/components/drawings/MenuDibujo";
import { PropiedadesDibujo } from "@/components/drawings/PropiedadesDibujo";
import { BarraFavoritas } from "@/components/drawings/BarraFavoritas";
import { BarraRepeticion, SelectorInicioRepeticion } from "@/components/chart/Repeticion";
import { useRepeticion } from "@/state/repeticion";
import { nombreCortoIndicador, nombreIndicador, resumenIndicador } from "@/data/indicators";
import { IconoEngranaje, IconoOjo } from "@/components/icons/Icons";
import { obtenerSimbolo } from "@/data/symbols";
import { formatoCambio, formatoFecha, formatoPrecio, formatoVolumen } from "@/lib/chart/format";
import {
  actualizarIndicadores,
  colorIndicador,
  estirarPaneles,
  metaSerie,
  montarIndicadores,
} from "@/lib/chart/pintarIndicadores";
import { cargarVista, claveDibujos, guardarVista } from "@/lib/drawings/storage";
import { esIntradia } from "@/lib/chart/sampleData";
import { crearSeriePrincipal, datosDeSerie } from "@/lib/chart/series";
import { opcionesGrafico, opcionesVolumen } from "@/lib/chart/theme";
import { cargarVelas } from "@/lib/market/yahoo";
import {
  periodoActualizacion,
  publicarActualizacion,
  useActualizacion,
} from "@/state/actualizacion";
import { publicarCarga, type EstadoCarga } from "@/state/carga";
import { escucharCruz, publicarCruz } from "@/state/disposicion";
import { useAlertas } from "@/state/alertas";
import { registrarCaptura } from "@/lib/captura";
import { useChartSession } from "@/state/chartSession";
import { crearCanalLectura, publicarLectura, useCanalLectura, type CanalLectura, type LecturaVista } from "@/state/lectura";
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
  const { estado, herramienta, iman, panel, esActivo } = useChartSession();
  // Con varios gráficos, solo el activo informa a la barra inferior y a la captura.
  const esActivoRef = useRef(esActivo);
  esActivoRef.current = esActivo;
  const panelRef = useRef(panel);
  panelRef.current = panel;
  const canalRef = useRef<CanalLectura | null>(null);
  if (canalRef.current === null) canalRef.current = crearCanalLectura();
  const canal = canalRef.current;
  const [carga, setCarga] = useState<EstadoCarga>({ fase: "inicial", texto: "Yahoo Finance" });
  const fijarCarga = (siguiente: EstadoCarga) => {
    setCarga(siguiente);
    if (esActivoRef.current) publicarCarga(siguiente);
  };
  const publicarAct = (cambios: Parameters<typeof publicarActualizacion>[0]) => {
    if (esActivoRef.current) publicarActualizacion(cambios);
  };
  /** true mientras este gráfico mueve su cruz para seguir a otro (no hay que reenviarla). */
  const siguiendoCruzRef = useRef(false);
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
  const [mercadoCompleto, setMercado] = useState<MercadoCargado | null>(null);
  // En modo repetición se pinta solo hasta la vela de corte.
  const repeticion = useRepeticion();
  const corte = repeticion.activa ? repeticion.corte : null;
  const mercado = useMemo(() => recortarMercado(mercadoCompleto, corte), [mercadoCompleto, corte]);
  const mercadoRef = useRef<MercadoCargado | null>(null);
  mercadoRef.current = mercado;
  /** Símbolo + temporalidad + tipo ya pintados: si no cambian, una actualización solo refresca velas. */
  const firmaPintadaRef = useRef("");
  const actualizacion = useActualizacion();
  /** Gráfico (símbolo|temporalidad) cuya vista se está mostrando; vacío mientras carga otro. */
  const vistaClaveRef = useRef("");
  const firmaIndicadoresRef = useRef("");

  const repeticionActivaRef = useRef(false);
  repeticionActivaRef.current = corte !== null;
  /** Guarda en local el zoom y la posición del gráfico que se está viendo. */
  const guardarVistaRef = useRef<() => void>(() => undefined);
  guardarVistaRef.current = () => {
    const clave = vistaClaveRef.current;
    // La vista de una repetición (datos recortados) no se guarda.
    if (repeticionActivaRef.current) return;
    const grafico = graficoRef.current;
    const velas = velasRef.current;
    if (!clave || !grafico || velas.length === 0) return;
    const rango = grafico.timeScale().getVisibleLogicalRange();
    if (!rango) return;
    const ultimo = velas.length - 1;
    const acotar = (indice: number) => Math.min(ultimo, Math.max(0, Math.round(indice)));
    const primera = velas[acotar(rango.from)];
    const ultimaVisible = velas[acotar(rango.to)];
    if (!primera || !ultimaVisible) return;
    guardarVista(clave, {
      desde: Number(primera.time),
      hasta: Number(ultimaVisible.time),
      ancho: rango.to - rango.from,
      margen: rango.to - ultimo,
      alFinal: rango.to >= ultimo - 0.5,
    });
  };
  const tema = useTema();
  const fondo = useFondo();
  const colores = coloresGrafico(tema, fondo);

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
    canal.publicar(lectura);
    if (esActivoRef.current) publicarLectura(lectura);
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
      // Solo los movimientos reales del ratón se envían a los demás gráficos.
      if (param.sourceEvent && !siguiendoCruzRef.current) {
        publicarCruz(panelRef.current, param.time === undefined ? null : Number(param.time));
      }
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

    // Cada vez que haces zoom o te desplazas, se guarda la vista (con una pequeña espera).
    let espera = 0;
    const alCambiarVista = () => {
      window.clearTimeout(espera);
      espera = window.setTimeout(() => guardarVistaRef.current(), 400);
    };
    const alSalir = () => guardarVistaRef.current();
    const alDejarGrafico = () => publicarCruz(panelRef.current, null);
    contenedor.addEventListener("pointerleave", alDejarGrafico);
    grafico.timeScale().subscribeVisibleLogicalRangeChange(alCambiarVista);
    window.addEventListener("pagehide", alSalir);

    return () => {
      window.clearTimeout(espera);
      guardarVistaRef.current();
      window.removeEventListener("pagehide", alSalir);
      contenedor.removeEventListener("pointerleave", alDejarGrafico);
      grafico.timeScale().unsubscribeVisibleLogicalRangeChange(alCambiarVista);
      grafico.unsubscribeCrosshairMove(alMover);
      // Se destruye después de las demás limpiezas (líneas de alerta, capa de dibujos…),
      // que aún tocan el gráfico; si no, dejarían un repintado pendiente sobre un gráfico ya destruido.
      queueMicrotask(() => grafico.remove());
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
    fijarCarga({ fase: "cargando", texto: "Cargando datos de mercado…" });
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
        if (velas.sinConexion) {
          const fecha = new Date(velas.sinConexion).toLocaleString("es-ES", { dateStyle: "short", timeStyle: "short" });
          fijarCarga({ fase: "sin-conexion", texto: `Sin conexión con Yahoo · mostrando datos guardados del ${fecha}` });
        } else {
          fijarCarga({ fase: "listo", texto: "Yahoo Finance" });
        }
        publicarAct({ ultima: Date.now(), error: null });
      } catch (error) {
        if (controlador.signal.aborted || id !== peticionRef.current) return;
        const texto = error instanceof Error ? error.message : "No se han podido cargar los datos.";
        fijarCarga({ fase: "error", texto });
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
      publicarAct({ actualizando: true });
      try {
        const velas = await cargarVelas(estado.ticker, estado.temporalidad, senal, true);
        const extras = await Promise.all(
          estado.comparaciones.map((ticker) =>
            cargarVelas(ticker, estado.temporalidad, senal, true).catch(() => [] as Vela[]),
          ),
        );
        if (id !== peticionRef.current || senal.aborted) return;
        setMercado({ clave, velas, extras, refresco: true });
        publicarAct({ ultima: Date.now(), error: null });
      } catch (error) {
        if (senal.aborted) return;
        publicarAct({
          error: error instanceof Error ? error.message : "No se han podido actualizar los precios.",
        });
      } finally {
        controlador = null;
        publicarAct({ actualizando: false });
      }
    };
    refrescarRef.current = () => void refrescar();

    if (!actualizacion.activa) {
      publicarAct({ proxima: null });
      return () => controlador?.abort();
    }
    let ultimoIntento = Date.now();
    const programar = () => publicarAct({ proxima: ultimoIntento + periodo });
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
      // Antes de vaciar el gráfico se guarda la vista del que se deja.
      guardarVistaRef.current();
      vistaClaveRef.current = "";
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
    const claveVista = claveDibujos(estado.ticker, estado.temporalidad);
    encuadrar(grafico, velas, esIntradia(estado.temporalidad), claveVista);
    vistaClaveRef.current = claveVista;
    principal.priceScale().applyOptions({ mode: MODO_ESCALA[estado.escala] });
    publicarRef.current(null);
    puenteRef.current();
  }, [mercado, estado.ticker, estado.temporalidad, estado.tipo, estado.comparaciones]);

  useEffect(() => {
    const grafico = graficoRef.current;
    const volumen = volumenRef.current;
    if (!grafico || !volumen) return;
    const clave = claveMercado(estado.ticker, estado.temporalidad, estado.comparaciones);
    const listo = mercado && mercado.clave === clave && mercado.velas.length > 0 ? mercado : null;
    const firma = listo ? `${clave}|${JSON.stringify(estado.indicadores)}` : "";
    // Actualización de precios con los mismos indicadores: solo cambian los datos,
    // sin tocar paneles ni alturas.
    if (
      listo?.refresco &&
      firma === firmaIndicadoresRef.current &&
      actualizarIndicadores(grafico, listo.velas, estado.indicadores, indicadoresSerieRef.current)
    ) {
      return;
    }
    for (const serie of indicadoresSerieRef.current) {
      try {
        grafico.removeSeries(serie);
      } catch {
        // La serie ya no está en el gráfico.
      }
    }
    indicadoresSerieRef.current = [];
    firmaIndicadoresRef.current = firma;
    if (!listo) {
      estirarPaneles(grafico);
      return;
    }
    indicadoresSerieRef.current = montarIndicadores(grafico, listo.velas, estado.indicadores);
    volumen.moveToPane(1);
    estirarPaneles(grafico);
  }, [mercado, estado.indicadores, estado.ticker, estado.temporalidad, estado.comparaciones]);

  // Al pasar a ser el gráfico activo, la barra inferior muestra sus datos.
  useEffect(() => {
    if (!esActivo) return;
    publicarCarga(carga);
    publicarRef.current(null);
  }, [esActivo, carga]);

  // Cruz sincronizada: sigue al gráfico sobre el que está el ratón, en la misma fecha.
  useEffect(
    () =>
      escucharCruz((origen, tiempo) => {
        if (origen === panelRef.current) return;
        const grafico = graficoRef.current;
        const serie = serieRef.current;
        const velas = velasRef.current;
        if (!grafico || !serie) return;
        siguiendoCruzRef.current = true;
        try {
          const indice = tiempo === null ? -1 : ultimaHasta(velas, tiempo);
          const vela = velas[indice];
          if (!vela) grafico.clearCrosshairPosition();
          else grafico.setCrosshairPosition(vela.close, vela.time, serie);
          // La leyenda muestra la vela que señala la cruz.
          publicarRef.current(vela ? indice : null);
        } finally {
          siguiendoCruzRef.current = false;
        }
      }),
    [],
  );

  // Captura del gráfico (botón de la cámara): imagen con una cabecera de símbolo y fecha.
  useEffect(() => {
    if (!esActivo) return;
    registrarCaptura(() => {
      const grafico = graficoRef.current;
      if (!grafico) return null;
      const imagen = grafico.takeScreenshot(true, false);
      const cabecera = 30;
      const lienzo = document.createElement("canvas");
      lienzo.width = imagen.width;
      lienzo.height = imagen.height + cabecera;
      const ctx = lienzo.getContext("2d");
      if (!ctx) return imagen;
      ctx.fillStyle = colores.fondo;
      ctx.fillRect(0, 0, lienzo.width, lienzo.height);
      ctx.drawImage(imagen, 0, cabecera);
      ctx.fillStyle = colores.texto;
      ctx.font = "bold 14px Trebuchet MS, Roboto, sans-serif";
      ctx.textBaseline = "middle";
      const info = obtenerSimbolo(estado.ticker);
      ctx.fillText(`${estado.ticker}  ·  ${info?.nombre ?? ""}  ·  ${etiquetaTemporalidad(estado.temporalidad)}`, 12, cabecera / 2);
      ctx.font = "12px Trebuchet MS, Roboto, sans-serif";
      ctx.textAlign = "right";
      ctx.globalAlpha = 0.7;
      ctx.fillText(`VistaLocal · ${new Date().toLocaleString("es-ES", { dateStyle: "short", timeStyle: "short" })}`, lienzo.width - 12, cabecera / 2);
      return lienzo;
    });
    return () => registrarCaptura(null);
  }, [esActivo, colores.fondo, colores.texto, estado.ticker, estado.temporalidad]);

  // Líneas de las alertas activas del símbolo que se está viendo.
  const alertas = useAlertas();
  const lineasAlertaRef = useRef<{ serie: ISeriesApi<SeriesType>; linea: IPriceLine }[]>([]);
  useEffect(() => {
    for (const { serie, linea } of lineasAlertaRef.current) {
      try {
        serie.removePriceLine(linea);
      } catch {
        // La serie ya no existe.
      }
    }
    lineasAlertaRef.current = [];
    const serie = serieRef.current;
    if (!serie) return;
    for (const alerta of alertas) {
      if (!alerta.activa || alerta.ticker !== estado.ticker) continue;
      const linea = serie.createPriceLine({
        price: alerta.precio,
        color: "#f7a600",
        lineWidth: 1,
        lineStyle: LineStyle.Dashed,
        axisLabelVisible: true,
        title: "🔔",
      });
      lineasAlertaRef.current.push({ serie, linea });
    }
  }, [alertas, mercado, estado.ticker, estado.tipo, estado.temporalidad, estado.comparaciones]);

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

  /** Línea de indicador bajo el ratón (a menos de 5 px), mirando en el panel que toque. */
  const indicadorEnRef = useRef<(clientX: number, clientY: number) => IndicadorBajo | null>(() => null);
  indicadorEnRef.current = (clientX, clientY) => {
    const grafico = graficoRef.current;
    const contenedor = contenedorRef.current;
    if (!grafico || !contenedor || indicadoresSerieRef.current.length === 0) return null;
    const x = clientX - contenedor.getBoundingClientRect().left;
    const escala = grafico.timeScale();
    if (x < 0 || x > escala.width()) return null;
    const logico = escala.coordinateToLogical(x);
    if (logico === null) return null;
    const paneles = grafico.panes();
    for (const serie of indicadoresSerieRef.current) {
      const meta = metaSerie(serie);
      if (!meta || serie.seriesType() !== "Line") continue;
      const panel = paneles[serie.getPane().paneIndex()];
      const caja = panel?.getHTMLElement()?.getBoundingClientRect();
      if (!caja || clientY < caja.top || clientY > caja.bottom) continue;
      const y = clientY - caja.top;
      // Distancia al tramo de línea entre las dos velas que rodean al ratón.
      const i0 = Math.floor(Number(logico));
      const punto = (indice: number) => {
        const dato = serie.dataByIndex(indice) as { value?: number; time?: Time } | null;
        if (!dato || typeof dato.value !== "number") return null;
        const px = escala.logicalToCoordinate(indice as never);
        const py = serie.priceToCoordinate(dato.value);
        return px === null || py === null ? null : { x: Number(px), y: Number(py) };
      };
      const p = punto(i0);
      const q = punto(i0 + 1);
      const d = p && q ? distanciaSegmento(x, y, p, q) : p ? Math.hypot(x - p.x, y - p.y) : q ? Math.hypot(x - q.x, y - q.y) : Infinity;
      if (d <= 5) return meta;
    }
    return null;
  };

  const { abrirAjustes } = useChartSession();
  const [propiedades, setPropiedades] = useState<string | null>(null);
  const interaccion = useDibujos({
    contenedorRef,
    serieRef,
    velasRef,
    puenteRef,
    indicadorEn: indicadorEnRef,
    onAjustesIndicador: (uid) => abrirAjustes({ modo: "editar", uid }),
    onPropiedades: setPropiedades,
  });
  const simbolo = obtenerSimbolo(estado.ticker);

  return (
    <div className="relative h-full min-h-0 w-full">
      <Leyenda
        ticker={estado.ticker}
        nombre={simbolo?.nombre ?? estado.ticker}
        mercado={simbolo?.mercado ?? ""}
        temporalidad={etiquetaTemporalidad(estado.temporalidad)}
        canal={canal}
      />
      <div
        ref={contenedorRef}
        className={`h-full w-full ${interaccion.colocando ? "cursor-mover" : claseCursor(herramienta)}`} style={{ background: colores.fondo }} />
      <ControlEscala />
      {esActivo ? <BarraFavoritas /> : null}
      {repeticion.activa && repeticion.eligiendo ? (
        <SelectorInicioRepeticion graficoRef={graficoRef} velas={mercadoCompleto?.velas ?? []} />
      ) : null}
      {repeticion.activa && esActivo ? <BarraRepeticion velas={mercadoCompleto?.velas ?? []} /> : null}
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
          onEditarTexto={interaccion.editarTexto}
          onPropiedades={setPropiedades}
        />
      ) : null}
      {interaccion.barra ? (
        <BarraDibujo
          barra={interaccion.barra}
          onCopiar={interaccion.duplicar}
          onCerrar={interaccion.cerrarBarra}
          onPropiedades={(id) => {
            interaccion.cerrarBarra();
            setPropiedades(id);
          }}
        />
      ) : null}
      {propiedades ? (
        <PropiedadesDibujo id={propiedades} temporalidad={estado.temporalidad} onCerrar={() => setPropiedades(null)} />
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
  canal,
}: {
  ticker: string;
  nombre: string;
  mercado: string;
  temporalidad: string;
  canal: CanalLectura;
}) {
  const lectura = useCanalLectura(canal);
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

/** Deja solo las velas hasta `corte` (incluida). Siempre deja al menos dos para poder dibujar. */
function recortarMercado(mercado: MercadoCargado | null, corte: number | null): MercadoCargado | null {
  if (!mercado || corte === null) return mercado;
  const hasta = (velas: Vela[]) => {
    let fin = velas.length;
    while (fin > 2 && Number(velas[fin - 1]?.time) > corte) fin--;
    return velas.slice(0, fin);
  };
  // Como un refresco: el gráfico conserva el zoom y sigue a la última vela si estabas al final.
  return { clave: mercado.clave, velas: hasta(mercado.velas), extras: mercado.extras.map(hasta), refresco: true };
}

interface MercadoCargado {
  clave: string;
  velas: Vela[];
  extras: Vela[][];
  /** true si viene de la actualización automática (no hay que reencuadrar el gráfico). */
  refresco?: boolean;
}

/** Recupera el zoom y la posición guardados para este gráfico; si no hay, usa el encuadre por defecto. */
function encuadrar(grafico: IChartApi, velas: Vela[], intradia: boolean, clave: string) {
  const escala = grafico.timeScale();
  const total = velas.length;
  const ultimo = total - 1;
  const vista = cargarVista(clave);
  if (vista && total > 0) {
    if (vista.alFinal) {
      // Estabas en las últimas velas: mismo zoom, mostrando lo más reciente.
      escala.setVisibleLogicalRange({ from: ultimo + vista.margen - vista.ancho, to: ultimo + vista.margen });
      return;
    }
    const desde = indicePorTiempo(velas, vista.desde);
    const hasta = indicePorTiempo(velas, vista.hasta);
    if (desde !== null && hasta !== null && hasta > desde) {
      escala.setVisibleLogicalRange({ from: desde, to: hasta });
      return;
    }
  }
  if (intradia) escala.setVisibleLogicalRange({ from: Math.max(0, total - 140), to: total + 5 });
  else escala.fitContent();
}

/** Primera vela con tiempo >= `tiempo` (búsqueda binaria), o null si queda fuera de los datos. */
/** Índice de la última vela con tiempo <= `tiempo` (-1 si no hay ninguna). */
function ultimaHasta(velas: Vela[], tiempo: number): number {
  let bajo = 0;
  let alto = velas.length - 1;
  let encontrado = -1;
  while (bajo <= alto) {
    const medio = (bajo + alto) >> 1;
    if (Number(velas[medio]!.time) <= tiempo) {
      encontrado = medio;
      bajo = medio + 1;
    } else {
      alto = medio - 1;
    }
  }
  return encontrado;
}

function indicePorTiempo(velas: Vela[], tiempo: number): number | null {
  if (velas.length === 0 || tiempo > Number(velas[velas.length - 1]?.time)) return null;
  let bajo = 0;
  let alto = velas.length - 1;
  while (bajo < alto) {
    const medio = (bajo + alto) >> 1;
    if (Number(velas[medio]?.time) < tiempo) bajo = medio + 1;
    else alto = medio;
  }
  return bajo;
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

function distanciaSegmento(x: number, y: number, a: { x: number; y: number }, b: { x: number; y: number }): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const largo = dx * dx + dy * dy;
  const t = largo === 0 ? 0 : Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / largo));
  return Math.hypot(x - (a.x + t * dx), y - (a.y + t * dy));
}

function claseCursor(herramienta: HerramientaId): string {
  if (herramienta === "cursor") return "cursor-seleccion";
  if (herramienta === "text" || herramienta === "note" || herramienta === "callout") return "cursor-texto";
  if (herramienta === "zoom") return "cursor-lupa";
  return "cursor-cruz";
}
