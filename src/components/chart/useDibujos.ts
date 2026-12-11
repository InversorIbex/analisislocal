import { useEffect, useRef, useState, type RefObject } from "react";
import type { ISeriesApi, SeriesType } from "lightweight-charts";
import {
  crearDibujo,
  esHerramientaDibujo,
  esIcono,
  estiloInicial,
  MULTIPUNTO,
  TAM_ICONO,
  TAMANOS_ICONO,
  puntosNecesarios,
  TRAZO_LIBRE,
} from "@/lib/drawings/geometry";
import { CapaDibujos } from "@/lib/drawings/primitive";
import { useChartSession } from "@/state/chartSession";
import type { HerramientaId, Iman } from "@/types/chart";
import type { Dibujo, PuntoDibujo } from "@/types/drawing";
import type { Vela } from "@/types/market";

export interface EditorTexto {
  id?: string;
  tipo: "text" | "note" | "callout";
  punto: PuntoDibujo;
  valor: string;
  x: number;
  y: number;
}

/** Barra flotante que aparece al pulsar un dibujo (Copiar, Eliminar, color…). */
export interface BarraFlotante {
  id: string;
  x: number;
  y: number;
}

/**
 * Copia que sigue al ratón. Se suelta al levantar el botón: se puede pulsar,
 * arrastrar y soltar donde se quiera, o hacer un clic simple.
 */
interface Colocacion {
  dibujo: Dibujo;
  originales: PuntoDibujo[];
  ancla: { x: number; y: number };
  modo: "libre" | "precio" | "tiempo";
  /** true desde que se pulsa el botón: al levantarlo se suelta la copia. */
  agarrada: boolean;
}

/** Línea de un indicador que hay bajo el ratón. */
export interface IndicadorBajo {
  uid: string;
  linea: string;
}

export type MenuContexto =
  | { tipo: "dibujo"; id: string; x: number; y: number }
  | { tipo: "indicador"; uid: string; linea: string; x: number; y: number }
  | { tipo: "grafico"; punto: PuntoDibujo; x: number; y: number }
  | { tipo: "escala"; x: number; y: number };

interface Arrastre {
  id: string;
  parte: "cuerpo" | number;
  x: number;
  y: number;
  originales: PuntoDibujo[];
  modo: "libre" | "precio" | "tiempo";
  vivo: Dibujo;
  /** Ctrl + arrastrar: se mueve una copia y el original se queda donde estaba. */
  clon: boolean;
}

interface Coordenadas {
  x: number;
  y: number;
  ancho: number;
  alto: number;
}

