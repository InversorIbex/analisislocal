import { useEffect, useRef, useState, type RefObject } from "react";
import type { ISeriesApi, SeriesType, Time } from "lightweight-charts";
import {
  crearDibujo,
  esHerramientaDibujo,
  estiloInicial,
  puntosNecesarios,
} from "@/lib/drawings/geometry";
import { CapaDibujos } from "@/lib/drawings/primitive";
import { useChartSession } from "@/state/chartSession";
import type { HerramientaId, Iman } from "@/types/chart";
import type { Dibujo, PuntoDibujo } from "@/types/drawing";
import type { Vela } from "@/types/market";

export interface EditorTexto {
  id?: string;
  tipo: "text" | "note";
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

/** Copia que sigue al ratón hasta que el usuario hace clic para soltarla. */
interface Colocacion {
  dibujo: Dibujo;
  originales: PuntoDibujo[];
  ancla: { x: number; y: number };
  modo: "libre" | "precio" | "tiempo";
}

export type MenuContexto =
  | { tipo: "dibujo"; id: string; x: number; y: number }
  | { tipo: "escala"; x: number; y: number };

interface Arrastre {
  id: string;
  parte: "cuerpo" | number;
  x: number;
  y: number;
  originales: PuntoDibujo[];
  modo: "libre" | "precio" | "tiempo";
  vivo: Dibujo;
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
  indiceRef,
  velasRef,
  puenteRef,
}: {
  contenedorRef: RefObject<HTMLDivElement | null>;
  serieRef: RefObject<ISeriesApi<SeriesType> | null>;
  indiceRef: RefObject<Map<Time, number>>;
  velasRef: RefObject<Vela[]>;
  puenteRef: { current: () => void };
}) {
  const {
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

  const indiceNumerico = () => {
    const mapa = new Map<number, number>();
    indiceRef.current.forEach((valor, tiempo) => mapa.set(Number(tiempo), valor));
    return mapa;
  };

  const refrescar = () => {
    const capa = capaRef.current;
    if (!capa) return;
    const override = arrastreRef.current?.vivo ?? null;
    const preview = arrastreRef.current
      ? null
      : construirPreview(herramientaRef.current, anclasRef.current, cursorRef.current);
    let dibujos = dibujosRef.current;
    if (override) dibujos = dibujos.map((dibujo) => (dibujo.id === override.id ? override : dibujo));
    if (preview) dibujos = [...dibujos, preview];
    const colocacion = colocacionRef.current;
    if (colocacion) dibujos = [...dibujos, colocacion.dibujo];
    capa.fijar({
      dibujos,
      ocultos: ocultarRef.current,
      seleccionado: colocacion?.dibujo.id ?? seleccionRef.current,
      indice: indiceNumerico(),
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

  const abrirEditor = (tipo: "text" | "note", punto: PuntoDibujo, id?: string, valor = "") => {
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
    } else if (texto) {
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
    } else {
      anclasRef.current = siguientes;
    }
    refrescar();
  };

  const procesarBajada = (evento: PointerEvent): boolean => {
    const destino = evento.target as HTMLElement | null;
    if (destino?.closest("button, input, textarea, [data-popup]")) return false;
    if (colocacionRef.current) {
      if (evento.button === 0) soltarColocacion(evento);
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
        return false;
      }
      const dibujo = dibujosRef.current.find((item) => item.id === impacto.id);
      seleccionRef.current = impacto.id;
      setSeleccion(impacto.id);
      clicRef.current = { id: impacto.id, x: coords.x, y: coords.y };
      barraPendienteRef.current = impacto.id;
      if (dibujo && (dibujo.tipo === "text" || dibujo.tipo === "note") && evento.detail >= 2 && dibujo.puntos[0]) {
        abrirEditor(dibujo.tipo, dibujo.puntos[0], dibujo.id, dibujo.texto ?? "");
        refrescar();
        return true;
      }
      if (dibujo && !dibujo.bloqueado) {
        arrastreRef.current = {
          id: dibujo.id,
          parte: impacto.parte,
          x: coords.x,
          y: coords.y,
          originales: dibujo.puntos.map((punto) => ({ ...punto })),
          modo: modoDe(dibujo),
          vivo: dibujo,
        };
      }
      refrescar();
      return true;
    }
    if (!esHerramientaDibujo(tipo)) return false;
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
        moverPunto(capa, punto, dx, dy, colocacion.modo, velasRef.current, imanRef.current),
      );
      colocacionRef.current = { ...colocacion, dibujo: { ...colocacion.dibujo, puntos } };
      refrescar();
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
        return moverPunto(capa, punto, dx, dy, arrastreRef.current?.modo ?? "libre", velasRef.current, imanRef.current);
      });
      arrastreRef.current = { ...arrastreRef.current, vivo: { ...arrastreRef.current.vivo, puntos } };
      refrescar();
      return;
    }
    if (esHerramientaDibujo(herramientaRef.current)) {
      const leido = capa.leer(coords.x, coords.y);
      cursorRef.current = leido ? imantar(leido, velasRef.current, imanRef.current) : null;
      refrescar();
      return;
    }
    if ((herramientaRef.current === "cursor" || herramientaRef.current === "crosshair") && contenedorRef.current) {
      const impacto = capa.impactar(coords.x, coords.y, coords.ancho, coords.alto);
      if (impacto) contenedorRef.current.dataset.sobreDibujo = "1";
      else delete contenedorRef.current.dataset.sobreDibujo;
    }
  };

  const procesarSubida = (evento: PointerEvent) => {
    const pendiente = barraPendienteRef.current;
    barraPendienteRef.current = null;
    if (pendiente && pendiente === seleccionRef.current && evento.button === 0) {
      setBarra({ id: pendiente, x: evento.clientX, y: evento.clientY });
    }
    const arrastre = arrastreRef.current;
    if (!arrastre) return;
    arrastreRef.current = null;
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
      cerrarMenu();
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
    contenedor.addEventListener("pointerdown", alBajar, true);
    contenedor.addEventListener("mousedown", alRaton, true);
    window.addEventListener("pointermove", procesarMovimiento);
    window.addEventListener("pointerup", alSubir);
    contenedor.addEventListener("contextmenu", procesarMenu, true);
    window.addEventListener("keydown", procesarTecla, true);
    return () => {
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

function imantar(punto: PuntoDibujo, velas: Vela[], iman: Iman): PuntoDibujo {
  if (iman === "off" || velas.length === 0) return punto;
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
): PuntoDibujo {
  const proy = capa.proyectar(punto);
  if (!proy) return punto;
  const x = modo === "precio" ? proy.x : proy.x + dx;
  const y = modo === "tiempo" ? proy.y : proy.y + dy;
  const leido = capa.leer(x, y);
  if (!leido) return punto;
  const ajustado = imantar(leido, velas, iman);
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
