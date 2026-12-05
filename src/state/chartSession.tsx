import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { escucharCambios, publicarCambio, suscribirDisposicion, leerDisposicion, useDisposicion } from "@/state/disposicion";
import { ATAJOS_HERRAMIENTA } from "@/data/tools";
import {
  cargarDibujos,
  cargarIndicadores,
  cargarSesion,
  claveDibujos,
  guardarDibujos,
  guardarIndicadores,
  guardarSesion,
} from "@/lib/drawings/storage";
import {
  ESTADO_INICIAL,
  type EscalaId,
  type EstadoGrafico,
  type HerramientaId,
  type Iman,
  type IndicadorActivo,
  type OpcionComparacion,
} from "@/types/chart";
import type { Dibujo } from "@/types/drawing";

import { tr } from "@/i18n";

interface BusquedaSimbolo {
  abierta: boolean;
  texto: string;
}

/** Formulario de parámetros de un indicador: nuevo (aún sin añadir) o uno ya en el gráfico. */
export type AjustesIndicador = { modo: "nuevo"; indicador: IndicadorActivo } | { modo: "editar"; uid: string };

interface ChartSessionValue {
  /** Número del gráfico en la cuadrícula (0 = el primero). */
  panel: number;
  /** Es el gráfico al que van las barras de herramientas. */
  esActivo: boolean;
  estado: EstadoGrafico;
  puedeDeshacer: boolean;
  puedeRehacer: boolean;
  herramienta: HerramientaId;
  iman: Iman;
  mantenerDibujo: boolean;
  ocultarDibujos: boolean;
  busqueda: BusquedaSimbolo;
  cambiar: (parcial: Partial<EstadoGrafico>) => void;
  elegirSimbolo: (ticker: string) => void;
  agregarComparacion: (ticker: string) => void;
  quitarComparacion: (ticker: string) => void;
  configurarComparacion: (ticker: string, opcion: OpcionComparacion) => void;
  deshacer: () => void;
  rehacer: () => void;
  setHerramienta: (herramienta: HerramientaId) => void;
  ciclarIman: () => void;
  setMantenerDibujo: (activo: boolean) => void;
  setOcultarDibujos: (activo: boolean) => void;
  abrirBusqueda: (texto?: string) => void;
  cerrarBusqueda: () => void;
  anadirDibujo: (dibujo: Dibujo) => void;
  actualizarDibujo: (id: string, parcial: Partial<Dibujo>) => void;
  eliminarDibujo: (id: string) => void;
  borrarDibujos: () => void;
  bloquearDibujos: (bloquear: boolean) => void;
  anadirIndicador: (indicador: IndicadorActivo) => void;
  actualizarIndicador: (uid: string, parcial: Partial<IndicadorActivo>) => void;
  quitarIndicador: (uid: string) => void;
  ajustes: AjustesIndicador | null;
  abrirAjustes: (ajustes: AjustesIndicador) => void;
  cerrarAjustes: () => void;
}

const ChartSessionContext = createContext<ChartSessionValue | null>(null);

function igual(a: EstadoGrafico, b: EstadoGrafico): boolean {
  return (
    a.ticker === b.ticker &&
    a.temporalidad === b.temporalidad &&
    a.tipo === b.tipo &&
    a.escala === b.escala &&
    a.cuadricula === b.cuadricula &&
    a.comparaciones.join("|") === b.comparaciones.join("|") &&
    JSON.stringify(a.opcionesComparacion ?? {}) === JSON.stringify(b.opcionesComparacion ?? {}) &&
    JSON.stringify(a.dibujos) === JSON.stringify(b.dibujos) &&
    JSON.stringify(a.indicadores) === JSON.stringify(b.indicadores)
  );
}

const ORDEN_IMAN: Iman[] = ["off", "weak", "strong"];