export function useDibujos({
  contenedorRef,
  serieRef,
  velasRef,
  puenteRef,
  indicadorEn,
  onAjustesIndicador,
  onPropiedades,
}: {
  contenedorRef: RefObject<HTMLDivElement | null>;
  serieRef: RefObject<ISeriesApi<SeriesType> | null>;
  velasRef: RefObject<Vela[]>;
  puenteRef: { current: () => void };
  /** Línea de indicador bajo unas coordenadas de pantalla, si la hay. */
  indicadorEn: RefObject<(clientX: number, clientY: number) => IndicadorBajo | null>;
  onAjustesIndicador: (uid: string) => void;
  /** Abre la ventana «Propiedades» de un dibujo. */
  onPropiedades: (id: string) => void;
}) {
  const {
    esActivo,
    estado,
    herramienta,
    setHerramienta,
    iman,
    mantenerDibujo,
    ocultarDibujos,
    anadirDibujo,
    actualizarDibujo,
    eliminarDibujo,
  } = useChartSession();
  const [seleccion, setSeleccion] = useState<string | null>(null);
  const [menu, setMenu] = useState<MenuContexto | null>(null);
  const [editor, setEditor] = useState<EditorTexto | null>(null);
  const [barra, setBarra] = useState<BarraFlotante | null>(null);
  const [colocando, setColocando] = useState(false);

  const capaRef = useRef<CapaDibujos | null>(null);
  if (capaRef.current === null) capaRef.current = new CapaDibujos();
  const serieAdjunta = useRef<ISeriesApi<SeriesType> | null>(null);
  const dibujosRef = useRef(estado.dibujos);
  const esActivoRef = useRef(esActivo);
  esActivoRef.current = esActivo;
  const herramientaRef = useRef(herramienta);
  const imanRef = useRef(iman);
  const mantenerRef = useRef(mantenerDibujo);
  const ocultarRef = useRef(ocultarDibujos);
  const seleccionRef = useRef(seleccion);
  const escalaRef = useRef(estado.escala);
  const menuRef = useRef(menu);
  const editorRef = useRef(editor);
  const anclasRef = useRef<PuntoDibujo[]>([]);
  const cursorRef = useRef<PuntoDibujo | null>(null);
  const arrastreRef = useRef<Arrastre | null>(null);
  const portapapelesRef = useRef<Dibujo | null>(null);
  const colocacionRef = useRef<Colocacion | null>(null);
  /** Punto (en píxeles del lienzo) donde se pulsó por última vez un dibujo: sirve de «asa» al copiar. */
  const clicRef = useRef<{ id: string; x: number; y: number } | null>(null);
  /** Dibujo pulsado con el botón izquierdo cuya barra flotante se mostrará al soltar. */
  const barraPendienteRef = useRef<string | null>(null);
  /** Trazo a mano alzada (pincel, rotulador) mientras se arrastra. */
  const trazoLibreRef = useRef<Dibujo | null>(null);
  const ultimoTrazoRef = useRef<{ x: number; y: number } | null>(null);
  /** Rectángulo de la lupa mientras se arrastra. */
  const zoomRef = useRef<{ x: number; desde: PuntoDibujo; hasta: PuntoDibujo } | null>(null);
  const ajustesIndicadorRef = useRef(onAjustesIndicador);
  ajustesIndicadorRef.current = onAjustesIndicador;
  const propiedadesRef = useRef(onPropiedades);
  propiedadesRef.current = onPropiedades;
  const [puedePegar, setPuedePegar] = useState(false);
  const anadirRef = useRef(anadirDibujo);
  const actualizarRef = useRef(actualizarDibujo);
  const eliminarRef = useRef(eliminarDibujo);
  const setHerramientaRef = useRef(setHerramienta);

  dibujosRef.current = estado.dibujos;
  herramientaRef.current = herramienta;
  imanRef.current = iman;
  mantenerRef.current = mantenerDibujo;
  ocultarRef.current = ocultarDibujos;
  seleccionRef.current = seleccion;
  escalaRef.current = estado.escala;
  menuRef.current = menu;
  editorRef.current = editor;
  anadirRef.current = anadirDibujo;
  actualizarRef.current = actualizarDibujo;
  eliminarRef.current = eliminarDibujo;
  setHerramientaRef.current = setHerramienta;

  const refrescar = () => {
    const capa = capaRef.current;
    if (!capa) return;
    const arrastre = arrastreRef.current;
    const override = arrastre && !arrastre.clon ? arrastre.vivo : null;
    const preview = arrastre
      ? null
      : construirPreview(herramientaRef.current, anclasRef.current, cursorRef.current);
    let dibujos = dibujosRef.current;
    if (override) dibujos = dibujos.map((dibujo) => (dibujo.id === override.id ? override : dibujo));
    if (arrastre?.clon) dibujos = [...dibujos, arrastre.vivo];
    if (preview) dibujos = [...dibujos, preview];
    if (trazoLibreRef.current) dibujos = [...dibujos, trazoLibreRef.current];
    const zoom = zoomRef.current;
    if (zoom) {
      dibujos = [
        ...dibujos,
        { id: "preview", tipo: "zoom", puntos: [zoom.desde, zoom.hasta], estilo: estiloInicial("rectangle"), bloqueado: false },
      ];
    }
    const colocacion = colocacionRef.current;
    if (colocacion) dibujos = [...dibujos, colocacion.dibujo];
    const velas = velasRef.current;
    capa.fijar({
      dibujos,
      ocultos: ocultarRef.current,
      seleccionado: colocacion?.dibujo.id ?? (arrastre?.clon ? arrastre.vivo.id : seleccionRef.current),
      tiempos: velas.map((vela) => Number(vela.time)),
      cierres: velas.map((vela) => vela.close),
      velas,
      escala: escalaRef.current,
    });
  };

  const soltarHerramienta = () => {
    if (mantenerRef.current) return;
    herramientaRef.current = "crosshair";
    setHerramientaRef.current("crosshair");
  };

  const posicion = (x: number, y: number) => {
    const contenedor = contenedorRef.current;
    const lienzo = contenedor ? lienzoPrecio(contenedor) : null;
    if (!contenedor || !lienzo) return { x, y };
    const cajaLienzo = lienzo.getBoundingClientRect();
    const caja = contenedor.getBoundingClientRect();
    return { x: cajaLienzo.left - caja.left + x, y: cajaLienzo.top - caja.top + y };
  };

  const abrirEditor = (tipo: EditorTexto["tipo"], punto: PuntoDibujo, id?: string, valor = "") => {
    const proy = capaRef.current?.proyectar(punto);
    const sitio = proy ? posicion(proy.x, proy.y) : { x: 80, y: 80 };
    const siguiente: EditorTexto = { id, tipo, punto, valor, x: sitio.x, y: sitio.y };
    editorRef.current = siguiente;
    setEditor(siguiente);
  };

  const confirmarTexto = () => {
    const actual = editorRef.current;
    if (!actual) return;
    const texto = actual.valor.trim();
    if (actual.id) {
      if (texto) {
        dibujosRef.current = dibujosRef.current.map((dibujo) => (dibujo.id === actual.id ? { ...dibujo, texto } : dibujo));
        actualizarRef.current(actual.id, { texto });
      } else {
        dibujosRef.current = dibujosRef.current.filter((dibujo) => dibujo.id !== actual.id);
        eliminarRef.current(actual.id);
      }
    } else if (texto && actual.tipo !== "callout") {
      const dibujo = crearDibujo(actual.tipo, [actual.punto], texto);
      dibujosRef.current = [...dibujosRef.current, dibujo];
      anadirRef.current(dibujo);
      soltarHerramienta();
    }
    editorRef.current = null;
    setEditor(null);
    refrescar();
  };

  const cancelarTexto = () => {
    editorRef.current = null;
    setEditor(null);
    anclasRef.current = [];
    cursorRef.current = null;
    refrescar();
  };

  const cerrarMenu = () => {
    menuRef.current = null;
    setMenu(null);
  };

  const cerrarBarra = () => {
    barraPendienteRef.current = null;
    setBarra(null);
  };

  const modoDe = (dibujo: Dibujo): Colocacion["modo"] =>
    dibujo.tipo === "horizontal"
      ? "precio"
      : dibujo.tipo === "vertical"
        ? "tiempo"
        : "libre";

  /** Empieza a mover una copia de `origen` con el ratón. `ancla` es el punto del lienzo que «agarra» la copia. */
  const iniciarColocacion = (origen: Dibujo, ancla: { x: number; y: number } | null) => {
    const capa = capaRef.current;
    let agarre = ancla;
    if (!agarre && capa) {
      const proyectados = origen.puntos.map((punto) => capa.proyectar(punto)).filter((punto) => punto !== null);
      if (proyectados.length > 0) {
        agarre = {
          x: proyectados.reduce((suma, punto) => suma + punto.x, 0) / proyectados.length,
          y: proyectados.reduce((suma, punto) => suma + punto.y, 0) / proyectados.length,
        };
      }
    }
    if (!agarre) return;
    const originales = origen.puntos.map((punto) => ({ ...punto }));
    colocacionRef.current = {
      dibujo: {
        ...origen,
        id: crypto.randomUUID(),
        bloqueado: false,
        oculto: false,
        puntos: originales,
        estilo: { ...origen.estilo },
      },
      originales,
      ancla: agarre,
      modo: modoDe(origen),
      agarrada: false,
    };
    cerrarMenu();
    cerrarBarra();
    setColocando(true);
    refrescar();
  };

  const cancelarColocacion = () => {
    if (!colocacionRef.current) return;
    colocacionRef.current = null;
    setColocando(false);
    refrescar();
  };

  const soltarColocacion = (evento: { clientX: number; clientY: number }) => {
    const colocacion = colocacionRef.current;
    if (!colocacion) return;
    const final = colocacion.dibujo;
    colocacionRef.current = null;
    setColocando(false);
    dibujosRef.current = [...dibujosRef.current, final];
    anadirRef.current(final);
    seleccionRef.current = final.id;
    setSeleccion(final.id);
    const coords = coordenadas(evento, true);
    if (coords) clicRef.current = { id: final.id, x: coords.x, y: coords.y };
    setBarra({ id: final.id, x: evento.clientX, y: evento.clientY });
    refrescar();
  };

  const setValor = (valor: string) => {
    if (!editorRef.current) return;
    const siguiente = { ...editorRef.current, valor };
    editorRef.current = siguiente;
    setEditor(siguiente);
  };

  const coordenadas = (evento: { clientX: number; clientY: number }, permitirFuera: boolean): Coordenadas | null => {
    const contenedor = contenedorRef.current;
    if (!contenedor) return null;
    const lienzo = lienzoPrecio(contenedor);
    if (!lienzo) return null;
    const caja = lienzo.getBoundingClientRect();
    const x = evento.clientX - caja.left;
    const y = evento.clientY - caja.top;
    const fuera = x < 0 || y < 0 || x > caja.width || y > caja.height;
    if (fuera && !permitirFuera) return null;
    return {
      x: Math.min(caja.width, Math.max(0, x)),
      y: Math.min(caja.height, Math.max(0, y)),
      ancho: caja.width,
      alto: caja.height,
    };
  };

  const colocar = (punto: PuntoDibujo) => {
    const tipo = herramientaRef.current;
    const necesarios = puntosNecesarios(tipo);
    if (necesarios === 1) {
      anclasRef.current = [];
      cursorRef.current = null;
      if (tipo === "text" || tipo === "note") abrirEditor(tipo, punto);
      else {
        const dibujo = crearDibujo(tipo, [punto]);
        dibujosRef.current = [...dibujosRef.current, dibujo];
        anadirRef.current(dibujo);
        soltarHerramienta();
      }
      refrescar();
      return;
    }
    const siguientes = [...anclasRef.current, punto];
    if (siguientes.length >= necesarios) {
      anclasRef.current = [];
      cursorRef.current = null;
      const dibujo = crearDibujo(tipo, siguientes);
      dibujosRef.current = [...dibujosRef.current, dibujo];
      anadirRef.current(dibujo);
      soltarHerramienta();
      // El globo de texto pide su texto nada más colocarlo.
      if (tipo === "callout" && siguientes[1]) abrirEditor("callout", siguientes[1], dibujo.id);
    } else {
      anclasRef.current = siguientes;
    }
    refrescar();
  };

  /** Termina un trayecto o una polilínea (doble clic, Intro o clic sobre el primer punto). */
  const terminarMultipunto = (cerrado = false) => {
    const tipo = herramientaRef.current;
    const anclas = anclasRef.current;
    anclasRef.current = [];
    cursorRef.current = null;
    if (anclas.length >= 2) {
      const dibujo: Dibujo = { ...crearDibujo(tipo, anclas), ...(cerrado ? { cerrado: true } : {}) };
      dibujosRef.current = [...dibujosRef.current, dibujo];
      anadirRef.current(dibujo);
      soltarHerramienta();
    }
    refrescar();
  };

  /**
   * Doble clic propio: en Chrome los `pointerdown` llegan con `detail = 0`,
   * así que se compara con la pulsación anterior (menos de 400 ms y 6 px).
   */
  const ultimaPulsacionRef = useRef<{ t: number; x: number; y: number } | null>(null);
  const esDobleClic = (evento: PointerEvent): boolean => {
    const previa = ultimaPulsacionRef.current;
    const ahora = { t: evento.timeStamp, x: evento.clientX, y: evento.clientY };
    const doble =
      evento.detail >= 2 ||
      (!!previa && ahora.t - previa.t < 400 && Math.hypot(ahora.x - previa.x, ahora.y - previa.y) <= 6);
    ultimaPulsacionRef.current = doble ? null : ahora;
    return doble;
  };

  const procesarBajada = (evento: PointerEvent): boolean => {
    const destino = evento.target as HTMLElement | null;
    const doble = evento.button === 0 && !destino?.closest("button, input, textarea, [data-popup]") && esDobleClic(evento);
    if (destino?.closest("button, input, textarea, [data-popup]")) return false;
    if (colocacionRef.current) {
      // Se agarra la copia: sigue al ratón mientras el botón esté pulsado y se suelta al levantarlo.
      if (evento.button === 0) colocacionRef.current = { ...colocacionRef.current, agarrada: true };
      else cancelarColocacion();
      return true;
    }
    cerrarBarra();
    if (menuRef.current) {
      cerrarMenu();
      return true;
    }
    if (editorRef.current && evento.button === 0) {
      confirmarTexto();
      return true;
    }
    const capa = capaRef.current;
    const coords = coordenadas(evento, false);
    if (!capa || !coords) return false;
    if (evento.button === 2) {
      if (anclasRef.current.length > 0 && MULTIPUNTO.has(herramientaRef.current)) {
        terminarMultipunto();
        return true;
      }
      const impacto = capa.impactar(coords.x, coords.y, coords.ancho, coords.alto);
      if (impacto) {
        seleccionRef.current = impacto.id;
        setSeleccion(impacto.id);
        clicRef.current = { id: impacto.id, x: coords.x, y: coords.y };
        refrescar();
      }
      return false;
    }
    if (evento.button !== 0) return false;
    const tipo = herramientaRef.current;
    // Con la cruz o el puntero, pulsar un dibujo lo selecciona (como en TradingView).
    if (tipo === "cursor" || tipo === "crosshair") {
      const impacto = capa.impactar(coords.x, coords.y, coords.ancho, coords.alto);
      if (!impacto) {
        if (seleccionRef.current) {
          seleccionRef.current = null;
          setSeleccion(null);
          refrescar();
        }
        // Doble clic sobre la línea de un indicador: abre su configuración.
        if (doble) {
          const indicador = indicadorEn.current(evento.clientX, evento.clientY);
          if (indicador) {
            ajustesIndicadorRef.current(indicador.uid);
            return true;
          }
        }
        return false;
      }
      const dibujo = dibujosRef.current.find((item) => item.id === impacto.id);
      seleccionRef.current = impacto.id;
      setSeleccion(impacto.id);
      clicRef.current = { id: impacto.id, x: coords.x, y: coords.y };
      barraPendienteRef.current = impacto.id;
      if (dibujo && esEditable(dibujo) && doble) {
        const sitio = dibujo.tipo === "callout" ? dibujo.puntos[1] : dibujo.puntos[0];
        if (sitio) {
          abrirEditor(dibujo.tipo as EditorTexto["tipo"], sitio, dibujo.id, dibujo.texto ?? "");
          refrescar();
          return true;
        }
      }
      // Doble clic sobre cualquier otro dibujo: su ventana de propiedades.
      if (dibujo && doble) {
        barraPendienteRef.current = null;
        propiedadesRef.current(dibujo.id);
        refrescar();
        return true;
      }
      const clonar = (evento.ctrlKey || evento.metaKey) && impacto.parte === "cuerpo";
      if (dibujo && (clonar || !dibujo.bloqueado)) {
        const originales = dibujo.puntos.map((punto) => ({ ...punto }));
        arrastreRef.current = {
          id: dibujo.id,
          parte: clonar ? "cuerpo" : impacto.parte,
          x: coords.x,
          y: coords.y,
          originales,
          modo: modoDe(dibujo),
          vivo: clonar
            ? { ...dibujo, id: crypto.randomUUID(), bloqueado: false, oculto: false, estilo: { ...dibujo.estilo } }
            : dibujo,
          clon: clonar,
        };
        if (clonar) barraPendienteRef.current = null;
      }
      refrescar();
      return true;
    }
    if (tipo === "zoom") {
      const leido = capa.leer(coords.x, coords.y, true);
      if (!leido) return false;
      zoomRef.current = { x: coords.x, desde: leido, hasta: leido };
      refrescar();
      return true;
    }
    if (!esHerramientaDibujo(tipo)) return false;
    if (TRAZO_LIBRE.has(tipo)) {
      const leido = capa.leer(coords.x, coords.y, true);
      if (!leido) return false;
      trazoLibreRef.current = { ...crearDibujo(tipo, [leido]), id: "preview" };
      ultimoTrazoRef.current = { x: coords.x, y: coords.y };
      refrescar();
      return true;
    }
    if (MULTIPUNTO.has(tipo) && anclasRef.current.length > 0) {
      // Doble clic: el primer clic ya puso el último punto, el segundo termina.
      if (doble) {
        terminarMultipunto();
        return true;
      }
      // Clic sobre el primer punto: la polilínea se cierra.
      const primero = anclasRef.current[0] ? capa.proyectar(anclasRef.current[0]) : null;
      if (
        tipo === "polyline" &&
        primero &&
        anclasRef.current.length >= 3 &&
        Math.hypot(primero.x - coords.x, primero.y - coords.y) <= 8
      ) {
        terminarMultipunto(true);
        return true;
      }
    }
    const leido = capa.leer(coords.x, coords.y);
    if (!leido) return false;
    colocar(imantar(leido, velasRef.current, imanRef.current));
    return true;
  };

  const procesarMovimiento = (evento: PointerEvent) => {
    const capa = capaRef.current;
    if (!capa) return;
    const coords = coordenadas(evento, arrastreRef.current !== null || colocacionRef.current !== null);
    const colocacion = colocacionRef.current;
    if (colocacion && coords) {
      const dx = coords.x - colocacion.ancla.x;
      const dy = coords.y - colocacion.ancla.y;
      const puntos = colocacion.originales.map((punto) =>
        moverPunto(capa, punto, dx, dy, colocacion.modo, velasRef.current, imanRef.current, TRAZO_LIBRE.has(colocacion.dibujo.tipo)),
      );
      colocacionRef.current = { ...colocacion, dibujo: { ...colocacion.dibujo, puntos } };
      refrescar();
      return;
    }
    const trazoLibre = trazoLibreRef.current;
    if (trazoLibre) {
      const libre = coordenadas(evento, true);
      const ultimo = ultimoTrazoRef.current;
      if (!libre || (ultimo && Math.hypot(libre.x - ultimo.x, libre.y - ultimo.y) < 3)) return;
      const leido = capa.leer(libre.x, libre.y, true);
      if (!leido) return;
      ultimoTrazoRef.current = { x: libre.x, y: libre.y };
      trazoLibreRef.current = { ...trazoLibre, puntos: [...trazoLibre.puntos, leido] };
      refrescar();
      return;
    }
    if (zoomRef.current) {
      const libre = coordenadas(evento, true);
      const leido = libre ? capa.leer(libre.x, libre.y, true) : null;
      if (leido) {
        zoomRef.current = { ...zoomRef.current, hasta: leido };
        refrescar();
      }
      return;
    }
    if (!coords) {
      if (cursorRef.current) {
        cursorRef.current = null;
        refrescar();
      }
      if (contenedorRef.current) delete contenedorRef.current.dataset.sobreDibujo;
      return;
    }
    if (arrastreRef.current) {
      const dx = coords.x - arrastreRef.current.x;
      const dy = coords.y - arrastreRef.current.y;
      const puntos = arrastreRef.current.originales.map((punto, indice) => {
        if (arrastreRef.current?.parte !== "cuerpo" && arrastreRef.current?.parte !== indice) return punto;
        return moverPunto(
          capa,
          punto,
          dx,
          dy,
          arrastreRef.current?.modo ?? "libre",
          velasRef.current,
          imanRef.current,
          TRAZO_LIBRE.has(arrastreRef.current?.vivo.tipo ?? "trendline"),
        );
      });
      arrastreRef.current = { ...arrastreRef.current, vivo: { ...arrastreRef.current.vivo, puntos } };
      refrescar();
      return;
    }
    if (esHerramientaDibujo(herramientaRef.current)) {
      if (TRAZO_LIBRE.has(herramientaRef.current)) return;
      const leido = capa.leer(coords.x, coords.y);
      cursorRef.current = leido ? imantar(leido, velasRef.current, imanRef.current) : null;
      refrescar();
      return;
    }
    if ((herramientaRef.current === "cursor" || herramientaRef.current === "crosshair") && contenedorRef.current) {
      // Sobre un dibujo o la línea de un indicador el cursor pasa a ser una flecha
      // (y una mano sobre las asas de un dibujo seleccionado).
      const impacto = capa.impactar(coords.x, coords.y, coords.ancho, coords.alto);
      const sobre = impacto
        ? impacto.parte === "cuerpo"
          ? "1"
          : "asa"
        : indicadorEn.current(evento.clientX, evento.clientY)
          ? "1"
          : null;
      if (sobre) contenedorRef.current.dataset.sobreDibujo = sobre;
      else delete contenedorRef.current.dataset.sobreDibujo;
    }
  };

  const procesarSubida = (evento: PointerEvent) => {
    if (colocacionRef.current?.agarrada && evento.button === 0) {
      soltarColocacion(evento);
      return;
    }
    const trazoLibre = trazoLibreRef.current;
    if (trazoLibre) {
      trazoLibreRef.current = null;
      ultimoTrazoRef.current = null;
      if (trazoLibre.puntos.length >= 2) {
        const dibujo = { ...trazoLibre, id: crypto.randomUUID() };
        dibujosRef.current = [...dibujosRef.current, dibujo];
        anadirRef.current(dibujo);
        soltarHerramienta();
      }
      refrescar();
      return;
    }
    const zoom = zoomRef.current;
    if (zoom) {
      zoomRef.current = null;
      const capa = capaRef.current;
      const p = capa?.proyectar(zoom.desde);
      const q = capa?.proyectar(zoom.hasta);
      if (capa && p && q) capa.ampliar(p.x, q.x);
      herramientaRef.current = "crosshair";
      setHerramientaRef.current("crosshair");
      refrescar();
      return;
    }
    const pendiente = barraPendienteRef.current;
    barraPendienteRef.current = null;
    if (pendiente && pendiente === seleccionRef.current && evento.button === 0) {
      setBarra({ id: pendiente, x: evento.clientX, y: evento.clientY });
    }
    const arrastre = arrastreRef.current;
    if (!arrastre) return;
    arrastreRef.current = null;
    if (arrastre.clon) {
      if (JSON.stringify(arrastre.originales) !== JSON.stringify(arrastre.vivo.puntos)) {
        dibujosRef.current = [...dibujosRef.current, arrastre.vivo];
        anadirRef.current(arrastre.vivo);
        seleccionRef.current = arrastre.vivo.id;
        setSeleccion(arrastre.vivo.id);
      }
      refrescar();
      return;
    }
    if (JSON.stringify(arrastre.originales) !== JSON.stringify(arrastre.vivo.puntos)) {
      dibujosRef.current = dibujosRef.current.map((dibujo) => (dibujo.id === arrastre.id ? arrastre.vivo : dibujo));
      actualizarRef.current(arrastre.id, { puntos: arrastre.vivo.puntos });
    }
    refrescar();
  };

  const procesarMenu = (evento: MouseEvent) => {
    evento.preventDefault();
    const contenedor = contenedorRef.current;
    const capa = capaRef.current;
    if (!contenedor || !capa) return;
    const lienzo = lienzoPrecio(contenedor);
    if (lienzo) {
      const caja = lienzo.getBoundingClientRect();
      const enEje = evento.clientX > caja.right - 1 && evento.clientY >= caja.top && evento.clientY <= caja.bottom;
      if (enEje) {
        const siguiente: MenuContexto = { tipo: "escala", x: evento.clientX, y: evento.clientY };
        menuRef.current = siguiente;
        setMenu(siguiente);
        return;
      }
    }
    const coords = coordenadas(evento, false);
    if (!coords) return;
    const impacto = capa.impactar(coords.x, coords.y, coords.ancho, coords.alto);
    if (!impacto) {
      const indicador = indicadorEn.current(evento.clientX, evento.clientY);
      if (indicador) {
        cancelarColocacion();
        cerrarBarra();
        const siguiente: MenuContexto = { tipo: "indicador", ...indicador, x: evento.clientX, y: evento.clientY };
        menuRef.current = siguiente;
        setMenu(siguiente);
        return;
      }
      // Zona vacía del gráfico: alerta o línea horizontal en ese precio.
      const punto = capa.leer(coords.x, coords.y);
      if (!punto) {
        cerrarMenu();
        return;
      }
      cancelarColocacion();
      cerrarBarra();
      const siguiente: MenuContexto = { tipo: "grafico", punto, x: evento.clientX, y: evento.clientY };
      menuRef.current = siguiente;
      setMenu(siguiente);
      return;
    }
    cancelarColocacion();
    cerrarBarra();
    seleccionRef.current = impacto.id;
    setSeleccion(impacto.id);
    clicRef.current = { id: impacto.id, x: coords.x, y: coords.y };
    const siguiente: MenuContexto = { tipo: "dibujo", id: impacto.id, x: evento.clientX, y: evento.clientY };
    menuRef.current = siguiente;
    setMenu(siguiente);
    refrescar();
  };

  const copiarRef = useRef<() => void>(() => undefined);
  const pegarRef = useRef<() => void>(() => undefined);
  copiarRef.current = () => {
    const id = seleccionRef.current;
    const dibujo = dibujosRef.current.find((item) => item.id === id);
    if (!dibujo) return;
    portapapelesRef.current = {
      ...dibujo,
      puntos: dibujo.puntos.map((punto) => ({ ...punto })),
      estilo: { ...dibujo.estilo },
    };
    setPuedePegar(true);
  };
  pegarRef.current = () => {
    const origen = portapapelesRef.current;
    if (!origen) return;
    iniciarColocacion(origen, null);
  };

  /** «Copiar» de la barra flotante o del menú: la copia queda pegada al ratón hasta hacer clic. */
  const duplicarRef = useRef<() => void>(() => undefined);
  duplicarRef.current = () => {
    const id = seleccionRef.current;
    const dibujo = dibujosRef.current.find((item) => item.id === id);
    if (!dibujo) return;
    const ancla = clicRef.current && clicRef.current.id === dibujo.id ? clicRef.current : null;
    iniciarColocacion(dibujo, ancla);
  };

  const procesarTecla = (evento: KeyboardEvent) => {
    // Con varios gráficos, el teclado (copiar, pegar, borrar…) es solo para el activo.
    if (!esActivoRef.current) return;
    const destino = evento.target as HTMLElement | null;
    const escribe = destino?.tagName === "INPUT" || destino?.tagName === "TEXTAREA";
    if ((evento.ctrlKey || evento.metaKey) && !escribe && (evento.key === "c" || evento.key === "C")) {
      if (!seleccionRef.current) return;
      evento.preventDefault();
      evento.stopPropagation();
      copiarRef.current();
      return;
    }
    if ((evento.ctrlKey || evento.metaKey) && !escribe && (evento.key === "v" || evento.key === "V")) {
      if (!portapapelesRef.current) return;
      evento.preventDefault();
      evento.stopPropagation();
      pegarRef.current();
      return;
    }
    if (evento.key === "Enter" && !escribe && anclasRef.current.length > 0 && MULTIPUNTO.has(herramientaRef.current)) {
      evento.preventDefault();
      evento.stopPropagation();
      terminarMultipunto();
      return;
    }
    if (evento.key === "Escape" && menuRef.current) {
      evento.preventDefault();
      evento.stopPropagation();
      cerrarMenu();
      return;
    }
    if (evento.key === "Escape" && colocacionRef.current) {
      evento.preventDefault();
      evento.stopPropagation();
      cancelarColocacion();
      return;
    }
    if (evento.key === "Escape" && (editorRef.current || anclasRef.current.length > 0 || arrastreRef.current)) {
      evento.preventDefault();
      evento.stopPropagation();
      arrastreRef.current = null;
      cancelarTexto();
      return;
    }
    if (escribe || (evento.key !== "Delete" && evento.key !== "Backspace")) return;
    const id = seleccionRef.current;
    if (!id) return;
    const dibujo = dibujosRef.current.find((item) => item.id === id);
    if (!dibujo || dibujo.bloqueado) return;
    evento.preventDefault();
    evento.stopPropagation();
    eliminarRef.current(id);
    seleccionRef.current = null;
    setSeleccion(null);
    cerrarBarra();
  };

  puenteRef.current = () => {
    const serie = serieRef.current;
    const capa = capaRef.current;
    if (!serie || !capa) return;
    if (serieAdjunta.current !== serie) {
      serie.attachPrimitive(capa);
      serieAdjunta.current = serie;
    }
    refrescar();
  };

  useEffect(() => {
    if (seleccion && !estado.dibujos.some((dibujo) => dibujo.id === seleccion)) setSeleccion(null);
    if (barra && !estado.dibujos.some((dibujo) => dibujo.id === barra.id && !dibujo.oculto)) setBarra(null);
  }, [estado.dibujos, seleccion, barra]);

  useEffect(() => {
    refrescar();
  }, [estado.dibujos, ocultarDibujos, seleccion, estado.escala]);

  useEffect(() => {
    delete contenedorRef.current?.dataset.sobreDibujo;
    if (esHerramientaDibujo(herramienta)) {
      colocacionRef.current = null;
      setColocando(false);
      setBarra(null);
    }
    anclasRef.current = [];
    cursorRef.current = null;
    arrastreRef.current = null;
    trazoLibreRef.current = null;
    zoomRef.current = null;
    refrescar();
  }, [herramienta]);

  useEffect(() => {
    const contenedor = contenedorRef.current;
    if (!contenedor) return;
    let bloquear = false;
    const alBajar = (evento: PointerEvent) => {
      if (!procesarBajada(evento)) return;
      bloquear = true;
      if (evento.button === 0) evento.preventDefault();
      evento.stopPropagation();
    };
    const alRaton = (evento: MouseEvent) => {
      if (!bloquear) return;
      evento.preventDefault();
      evento.stopPropagation();
    };
    const alSubir = (evento: PointerEvent) => {
      procesarSubida(evento);
      bloquear = false;
    };
    // Pulsar fuera del gráfico (barra, lista de seguimiento…) cierra el menú contextual.
    const alBajarFuera = (evento: PointerEvent) => {
      const destino = evento.target as HTMLElement | null;
      if (!menuRef.current || !destino || contenedor.contains(destino) || destino.closest("[data-popup]")) return;
      cerrarMenu();
    };
    // Ctrl + rueda sobre un icono: lo agranda o lo achica (sin hacer zoom en el gráfico).
    const alRueda = (evento: WheelEvent) => {
      if (!evento.ctrlKey) return;
      const capa = capaRef.current;
      const coords = coordenadas(evento, false);
      if (!capa || !coords) return;
      const impacto = capa.impactar(coords.x, coords.y, coords.ancho, coords.alto);
      const dibujo = impacto ? dibujosRef.current.find((item) => item.id === impacto.id) : undefined;
      if (!dibujo || dibujo.bloqueado || !esIcono(dibujo.tipo)) return;
      evento.preventDefault();
      evento.stopPropagation();
      const actual = dibujo.tamIcono ?? TAM_ICONO;
      const siguiente =
        evento.deltaY < 0
          ? (TAMANOS_ICONO.find((t) => t > actual) ?? actual)
          : ([...TAMANOS_ICONO].reverse().find((t) => t < actual) ?? actual);
      if (siguiente !== actual) actualizarRef.current(dibujo.id, { tamIcono: siguiente });
    };
    contenedor.addEventListener("wheel", alRueda, { capture: true, passive: false });
    window.addEventListener("pointerdown", alBajarFuera, true);
    contenedor.addEventListener("pointerdown", alBajar, true);
    contenedor.addEventListener("mousedown", alRaton, true);
    window.addEventListener("pointermove", procesarMovimiento);
    window.addEventListener("pointerup", alSubir);
    contenedor.addEventListener("contextmenu", procesarMenu, true);
    window.addEventListener("keydown", procesarTecla, true);
    return () => {
      contenedor.removeEventListener("wheel", alRueda, { capture: true });
      window.removeEventListener("pointerdown", alBajarFuera, true);
      contenedor.removeEventListener("pointerdown", alBajar, true);
      contenedor.removeEventListener("mousedown", alRaton, true);
      window.removeEventListener("pointermove", procesarMovimiento);
      window.removeEventListener("pointerup", alSubir);
      contenedor.removeEventListener("contextmenu", procesarMenu, true);
      window.removeEventListener("keydown", procesarTecla, true);
    };
  }, [contenedorRef]);

  useEffect(() => {
    return () => {
      const serie = serieAdjunta.current;
      serieAdjunta.current = null;
      if (!serie || !capaRef.current) return;
      try {
        serie.detachPrimitive(capaRef.current);
      } catch {
        // La serie ya fue retirada con el gráfico.
      }
    };
  }, []);

  return {
    menu,
    editor,
    setValor,
    confirmarTexto,
    cancelarTexto,
    cerrarMenu,
    copiar: () => copiarRef.current(),
    pegar: () => pegarRef.current(),
    puedePegar,
    duplicar: () => duplicarRef.current(),
    editarTexto: (id: string) => {
      const dibujo = dibujosRef.current.find((item) => item.id === id);
      if (!dibujo || !esEditable(dibujo)) return;
      const sitio = dibujo.tipo === "callout" ? dibujo.puntos[1] : dibujo.puntos[0];
      if (sitio) abrirEditor(dibujo.tipo as EditorTexto["tipo"], sitio, dibujo.id, dibujo.texto ?? "");
    },
    barra: barra && barra.id === seleccion && !colocando && !menu ? barra : null,
    cerrarBarra,
    colocando,
    cancelarColocacion,
  };
}

