import { NOMBRES_LISTAS } from "@/data/listas";
import { useMemo, useState } from "react";
import { IconoCerrar } from "@/components/icons/Icons";
import { LogoSimbolo } from "@/components/symbol/LogoSimbolo";
import { condicionInicial, EditorCondicion } from "@/components/ui/EditorCondicion";
import { LISTAS_ESCANER } from "@/data/listas";
import { formatoPrecio } from "@/lib/chart/format";
import { describirCondicion, FILTROS_RAPIDOS } from "@/lib/condiciones";
import { useChartSession } from "@/state/chartSession";
import {
  cambiarConfig,
  detenerEscaner,
  escanear,
  tickersDeLista,
  useEscaner,
  type ResultadoEscaner,
} from "@/state/escaner";
import { anadirASeguimiento, alternarPanel, usePanelDerecho, useSeguimiento } from "@/state/seguimiento";
import { TEMPORALIDADES, type TemporalidadId } from "@/types/chart";

import { LOCALE, tr } from "@/i18n";

type Orden = "ticker" | "precio" | "variacion" | "rsi";

const campo = "h-8 w-full rounded border border-tv-border bg-tv-panel px-2 text-[12px] outline-none focus:border-tv-accent";
const porcentaje = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 2, minimumFractionDigits: 2, signDisplay: "always" });
const entero = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });

/** Panel derecho «Escáner»: filtra una lista de símbolos por condiciones técnicas. */
export function PanelEscaner() {
  const panel = usePanelDerecho();
  const { config, resultados, progreso, terminado } = useEscaner();
  const seguimiento = useSeguimiento();
  const { estado, elegirSimbolo } = useChartSession();
  const [verTodos, setVerTodos] = useState(false);
  const [editando, setEditando] = useState<number | null>(null);
  const [orden, setOrden] = useState<{ por: Orden; desc: boolean }>({ por: "variacion", desc: true });

  const ordenados = useMemo(() => {
    const lista = resultados.filter((item) => verTodos || item.cumple);
    const valor = (item: ResultadoEscaner) => (orden.por === "ticker" ? item.ticker : (item[orden.por] ?? Number.NEGATIVE_INFINITY));
    return [...lista].sort((a, b) => {
      const va = valor(a);
      const vb = valor(b);
      const comparacion = typeof va === "string" ? va.localeCompare(String(vb)) : va - (vb as number);
      return orden.desc ? -comparacion : comparacion;
    });
  }, [resultados, verTodos, orden]);

  if (panel !== "escaner") return null;

  const cumplen = resultados.filter((item) => item.cumple).length;
  const errores = resultados.filter((item) => item.error).length;
  const total = tickersDeLista(config.lista).length;
  const condiciones = config.condiciones;

  const cambiarOrden = (por: Orden) =>
    setOrden((actual) => ({ por, desc: actual.por === por ? !actual.desc : por !== "ticker" }));

  return (
    <section className="flex w-[380px] shrink-0 flex-col border-l border-tv-border bg-tv-bg text-[12px]" onKeyDown={(e) => e.stopPropagation()}>
      <header className="flex h-10 shrink-0 items-center gap-1 border-b border-tv-border pr-1 pl-3">
        <h2 className="flex-1 text-[14px] font-semibold">{tr("Escáner")}</h2>
        <button
          type="button"
          aria-label={tr("Cerrar escáner")}
          onClick={() => alternarPanel("escaner")}
          className="flex h-7 w-7 items-center justify-center rounded text-tv-muted hover:bg-tv-hover hover:text-tv-text"
        >
          <IconoCerrar size={14} />
        </button>
      </header>

      <div className="flex max-h-[55%] shrink-0 flex-col gap-2 overflow-y-auto border-b border-tv-border p-3">
        <div className="grid grid-cols-[1fr_88px] gap-2">
          <label>
            {tr("Lista")}
            <select value={config.lista} onChange={(e) => cambiarConfig({ lista: e.target.value })} className={campo}>
              <option value="seguimiento">{tr("Mi lista de seguimiento (")}{seguimiento.length})</option>
              {LISTAS_ESCANER.map((lista) => (
                <option key={lista.id} value={lista.id}>
                  {lista.nombre} ({lista.tickers.length})
                </option>
              ))}
            </select>
          </label>
          <label>
            {tr("Velas")}
            <select
              value={config.temporalidad}
              onChange={(e) => cambiarConfig({ temporalidad: e.target.value as TemporalidadId })}
              className={campo}
            >
              {TEMPORALIDADES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.etiqueta}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex items-center justify-between text-tv-muted">
          <span>{tr("Condiciones (se cumplen todas)")}</span>
          {condiciones.length > 0 ? (
            <button type="button" className="hover:text-tv-down" onClick={() => cambiarConfig({ condiciones: [] })}>
              {tr("Quitar todas")}
            </button>
          ) : null}
        </div>
        {condiciones.map((condicion, indice) => (
          <div key={indice} className="rounded border border-tv-border">
            <div className="flex items-center gap-1 px-2 py-1.5">
              <button
                type="button"
                className="min-w-0 flex-1 truncate text-left hover:text-tv-accent"
                title={tr("Editar condición")}
                onClick={() => setEditando(editando === indice ? null : indice)}
              >
                {describirCondicion(condicion)}
              </button>
              <button
                type="button"
                aria-label={tr("Quitar condición")}
                className="text-tv-muted hover:text-tv-down"
                onClick={() => {
                  cambiarConfig({ condiciones: condiciones.filter((_, i) => i !== indice) });
                  setEditando(null);
                }}
              >
                <IconoCerrar size={12} />
              </button>
            </div>
            {editando === indice ? (
              <div className="border-t border-tv-border p-2">
                <EditorCondicion
                  condicion={condicion}
                  onCambiar={(nueva) => cambiarConfig({ condiciones: condiciones.map((c, i) => (i === indice ? nueva : c)) })}
                />
              </div>
            ) : null}
          </div>
        ))}
        <div className="flex gap-2">
          <select
            className={`${campo} flex-1`}
            value=""
            onChange={(e) => {
              const filtro = FILTROS_RAPIDOS.find((item) => item.id === e.target.value);
              if (filtro) cambiarConfig({ condiciones: [...condiciones, ...filtro.condiciones] });
            }}
          >
            <option value="">{tr("+ Añadir filtro rápido…")}</option>
            {FILTROS_RAPIDOS.map((filtro) => (
              <option key={filtro.id} value={filtro.id}>
                {filtro.etiqueta}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="shrink-0 rounded border border-tv-border px-2 hover:bg-tv-hover"
            onClick={() => {
              cambiarConfig({ condiciones: [...condiciones, condicionInicial()] });
              setEditando(condiciones.length);
            }}
          >
            {tr("+ Personalizada")}
          </button>
        </div>

        {progreso ? (
          <div className="flex items-center gap-2">
            <div className="h-1.5 flex-1 overflow-hidden rounded bg-tv-panel">
              <div className="h-full bg-tv-accent transition-all" style={{ width: `${(progreso.hechos / Math.max(progreso.total, 1)) * 100}%` }} />
            </div>
            <span className="text-tv-muted">
              {progreso.hechos}/{progreso.total}
            </span>
            <button type="button" className="rounded border border-tv-border px-2 py-1 hover:bg-tv-hover" onClick={detenerEscaner}>
              {tr("Detener")}
            </button>
          </div>
        ) : (
          <button
            type="button"
            disabled={condiciones.length === 0 || total === 0}
            className="rounded bg-tv-accent py-1.5 font-medium text-white disabled:opacity-40"
            onClick={() => void escanear()}
          >
            {tr("Escanear")}{" "} {total} {" "}{tr("símbolos")}
          </button>
        )}
      </div>

      {resultados.length > 0 ? (
        <div className="flex shrink-0 items-center gap-2 px-3 py-1.5 text-tv-muted">
          <span className="flex-1">
            <b className="text-tv-text">{cumplen}</b> de {resultados.length} cumplen
            {errores > 0 ? tr(" · {0} sin datos", errores) : ""}
            {terminado && !progreso ? ` · ${new Date(terminado).toLocaleTimeString(LOCALE, { timeStyle: "short" })}` : ""}
          </span>
          <label className="flex items-center gap-1">
            <input type="checkbox" className="accent-tv-accent" checked={verTodos} onChange={(e) => setVerTodos(e.target.checked)} />
            {tr("Ver todos")}
          </label>
        </div>
      ) : null}

      {ordenados.length > 0 ? (
        <div className="grid shrink-0 grid-cols-[1fr_76px_64px_40px_24px] gap-1 border-y border-tv-border px-3 py-1 text-[11px] text-tv-muted">
          <Cabecera etiqueta={tr("Símbolo")} por="ticker" orden={orden} onClick={cambiarOrden} />
          <Cabecera etiqueta={tr("Precio")} por="precio" orden={orden} onClick={cambiarOrden} derecha />
          <Cabecera etiqueta={tr("Var. %")} por="variacion" orden={orden} onClick={cambiarOrden} derecha />
          <Cabecera etiqueta="RSI" por="rsi" orden={orden} onClick={cambiarOrden} derecha />
          <span />
        </div>
      ) : null}
      <ul className="min-h-0 flex-1 overflow-y-auto">
        {resultados.length === 0 && !progreso ? (
          <li className="px-4 py-6 text-center leading-relaxed text-tv-muted">
            {tr("Elige una lista y unas condiciones y pulsa")}{" "} <b>{tr("Escanear")}</b>. Por ejemplo: acciones del IBEX en sobreventa (RSI &lt; 30)
            que siguen por encima de su media de 200 sesiones.
          </li>
        ) : null}
        {resultados.length > 0 && ordenados.length === 0 && !progreso ? (
          <li className="px-4 py-6 text-center text-tv-muted">{tr("Ningún símbolo cumple las condiciones ahora mismo.")}</li>
        ) : null}
        {ordenados.map((item) => (
          <li
            key={item.ticker}
            className={`grid cursor-pointer grid-cols-[1fr_76px_64px_40px_24px] items-center gap-1 px-3 py-1.5 hover:bg-tv-hover ${
              item.ticker === estado.ticker ? "bg-tv-hover" : ""
            } ${item.cumple ? "" : "opacity-55"}`}
            onClick={() => elegirSimbolo(item.ticker)}
            title={`${NOMBRES_LISTAS[item.ticker] ?? item.ticker} · ${item.error ?? (item.cumple ? tr("cumple las condiciones") : tr("no cumple"))}`}
          >
            <span className="flex min-w-0 items-center gap-1.5">
              <LogoSimbolo ticker={item.ticker} tam={16} />
              <span className="truncate font-medium">{item.ticker}</span>
            </span>
            {item.error ? (
              <span className="col-span-3 truncate text-right text-tv-muted">{tr("sin datos")}</span>
            ) : (
              <>
                <span className="text-right tabular-nums">{item.precio === undefined ? "—" : formatoPrecio.format(item.precio)}</span>
                <span className={`text-right tabular-nums ${(item.variacion ?? 0) >= 0 ? "text-tv-up" : "text-tv-down"}`}>
                  {item.variacion === undefined ? "—" : porcentaje.format(item.variacion)}
                </span>
                <span className="text-right tabular-nums">{item.rsi === undefined ? "—" : entero.format(item.rsi)}</span>
              </>
            )}
            {seguimiento.includes(item.ticker) ? (
              <span className="text-center text-[#f7a600]" title={tr("En tu lista de seguimiento")}>
                ★
              </span>
            ) : (
              <button
                type="button"
                className="text-center text-tv-muted hover:text-[#f7a600]"
                title={tr("Añadir a la lista de seguimiento")}
                onClick={(e) => {
                  e.stopPropagation();
                  anadirASeguimiento(item.ticker);
                }}
              >
                ☆
              </button>
            )}
          </li>
        ))}
      </ul>
      <p className="border-t border-tv-border px-3 py-2 text-[11px] text-tv-muted">
        {tr("Se evalúa la última vela (también si aún está abierta). La variación es respecto a la vela anterior.")}
      </p>
    </section>
  );
}

function Cabecera({
  etiqueta,
  por,
  orden,
  onClick,
  derecha,
}: {
  etiqueta: string;
  por: Orden;
  orden: { por: Orden; desc: boolean };
  onClick: (por: Orden) => void;
  derecha?: boolean;
}) {
  return (
    <button type="button" className={`hover:text-tv-text ${derecha ? "text-right" : "text-left"}`} onClick={() => onClick(por)}>
      {etiqueta}
      {orden.por === por ? (orden.desc ? " ↓" : " ↑") : ""}
    </button>
  );
}