// ── Herramienta de dibujo, imán, etc.: comunes a todos los gráficos ──────────
interface Herramientas {
  herramienta: HerramientaId;
  iman: Iman;
  mantenerDibujo: boolean;
  ocultarDibujos: boolean;
}
let herramientas: Herramientas = { herramienta: "crosshair", iman: "off", mantenerDibujo: false, ocultarDibujos: false };
const oyentesHerramientas = new Set<() => void>();
const suscribirHerramientas = (aviso: () => void) => {
  oyentesHerramientas.add(aviso);
  return () => {
    oyentesHerramientas.delete(aviso);
  };
};
function fijarHerramientas(cambios: Partial<Herramientas>) {
  herramientas = { ...herramientas, ...cambios };
  for (const aviso of oyentesHerramientas) aviso();
}
const setHerramienta = (herramienta: HerramientaId) => fijarHerramientas({ herramienta });
const setMantenerDibujo = (mantenerDibujo: boolean) => fijarHerramientas({ mantenerDibujo });
const setOcultarDibujos = (ocultarDibujos: boolean) => fijarHerramientas({ ocultarDibujos });
const ciclarIman = () =>
  fijarHerramientas({ iman: ORDEN_IMAN[(ORDEN_IMAN.indexOf(herramientas.iman) + 1) % ORDEN_IMAN.length] ?? "off" });

// ── Dibujos compartidos: dos gráficos del mismo símbolo y temporalidad ven los mismos ──
type OyenteDibujos = (origen: number, clave: string, dibujos: Dibujo[]) => void;
const oyentesDibujos = new Set<OyenteDibujos>();

// ── Sesión del gráfico activo, para las barras que están fuera de la cuadrícula ──
const sesiones = new Map<number, ChartSessionValue>();
const oyentesSesiones = new Set<() => void>();
const suscribirSesiones = (aviso: () => void) => {
  oyentesSesiones.add(aviso);
  const dejar = suscribirDisposicion(aviso);
  return () => {
    oyentesSesiones.delete(aviso);
    dejar();
  };
};
function avisarSesiones() {
  for (const aviso of oyentesSesiones) aviso();
}
function sesionActiva(): ChartSessionValue | null {
  return sesiones.get(leerDisposicion().activo) ?? sesiones.get(0) ?? null;
}

/** Da a sus hijos la sesión del gráfico activo (no pinta nada hasta que haya uno). */
export function SesionActiva({ children }: { children: ReactNode }) {
  const valor = useSyncExternalStore(suscribirSesiones, sesionActiva, sesionActiva);
  if (!valor) return null;
  return <ChartSessionContext.Provider value={valor}>{children}</ChartSessionContext.Provider>;
}