function construirPreview(tipo: HerramientaId, anclas: PuntoDibujo[], cursor: PuntoDibujo | null): Dibujo | null {
  if (!esHerramientaDibujo(tipo)) return null;
  const puntos = cursor ? [...anclas, cursor] : [...anclas];
  if (puntos.length === 0) return null;
  if (anclas.length === 0 && puntosNecesarios(tipo) > 1) return null;
  return { id: "preview", tipo, puntos, estilo: { ...estiloInicial(tipo), opacidad: 80 }, bloqueado: false };
}

function esEditable(dibujo: Dibujo): boolean {
  return dibujo.tipo === "text" || dibujo.tipo === "note" || dibujo.tipo === "callout";
}

function imantar(punto: PuntoDibujo, velas: Vela[], iman: Iman): PuntoDibujo {
  if (iman === "off" || velas.length === 0) return punto;
  // En la zona vacía de la derecha (futuro) no hay velas a las que pegarse.
  const ultima = velas[velas.length - 1];
  if (ultima && punto.time > Number(ultima.time)) return punto;
  let mejor = velas[0];
  if (!mejor) return punto;
  let distancia = Number.POSITIVE_INFINITY;
  for (const vela of velas) {
    const delta = Math.abs(Number(vela.time) - punto.time);
    if (delta < distancia) {
      distancia = delta;
      mejor = vela;
    }
  }
  if (iman === "weak") return { time: Number(mejor.time), price: mejor.close };
  let precio = mejor.close;
  for (const candidato of [mejor.open, mejor.high, mejor.low, mejor.close]) {
    if (Math.abs(candidato - punto.price) < Math.abs(precio - punto.price)) precio = candidato;
  }
  return { time: Number(mejor.time), price: precio };
}

function moverPunto(
  capa: CapaDibujos,
  punto: PuntoDibujo,
  dx: number,
  dy: number,
  modo: Arrastre["modo"],
  velas: Vela[],
  iman: Iman,
  continuo = false,
): PuntoDibujo {
  const proy = capa.proyectar(punto);
  if (!proy) return punto;
  const x = modo === "precio" ? proy.x : proy.x + dx;
  const y = modo === "tiempo" ? proy.y : proy.y + dy;
  const leido = capa.leer(x, y, continuo);
  if (!leido) return punto;
  const ajustado = continuo ? leido : imantar(leido, velas, iman);
  if (modo === "precio") return { time: punto.time, price: ajustado.price };
  if (modo === "tiempo") return { time: ajustado.time, price: punto.price };
  return ajustado;
}

function lienzoPrecio(contenedor: HTMLElement): HTMLCanvasElement | null {
  let mejor: HTMLCanvasElement | null = null;
  let area = 0;
  for (const lienzo of contenedor.querySelectorAll("canvas")) {
    const caja = lienzo.getBoundingClientRect();
    const superficie = caja.width * caja.height;
    if (superficie > area) {
      area = superficie;
      mejor = lienzo;
    }
  }
  return mejor;
}
