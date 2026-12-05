import { useEffect, useRef, useState } from "react";
import { IconoCerrar, IconoMas } from "@/components/icons/Icons";
import { LogoSimbolo } from "@/components/symbol/LogoSimbolo";
import { obtenerSimbolo, recordarSimbolo } from "@/data/symbols";
import { formatoCambio, formatoPrecio } from "@/lib/chart/format";
import { useBusquedaSimbolos } from "@/lib/market/useBusquedaSimbolos";
import { cargarCotizacion, type Cotizacion } from "@/lib/market/yahoo";
import { useChartSession } from "@/state/chartSession";
import { useAlertas } from "@/state/alertas";
import {
  alternarPanel,
  alternarPanelSeguimiento,
  usePanelDerecho,
  anadirASeguimiento,
  moverEnSeguimiento,
  quitarDeSeguimiento,
  usePanelSeguimiento,
  useSeguimiento,
} from "@/state/seguimiento";

import { tr } from "@/i18n";

const REFRESCO = 60_000;

/** Columna derecha de iconos (como la de TradingView): lista de seguimiento, alertas y escáner. */
export function BarraDerecha() {
  const panel = usePanelDerecho();
  const alertasActivas = useAlertas().filter((alerta) => alerta.activa).length;
  const boton = (activo: boolean) =>
    `relative flex h-[38px] w-[38px] items-center justify-center rounded-md ${
      activo ? "bg-tv-hover text-tv-accent" : "text-tv-muted hover:bg-tv-hover hover:text-tv-text"
    }`;
  return (
    <aside className="flex w-[46px] shrink-0 flex-col items-center gap-1 border-l border-tv-border bg-tv-bg py-1">
      <button
        type="button"
        title={panel === "seguimiento" ? tr("Ocultar lista de seguimiento") : tr("Lista de seguimiento")}
        aria-label={tr("Lista de seguimiento")}
        aria-pressed={panel === "seguimiento"}
        onClick={() => alternarPanel("seguimiento")}
        className={boton(panel === "seguimiento")}
      >
        <IconoLista />
      </button>
      <button
        type="button"
        title={panel === "alertas" ? tr("Ocultar alertas") : tr("Alertas de precio")}
        aria-label={tr("Alertas")}
        aria-pressed={panel === "alertas"}
        onClick={() => alternarPanel("alertas")}
        className={boton(panel === "alertas")}
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
          <path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15Z" />
          <path d="M10 20.5a2 2 0 0 0 4 0" />
        </svg>
        {alertasActivas > 0 ? (
          <span className="absolute top-0.5 right-0.5 min-w-4 rounded-full bg-[#f7a600] px-1 text-[10px] leading-4 font-semibold text-black">
            {alertasActivas}
          </span>
        ) : null}
      </button>
      <button
        type="button"
        title={panel === "escaner" ? tr("Ocultar escáner") : tr("Escáner: busca acciones que cumplan condiciones")}
        aria-label={tr("Escáner")}
        aria-pressed={panel === "escaner"}
        onClick={() => alternarPanel("escaner")}
        className={boton(panel === "escaner")}
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 5h16l-6 7.5V18l-4 2v-7.5Z" />
        </svg>
      </button>
      <button
        type="button"
        title={panel === "estrategia" ? tr("Ocultar estrategia") : tr("Probar una estrategia (backtesting)")}
        aria-label={tr("Probar estrategia")}
        aria-pressed={panel === "estrategia"}
        onClick={() => alternarPanel("estrategia")}
        className={boton(panel === "estrategia")}
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3" />
          <path d="M7.5 15h9" />
        </svg>
      </button>
    </aside>
  );
}