export function ChartSessionProvider({ children, panel = 0 }: { children: ReactNode; panel?: number }) {
  // Se abre el último gráfico que tenías, con sus dibujos e indicadores.
  const [estado, setEstado] = useState<EstadoGrafico>(() => {
    const inicial = { ...ESTADO_INICIAL, ...cargarSesion(panel) };
    return {
      ...inicial,
      dibujos: cargarDibujos(claveDibujos(inicial.ticker, inicial.temporalidad)),
      indicadores: cargarIndicadores(inicial.ticker, panel),
    };
  });
  const disposicion = useDisposicion();
  const esActivo = disposicion.activo === panel;
  const esActivoRef = useRef(esActivo);
  esActivoRef.current = esActivo;
  const [ajustes, setAjustes] = useState<AjustesIndicador | null>(null);
  const [puedeDeshacer, setPuedeDeshacer] = useState(false);
  const [puedeRehacer, setPuedeRehacer] = useState(false);
  const { herramienta, iman, mantenerDibujo, ocultarDibujos } = useSyncExternalStore(
    suscribirHerramientas,
    () => herramientas,
    () => herramientas,
  );
  const [busqueda, setBusqueda] = useState<BusquedaSimbolo>({ abierta: false, texto: "" });

  const presenteRef = useRef(estado);
  const pasado = useRef<EstadoGrafico[]>([]);
  const futuro = useRef<EstadoGrafico[]>([]);
  presenteRef.current = estado;

  const commit = useCallback((next: EstadoGrafico) => {
    const actual = presenteRef.current;
    if (igual(actual, next)) return;
    pasado.current.push(actual);
    if (pasado.current.length > 100) pasado.current.shift();
    futuro.current = [];
    presenteRef.current = next;
    setEstado(next);
    setPuedeDeshacer(true);
    setPuedeRehacer(false);
  }, []);

  const aplicar = useCallback(
    (parcial: Partial<EstadoGrafico>) => {
      const actual = presenteRef.current;
      const ticker = parcial.ticker ?? actual.ticker;
      const temporalidad = parcial.temporalidad ?? actual.temporalidad;
      if (ticker !== actual.ticker || temporalidad !== actual.temporalidad) {
        guardarDibujos(claveDibujos(actual.ticker, actual.temporalidad), actual.dibujos);
        // Los dibujos son de cada gráfico; los indicadores se quedan al cambiar de símbolo.
        commit({
          ...actual,
          ...parcial,
          dibujos: cargarDibujos(claveDibujos(ticker, temporalidad)),
        });
        return;
      }
      commit({ ...actual, ...parcial });
    },
    [commit],
  );

  const cambiar = useCallback(
    (parcial: Partial<EstadoGrafico>) => {
      aplicar(parcial);
    },
    [aplicar],
  );

  const elegirSimbolo = useCallback(
    (ticker: string) => {
      const actual = presenteRef.current;
      aplicar({
        ticker,
        comparaciones: actual.comparaciones.filter((item) => item !== ticker),
      });
    },
    [aplicar],
  );

  const agregarComparacion = useCallback(
    (ticker: string) => {
      const actual = presenteRef.current;
      if (ticker === actual.ticker || actual.comparaciones.includes(ticker)) return;
      if (actual.comparaciones.length >= 3) return;
      const escala: EscalaId = actual.comparaciones.length === 0 ? "percentage" : actual.escala;
      commit({
        ...actual,
        escala,
        comparaciones: [...actual.comparaciones, ticker],
      });
    },
    [commit],
  );

  const quitarComparacion = useCallback(
    (ticker: string) => {
      const actual = presenteRef.current;
      const opciones = { ...actual.opcionesComparacion };
      delete opciones[ticker];
      commit({
        ...actual,
        comparaciones: actual.comparaciones.filter((item) => item !== ticker),
        opcionesComparacion: opciones,
      });
    },
    [commit],
  );

  const configurarComparacion = useCallback(
    (ticker: string, opcion: OpcionComparacion) => {
      const actual = presenteRef.current;
      const previa = actual.opcionesComparacion?.[ticker] ?? {};
      commit({ ...actual, opcionesComparacion: { ...actual.opcionesComparacion, [ticker]: { ...previa, ...opcion } } });
    },
    [commit],
  );

  const deshacer = useCallback(() => {
    const previo = pasado.current.pop();
    if (!previo) return;
    futuro.current.push(presenteRef.current);
    presenteRef.current = previo;
    setEstado(previo);
    setPuedeDeshacer(pasado.current.length > 0);
    setPuedeRehacer(true);
  }, []);

  const rehacer = useCallback(() => {
    const siguiente = futuro.current.pop();
    if (!siguiente) return;
    pasado.current.push(presenteRef.current);
    presenteRef.current = siguiente;
    setEstado(siguiente);
    setPuedeDeshacer(true);
    setPuedeRehacer(futuro.current.length > 0);
  }, []);

  const anadirDibujo = useCallback(
    (dibujo: Dibujo) => {
      const actual = presenteRef.current;
      commit({ ...actual, dibujos: [...actual.dibujos, dibujo] });
    },
    [commit],
  );

  const actualizarDibujo = useCallback(
    (id: string, parcial: Partial<Dibujo>) => {
      const actual = presenteRef.current;
      commit({
        ...actual,
        dibujos: actual.dibujos.map((dibujo) => (dibujo.id === id ? { ...dibujo, ...parcial } : dibujo)),
      });
    },
    [commit],
  );

  const anadirIndicador = useCallback(
    (indicador: IndicadorActivo) => {
      const actual = presenteRef.current;
      commit({ ...actual, indicadores: [...actual.indicadores, indicador] });
    },
    [commit],
  );

  const actualizarIndicador = useCallback(
    (uid: string, parcial: Partial<IndicadorActivo>) => {
      const actual = presenteRef.current;
      commit({
        ...actual,
        indicadores: actual.indicadores.map((item) => (item.uid === uid ? { ...item, ...parcial } : item)),
      });
    },
    [commit],
  );

  const bloquearDibujos = useCallback(
    (bloquear: boolean) => {
      const actual = presenteRef.current;
      commit({ ...actual, dibujos: actual.dibujos.map((dibujo) => ({ ...dibujo, bloqueado: bloquear })) });
    },
    [commit],
  );

  const abrirAjustes = useCallback((siguiente: AjustesIndicador) => setAjustes(siguiente), []);
  const cerrarAjustes = useCallback(() => setAjustes(null), []);

  const quitarIndicador = useCallback(
    (uid: string) => {
      const actual = presenteRef.current;
      commit({ ...actual, indicadores: actual.indicadores.filter((item) => item.uid !== uid) });
    },
    [commit],
  );

  const eliminarDibujo = useCallback(
    (id: string) => {
      const actual = presenteRef.current;
      commit({ ...actual, dibujos: actual.dibujos.filter((dibujo) => dibujo.id !== id) });
    },
    [commit],
  );

  const borrarDibujos = useCallback(() => {
    commit({ ...presenteRef.current, dibujos: [] });
  }, [commit]);

  useEffect(() => {
    const clave = claveDibujos(estado.ticker, estado.temporalidad);
    guardarDibujos(clave, estado.dibujos);
    for (const oyente of oyentesDibujos) oyente(panel, clave, estado.dibujos);
    guardarIndicadores(estado.indicadores, panel);
    guardarSesion(estado, panel);
  }, [estado, panel]);

  // Si otro gráfico con el mismo símbolo y temporalidad cambia sus dibujos, se copian aquí.
  useEffect(() => {
    const oyente: OyenteDibujos = (origen, clave, dibujos) => {
      const actual = presenteRef.current;
      if (origen === panel || clave !== claveDibujos(actual.ticker, actual.temporalidad)) return;
      if (JSON.stringify(actual.dibujos) === JSON.stringify(dibujos)) return;
      const siguiente = { ...actual, dibujos };
      presenteRef.current = siguiente;
      setEstado(siguiente);
    };
    oyentesDibujos.add(oyente);
    return () => {
      oyentesDibujos.delete(oyente);
    };
  }, [panel]);

  // Sincronización: el gráfico activo avisa de su símbolo y temporalidad…
  useEffect(() => {
    if (!esActivo) return;
    publicarCambio({
      origen: panel,
      ticker: disposicion.sincSimbolo ? estado.ticker : undefined,
      temporalidad: disposicion.sincTemporalidad ? estado.temporalidad : undefined,
    });
  }, [esActivo, panel, estado.ticker, estado.temporalidad, disposicion.sincSimbolo, disposicion.sincTemporalidad]);

  // …y los demás lo siguen.
  useEffect(
    () =>
      escucharCambios((cambio) => {
        if (cambio.origen === panel) return;
        const actual = presenteRef.current;
        const parcial: Partial<EstadoGrafico> = {};
        if (cambio.ticker && cambio.ticker !== actual.ticker) {
          parcial.ticker = cambio.ticker;
          parcial.comparaciones = actual.comparaciones.filter((item) => item !== cambio.ticker);
        }
        if (cambio.temporalidad && cambio.temporalidad !== actual.temporalidad) parcial.temporalidad = cambio.temporalidad;
        if (Object.keys(parcial).length > 0) aplicar(parcial);
      }),
    [panel, aplicar],
  );

  const abrirBusqueda = useCallback((texto = "") => {
    setBusqueda({ abierta: true, texto });
  }, []);

  const cerrarBusqueda = useCallback(() => {
    setBusqueda({ abierta: false, texto: "" });
  }, []);

  useEffect(() => {
    const alTecla = (evento: KeyboardEvent) => {
      // Con varios gráficos, el teclado es solo para el activo.
      if (!esActivoRef.current) return;
      const destino = evento.target as HTMLElement | null;
      const escribe = destino?.tagName === "INPUT" || destino?.tagName === "TEXTAREA";
      const tecla = evento.key.toLowerCase();

      if ((evento.ctrlKey || evento.metaKey) && !escribe && tecla === "z") {
        evento.preventDefault();
        if (evento.shiftKey) rehacer();
        else deshacer();
        return;
      }
      if ((evento.ctrlKey || evento.metaKey) && !escribe && tecla === "y") {
        evento.preventDefault();
        rehacer();
        return;
      }
      if (evento.key === "Escape" && !escribe) {
        setHerramienta("crosshair");
        return;
      }
      if (document.querySelector("[data-popup]")) return;
      if (evento.altKey && !evento.ctrlKey && !evento.metaKey && !escribe) {
        const herramientaAtajo = ATAJOS_HERRAMIENTA[tecla];
        if (herramientaAtajo) {
          evento.preventDefault();
          setHerramienta(herramientaAtajo);
        }
        return;
      }
      if (
        !escribe &&
        !evento.ctrlKey &&
        !evento.metaKey &&
        !evento.altKey &&
        evento.key.length === 1 &&
        /[a-z0-9.]/i.test(evento.key)
      ) {
        evento.preventDefault();
        abrirBusqueda(evento.key);
      }
    };
    window.addEventListener("keydown", alTecla);
    return () => window.removeEventListener("keydown", alTecla);
  }, [abrirBusqueda, deshacer, rehacer]);

  const valor = useMemo<ChartSessionValue>(
    () => ({
      panel,
      esActivo,
      estado,
      puedeDeshacer,
      puedeRehacer,
      herramienta,
      iman,
      mantenerDibujo,
      ocultarDibujos,
      busqueda,
      cambiar,
      elegirSimbolo,
      agregarComparacion,
      quitarComparacion,
      configurarComparacion,
      deshacer,
      rehacer,
      setHerramienta,
      ciclarIman,
      setMantenerDibujo,
      setOcultarDibujos,
      abrirBusqueda,
      cerrarBusqueda,
      anadirDibujo,
      actualizarDibujo,
      eliminarDibujo,
      borrarDibujos,
      bloquearDibujos,
      anadirIndicador,
      actualizarIndicador,
      quitarIndicador,
      ajustes,
      abrirAjustes,
      cerrarAjustes,
    }),
    [
      panel,
      esActivo,
      estado,
      puedeDeshacer,
      puedeRehacer,
      herramienta,
      iman,
      mantenerDibujo,
      ocultarDibujos,
      busqueda,
      cambiar,
      elegirSimbolo,
      agregarComparacion,
      quitarComparacion,
      configurarComparacion,
      deshacer,
      rehacer,
      abrirBusqueda,
      cerrarBusqueda,
      anadirDibujo,
      actualizarDibujo,
      eliminarDibujo,
      borrarDibujos,
      bloquearDibujos,
      anadirIndicador,
      actualizarIndicador,
      quitarIndicador,
      ajustes,
      abrirAjustes,
      cerrarAjustes,
    ],
  );

  // Se apunta para que las barras de fuera de la cuadrícula puedan usarla si es la activa.
  useLayoutEffect(() => {
    sesiones.set(panel, valor);
    avisarSesiones();
  }, [panel, valor]);
  useLayoutEffect(
    () => () => {
      sesiones.delete(panel);
      avisarSesiones();
    },
    [panel],
  );

  return <ChartSessionContext.Provider value={valor}>{children}</ChartSessionContext.Provider>;
}

export function useChartSession() {
  const valor = useContext(ChartSessionContext);
  if (!valor) throw new Error(tr("useChartSession debe usarse dentro de ChartSessionProvider"));
  return valor;
}
