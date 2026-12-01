import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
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
} from "@/types/chart";
import type { Dibujo } from "@/types/drawing";

interface BusquedaSimbolo {
  abierta: boolean;
  texto: string;
}

/** Formulario de parámetros de un indicador: nuevo (aún sin añadir) o uno ya en el gráfico. */
export type AjustesIndicador = { modo: "nuevo"; indicador: IndicadorActivo } | { modo: "editar"; uid: string };

interface ChartSessionValue {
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
    JSON.stringify(a.dibujos) === JSON.stringify(b.dibujos) &&
    JSON.stringify(a.indicadores) === JSON.stringify(b.indicadores)
  );
}

const ORDEN_IMAN: Iman[] = ["off", "weak", "strong"];

export function ChartSessionProvider({ children }: { children: ReactNode }) {
  // Se abre el último gráfico que tenías, con sus dibujos e indicadores.
  const [estado, setEstado] = useState<EstadoGrafico>(() => {
    const inicial = { ...ESTADO_INICIAL, ...cargarSesion() };
    return {
      ...inicial,
      dibujos: cargarDibujos(claveDibujos(inicial.ticker, inicial.temporalidad)),
      indicadores: cargarIndicadores(inicial.ticker),
    };
  });
  const [ajustes, setAjustes] = useState<AjustesIndicador | null>(null);
  const [puedeDeshacer, setPuedeDeshacer] = useState(false);
  const [puedeRehacer, setPuedeRehacer] = useState(false);
  const [herramienta, setHerramienta] = useState<HerramientaId>("crosshair");
  const [iman, setIman] = useState<Iman>("off");
  const [mantenerDibujo, setMantenerDibujo] = useState(false);
  const [ocultarDibujos, setOcultarDibujos] = useState(false);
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
        guardarIndicadores(actual.ticker, actual.indicadores);
        commit({
          ...actual,
          ...parcial,
          dibujos: cargarDibujos(claveDibujos(ticker, temporalidad)),
          indicadores: ticker !== actual.ticker ? cargarIndicadores(ticker) : actual.indicadores,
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
      commit({
        ...actual,
        comparaciones: actual.comparaciones.filter((item) => item !== ticker),
      });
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

  const ciclarIman = useCallback(() => {
    setIman((actual) => ORDEN_IMAN[(ORDEN_IMAN.indexOf(actual) + 1) % ORDEN_IMAN.length] ?? "off");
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
    guardarDibujos(claveDibujos(estado.ticker, estado.temporalidad), estado.dibujos);
    guardarIndicadores(estado.ticker, estado.indicadores);
    guardarSesion(estado);
  }, [estado]);

  const abrirBusqueda = useCallback((texto = "") => {
    setBusqueda({ abierta: true, texto });
  }, []);

  const cerrarBusqueda = useCallback(() => {
    setBusqueda({ abierta: false, texto: "" });
  }, []);

  useEffect(() => {
    const alTecla = (evento: KeyboardEvent) => {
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
      deshacer,
      rehacer,
      ciclarIman,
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

  return <ChartSessionContext.Provider value={valor}>{children}</ChartSessionContext.Provider>;
}

export function useChartSession() {
  const valor = useContext(ChartSessionContext);
  if (!valor) throw new Error("useChartSession debe usarse dentro de ChartSessionProvider");
  return valor;
}