/** Lista de acciones que sigues: precio, variación del día y acceso con un clic. */
export function ListaSeguimiento() {
  const abierto = usePanelSeguimiento();
  const lista = useSeguimiento();
  const { estado, elegirSimbolo } = useChartSession();
  const [cotizaciones, setCotizaciones] = useState<Record<string, Cotizacion | "error">>({});
  const [anadiendo, setAnadiendo] = useState(false);
  const [arrastrado, setArrastrado] = useState<string | null>(null);
  const pedidasRef = useRef(new Set<string>());
  const cotizacionesRef = useRef(cotizaciones);
  cotizacionesRef.current = cotizaciones;

  // Pide las cotizaciones que faltan y las refresca cada minuto (solo con la ventana visible).
  useEffect(() => {
    if (!abierto) return;
    const controlador = new AbortController();
    const pedir = async (tickers: string[]) => {
      // De tres en tres, para no saturar a Yahoo con listas largas.
      for (let i = 0; i < tickers.length; i += 3) {
        const tanda = tickers.slice(i, i + 3);
        const resultados = await Promise.all(
          tanda.map((ticker) =>
            cargarCotizacion(ticker, controlador.signal).then(
              (cotizacion) => [ticker, cotizacion] as const,
              () => [ticker, "error"] as const,
            ),
          ),
        );
        if (controlador.signal.aborted) return;
        setCotizaciones((actual) => ({ ...actual, ...Object.fromEntries(resultados) }));
      }
    };
    const nuevos = lista.filter((ticker) => !pedidasRef.current.has(ticker));
    for (const ticker of nuevos) pedidasRef.current.add(ticker);
    if (nuevos.length > 0) void pedir(nuevos);
    const temporizador = window.setInterval(() => {
      if (!document.hidden) void pedir(lista);
    }, REFRESCO);
    return () => {
      window.clearInterval(temporizador);
      controlador.abort();
      // Lo que se quedó a medias se vuelve a pedir la próxima vez.
      for (const ticker of nuevos) if (!(ticker in cotizacionesRef.current)) pedidasRef.current.delete(ticker);
    };
  }, [abierto, lista]);

  if (!abierto) return null;
  const actualEnLista = lista.includes(estado.ticker);

  return (
    <section className="flex w-[300px] shrink-0 flex-col border-l border-tv-border bg-tv-bg">
      <header className="flex h-10 shrink-0 items-center gap-1 border-b border-tv-border pr-1 pl-3">
        <h2 className="flex-1 text-[14px] font-semibold">{tr("Lista de seguimiento")}</h2>
        <button
          type="button"
          title={tr("Añadir símbolo")}
          aria-label={tr("Añadir símbolo")}
          onClick={() => setAnadiendo((actual) => !actual)}
          className={`flex h-7 w-7 items-center justify-center rounded ${
            anadiendo ? "bg-tv-hover text-tv-text" : "text-tv-muted hover:bg-tv-hover hover:text-tv-text"
          }`}
        >
          <IconoMas size={16} />
        </button>
        <button
          type="button"
          title={tr("Cerrar")}
          aria-label={tr("Cerrar lista de seguimiento")}
          onClick={alternarPanelSeguimiento}
          className="flex h-7 w-7 items-center justify-center rounded text-tv-muted hover:bg-tv-hover hover:text-tv-text"
        >
          <IconoCerrar size={14} />
        </button>
      </header>

      {anadiendo ? (
        <Buscador
          lista={lista}
          onAnadir={(ticker) => {
            anadirASeguimiento(ticker);
          }}
          onCerrar={() => setAnadiendo(false)}
        />
      ) : null}

      {!actualEnLista ? (
        <button
          type="button"
          onClick={() => anadirASeguimiento(estado.ticker)}
          className="mx-2 mt-2 flex items-center justify-center gap-1.5 rounded border border-dashed border-tv-border py-1.5 text-[12px] text-tv-muted hover:border-tv-accent hover:text-tv-text"
        >
          <IconoMas size={14} /> {" "}{tr("Añadir")}{" "} {estado.ticker}
        </button>
      ) : null}

      <div className="mt-1 grid grid-cols-[1fr_72px_58px_62px] px-3 py-1 text-[11px] text-tv-muted">
        <span>{tr("Símbolo")}</span>
        <span className="text-right">{tr("Último")}</span>
        <span className="text-right">{tr("Var.")}</span>
        <span className="text-right">{tr("Var. %")}</span>
      </div>

      <ul className="min-h-0 flex-1 overflow-y-auto pb-2">
        {lista.length === 0 ? (
          <li className="px-3 py-6 text-center text-[12px] text-tv-muted">
            {tr("Aún no sigues ninguna acción. Pulsa")}{" "} <b>+</b> {" "}{tr("para añadir.")}
          </li>
        ) : null}
        {lista.map((ticker) => {
          const cotizacion = cotizaciones[ticker];
          const datos = cotizacion && cotizacion !== "error" ? cotizacion : null;
          const color = datos ? (datos.cambio >= 0 ? "text-tv-up" : "text-tv-down") : "text-tv-muted";
          const activo = ticker === estado.ticker;
          return (
            <li
              key={ticker}
              draggable
              onDragStart={() => setArrastrado(ticker)}
              onDragEnd={() => setArrastrado(null)}
              onDragOver={(evento) => evento.preventDefault()}
              onDrop={() => {
                if (arrastrado) moverEnSeguimiento(arrastrado, ticker);
                setArrastrado(null);
              }}
              className={`group relative grid cursor-pointer grid-cols-[1fr_72px_58px_62px] items-center px-3 py-1.5 text-[13px] tabular-nums ${
                activo ? "bg-tv-hover" : "hover:bg-tv-hover"
              } ${arrastrado === ticker ? "opacity-40" : ""}`}
              onClick={() => elegirSimbolo(ticker)}
              title={obtenerSimbolo(ticker)?.nombre ?? ticker}
            >
              {activo ? <span className="absolute top-0 bottom-0 left-0 w-0.5 bg-tv-accent" /> : null}
              <span className="flex min-w-0 items-center gap-2">
                <LogoSimbolo ticker={ticker} tam={18} />
                <span className="truncate font-medium">{ticker}</span>
              </span>
              <span className="text-right">
                {datos ? formatoPrecio.format(datos.precio) : cotizacion === "error" ? "—" : "…"}
              </span>
              <span className={`text-right ${color}`}>{datos ? formatoCambio.format(datos.cambio) : ""}</span>
              <span className={`text-right ${color}`}>{datos ? `${formatoCambio.format(datos.cambioPct)}%` : ""}</span>
              <button
                type="button"
                aria-label={tr("Quitar {0} de la lista", ticker)}
                title={tr("Quitar de la lista")}
                onClick={(evento) => {
                  evento.stopPropagation();
                  quitarDeSeguimiento(ticker);
                }}
                className="absolute top-1/2 right-1 hidden h-5 w-5 -translate-y-1/2 items-center justify-center rounded bg-tv-panel text-tv-muted shadow group-hover:flex hover:text-tv-text"
              >
                <IconoCerrar size={12} />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Buscador({
  lista,
  onAnadir,
  onCerrar,
}: {
  lista: string[];
  onAnadir: (ticker: string) => void;
  onCerrar: () => void;
}) {
  const [consulta, setConsulta] = useState("");
  const { resultados } = useBusquedaSimbolos(consulta);
  const sugerencias = resultados.slice(0, 12);

  return (
    <div className="border-b border-tv-border p-2">
      <input
        autoFocus
        value={consulta}
        onChange={(evento) => setConsulta(evento.target.value)}
        onKeyDown={(evento) => {
          evento.stopPropagation();
          if (evento.key === "Escape") onCerrar();
          if (evento.key === "Enter") {
            const primero = sugerencias.find((item) => !lista.includes(item.ticker));
            if (primero) {
              recordarSimbolo(primero);
              onAnadir(primero.ticker);
              setConsulta("");
            }
          }
        }}
        placeholder={tr("Buscar símbolo para añadir")}
        spellCheck={false}
        className="h-8 w-full rounded bg-tv-panel px-2 text-[13px] outline-none placeholder:text-tv-muted focus:ring-1 focus:ring-tv-accent"
      />
      {consulta.trim() ? (
        <ul className="mt-1 max-h-60 overflow-y-auto">
          {sugerencias.map((item) => {
            const yaEsta = lista.includes(item.ticker);
            return (
              <li key={item.ticker}>
                <button
                  type="button"
                  disabled={yaEsta}
                  onClick={() => {
                    recordarSimbolo(item);
                    onAnadir(item.ticker);
                    setConsulta("");
                  }}
                  className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-[13px] hover:bg-tv-hover disabled:opacity-40"
                >
                  <LogoSimbolo ticker={item.ticker} tam={16} />
                  <span className="font-medium">{item.ticker}</span>
                  <span className="truncate text-tv-muted">{item.nombre}</span>
                  {yaEsta ? <span className="ml-auto text-[11px] text-tv-muted">{tr("En la lista")}</span> : null}
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}

function IconoLista() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
      <path d="M9 6h11M9 12h11M9 18h11" />
      <circle cx="4.5" cy="6" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="4.5" cy="12" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="4.5" cy="18" r="1.2" fill="currentColor" stroke="none" />
    </svg>
  );
}
