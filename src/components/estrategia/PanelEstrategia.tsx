import { IconoCerrar } from "@/components/icons/Icons";
import { ListaCondiciones } from "@/components/ui/ListaCondiciones";
import { formatoPrecio } from "@/lib/chart/format";
import { ESTRATEGIAS_EJEMPLO, type Limite, type MotivoSalida, type ResultadoBacktest, type TipoLimite } from "@/lib/backtest";
import { useChartSession } from "@/state/chartSession";
import {
  borrarEstrategia,
  borrarResultado,
  cambiarEstrategia,
  estrategiaVacia,
  guardarEstrategia,
  useEstrategiasGuardadas,
  enfocarTramo,
  mostrarEnGrafico,
  probarEstrategia,
  useEstrategia,
} from "@/state/estrategia";
import { alternarPanel, usePanelDerecho } from "@/state/seguimiento";
import { useState } from "react";

import { LOCALE, tr } from "@/i18n";

const campo = "h-8 w-full rounded border border-tv-border bg-tv-panel px-2 text-[12px] outline-none focus:border-tv-accent";
const pct = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 2, minimumFractionDigits: 2, signDisplay: "always" });
const num = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 2 });

const MOTIVOS: Record<MotivoSalida, string> = {
  stop: "stop",
  objetivo: "objetivo",
  condicion: tr("señal"),
  tiempo: "tiempo",
  abierta: "abierta",
};

/** Panel derecho «Probar estrategia»: backtesting sin código sobre el gráfico activo. */
export function PanelEstrategia() {
  const panel = usePanelDerecho();
  const { config, resultado, enGrafico, calculando, error } = useEstrategia();
  const { estado } = useChartSession();
  if (panel !== "estrategia") return null;
  const largo = config.direccion === "largo";
  const deEsteGrafico = Boolean(resultado && resultado.ticker === estado.ticker && resultado.temporalidad === estado.temporalidad);

  return (
    <section className="flex w-[380px] shrink-0 flex-col border-l border-tv-border bg-tv-bg text-[12px]" onKeyDown={(e) => e.stopPropagation()}>
      <header className="flex h-10 shrink-0 items-center gap-1 border-b border-tv-border pr-1 pl-3">
        <h2 className="flex-1 text-[14px] font-semibold">{tr("Probar estrategia")}</h2>
        <button
          type="button"
          aria-label={tr("Cerrar estrategia")}
          onClick={() => alternarPanel("estrategia")}
          className="flex h-7 w-7 items-center justify-center rounded text-tv-muted hover:bg-tv-hover hover:text-tv-text"
        >
          <IconoCerrar size={14} />
        </button>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto">
        <MisEstrategias />
        <div className="flex flex-col gap-2.5 border-b border-tv-border p-3">
          <div className="flex gap-2">
            <select
              className={campo}
              value=""
              onChange={(e) => {
                const ejemplo = ESTRATEGIAS_EJEMPLO.find((item) => item.id === e.target.value);
                if (ejemplo) cambiarEstrategia(ejemplo.config);
              }}
            >
              <option value="">{tr("Cargar un ejemplo…")}</option>
              {ESTRATEGIAS_EJEMPLO.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.nombre}
                </option>
              ))}
            </select>
            <button
              type="button"
              title={tr("Borra las condiciones para empezar una estrategia nueva")}
              onClick={estrategiaVacia}
              className="shrink-0 rounded border border-tv-border px-2 hover:bg-tv-hover"
            >
              {tr("Nueva")}
            </button>
          </div>

          <div className="flex rounded border border-tv-border p-0.5">
            {(["largo", "corto"] as const).map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => cambiarEstrategia({ direccion: id })}
                className={`flex-1 rounded py-1 ${config.direccion === id ? "bg-tv-hover font-medium text-tv-text" : "text-tv-muted hover:text-tv-text"}`}
              >
                {id === "largo" ? tr("Comprar (largo)") : tr("Vender (corto)")}
              </button>
            ))}
          </div>

          <p className="font-medium">{largo ? tr("Comprar cuando…") : tr("Vender en corto cuando…")}</p>
          <ListaCondiciones condiciones={config.entrada} onCambiar={(entrada) => cambiarEstrategia({ entrada })} />

          <p className="mt-1 font-medium">
            {tr("Cerrar cuando…")}{" "} <span className="font-normal text-tv-muted">(opcional)</span>
          </p>
          <ListaCondiciones condiciones={config.salida} onCambiar={(salida) => cambiarEstrategia({ salida })} />

          <div className="mt-1 grid grid-cols-2 gap-2">
            <EditorLimite etiqueta={tr("Stop de pérdidas")} limite={config.stop} onCambiar={(stop) => cambiarEstrategia({ stop })} />
            <EditorLimite etiqueta={tr("Objetivo")} limite={config.objetivo} onCambiar={(objetivo) => cambiarEstrategia({ objetivo })} />
            <label>
              {tr("Cerrar tras N velas")}{" "} <span className="text-tv-muted">(0 = no)</span>
              <NumeroCampo valor={config.maxVelas} entero onCambiar={(maxVelas) => cambiarEstrategia({ maxVelas })} />
            </label>
            <label>
              {tr("Comisión por orden (%)")}
              <NumeroCampo valor={config.comision} onCambiar={(comision) => cambiarEstrategia({ comision })} />
            </label>
          </div>

          <button
            type="button"
            disabled={calculando || config.entrada.length === 0}
            className="mt-1 rounded bg-tv-accent py-1.5 font-medium text-white disabled:opacity-40"
            onClick={() => void probarEstrategia(estado.ticker, estado.temporalidad)}
          >
            {calculando ? tr("Calculando…") : tr("Probar en {0} · {1}", estado.ticker, estado.temporalidad)}
          </button>
          {error ? <p className="text-tv-down">{error}</p> : null}
        </div>

        {resultado ? (
          <Resultados
            datos={resultado.datos}
            titulo={`${resultado.ticker} · ${resultado.temporalidad}`}
            enGrafico={enGrafico}
            deEsteGrafico={deEsteGrafico}
          />
        ) : (
          <p className="px-4 py-6 text-center leading-relaxed text-tv-muted">
            {tr("Define cuándo entrar y salir (o carga un ejemplo) y pulsa")}{" "} <b>{tr("Probar")}</b>{tr(". Se simula con todas las velas descargadas del gráfico activo: la señal se mira al cierre y la orden entra en la apertura siguiente.")}
          </p>
        )}
      </div>
      <p className="border-t border-tv-border px-3 py-2 text-[11px] text-tv-muted">
        {tr("Los resultados pasados no garantizan los futuros. Úsalo para descartar ideas, no para confirmarlas.")}
      </p>
    </section>
  );
}

function Resultados({
  datos,
  titulo,
  enGrafico,
  deEsteGrafico,
}: {
  datos: ResultadoBacktest;
  titulo: string;
  enGrafico: boolean;
  deEsteGrafico: boolean;
}) {
  const e = datos.estadisticas;
  const color = (valor: number) => (valor >= 0 ? "text-tv-up" : "text-tv-down");
  const filas: [string, string, string?][] = [
    ["Rentabilidad", `${pct.format(e.rentabilidad)} %`, color(e.rentabilidad)],
    [tr("Comprar y mantener"), `${pct.format(e.compraYMantener)} %`, color(e.compraYMantener)],
    ["Operaciones", `${e.operaciones}`],
    ["Acierto", `${num.format(e.acierto)} %`],
    [tr("Factor de beneficio"), e.factorBeneficio === null ? "∞" : num.format(e.factorBeneficio)],
    [tr("Caída máxima"), `${num.format(e.maxDrawdown)} %`, "text-tv-down"],
    [tr("Media ganadoras"), `${pct.format(e.mediaGanadora)} %`, "text-tv-up"],
    [tr("Media perdedoras"), `${pct.format(e.mediaPerdedora)} %`, "text-tv-down"],
    [tr("Mejor / peor"), `${pct.format(e.mejor)} / ${pct.format(e.peor)}`],
    [tr("Tiempo invertido"), `${num.format(e.exposicion)} %`],
  ];
  return (
    <div className="flex flex-col gap-2 p-3">
      <div className="flex items-center gap-2">
        <span className="flex-1 font-medium">{tr("Resultado ·")}{" "} {titulo}</span>
        <button
          type="button"
          title={tr("Quita el resultado y las flechas del gráfico")}
          className="flex items-center gap-1 rounded border border-tv-border px-2 py-0.5 text-tv-muted hover:text-tv-down"
          onClick={borrarResultado}
        >
          <IconoCerrar size={10} /> {" "}{tr("Quitar del gráfico")}
        </button>
      </div>
      <CurvaCapital datos={datos} />
      <div className="grid grid-cols-2 gap-x-3 gap-y-1">
        {filas.map(([etiqueta, valor, clase]) => (
          <div key={etiqueta} className="flex justify-between gap-2 border-b border-tv-border/50 py-0.5">
            <span className="text-tv-muted">{etiqueta}</span>
            <span className={`tabular-nums ${clase ?? ""}`}>{valor}</span>
          </div>
        ))}
      </div>
      <label className="flex items-center gap-2">
        <input type="checkbox" className="accent-tv-accent" checked={enGrafico} onChange={(e) => mostrarEnGrafico(e.target.checked)} />
        {tr("Ver entradas y salidas en el gráfico")}{deEsteGrafico ? "" : tr(" (abre ese símbolo y temporalidad)")}
      </label>
      {datos.operaciones.length > 0 ? (
        <>
          <p className="mt-1 font-medium">{tr("Operaciones (")}{datos.operaciones.length})</p>
          <ul className="flex flex-col">
            {[...datos.operaciones].reverse().map((op) => (
              <li key={op.entrada.indice}>
                <button
                  type="button"
                  disabled={!deEsteGrafico}
                  title={deEsteGrafico ? tr("Ver en el gráfico") : undefined}
                  onClick={() => enfocarTramo(op.entrada.time, op.salida.time)}
                  className="grid w-full grid-cols-[1fr_auto_64px] gap-2 rounded px-1 py-1 text-left enabled:hover:bg-tv-hover"
                >
                  <span className="truncate">
                    {fecha(op.entrada.time)} → {fecha(op.salida.time)}
                    <span className="block text-[11px] text-tv-muted">
                      {formatoPrecio.format(op.entrada.precio)} → {formatoPrecio.format(op.salida.precio)} · {tr("{0} velas", op.velas)}
                    </span>
                  </span>
                  <span className="self-center text-[11px] text-tv-muted">{MOTIVOS[op.motivo]}</span>
                  <span className={`self-center text-right tabular-nums ${op.resultado >= 0 ? "text-tv-up" : "text-tv-down"}`}>
                    {pct.format(op.resultado)} %
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="text-tv-muted">{tr("La estrategia no ha abierto ninguna operación con estas velas.")}</p>
      )}
    </div>
  );
}

function fecha(segundos: number): string {
  return new Date(segundos * 1000).toLocaleDateString(LOCALE, { day: "2-digit", month: "2-digit", year: "2-digit" });
}

/** Curva de capital (azul) frente a comprar y mantener (gris), en base 100. */
function CurvaCapital({ datos }: { datos: ResultadoBacktest }) {
  const ancho = 350;
  const alto = 110;
  const serie = datos.capital;
  if (serie.length < 2) return null;
  const valores = [...serie.map((p) => p.valor), ...datos.referencia.map((p) => p.valor)];
  const min = Math.min(...valores);
  const max = Math.max(...valores);
  const x = (i: number) => (i / (serie.length - 1)) * ancho;
  const y = (v: number) => alto - 4 - ((v - min) / (max - min || 1)) * (alto - 8);
  const camino = (lista: { valor: number }[]) => lista.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.valor).toFixed(1)}`).join("");
  return (
    <figure className="rounded border border-tv-border bg-tv-panel p-1">
      <svg viewBox={`0 0 ${ancho} ${alto}`} className="h-[110px] w-full" preserveAspectRatio="none" role="img" aria-label={tr("Curva de capital")}>
        <line x1="0" x2={ancho} y1={y(100)} y2={y(100)} stroke="#787b86" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
        <path d={camino(datos.referencia)} fill="none" stroke="#9598a1" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        <path d={camino(serie)} fill="none" stroke="#2962ff" strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
      </svg>
      <figcaption className="flex gap-3 px-1 text-[11px] text-tv-muted">
        <span>
          <span className="text-[#2962ff]">━</span> {" "}{tr("Estrategia")}
        </span>
        <span>
          <span className="text-[#9598a1]">━</span> {" "}{tr("Comprar y mantener")}
        </span>
      </figcaption>
    </figure>
  );
}

function EditorLimite({ etiqueta, limite, onCambiar }: { etiqueta: string; limite: Limite; onCambiar: (l: Limite) => void }) {
  return (
    <label>
      {etiqueta}
      <span className="flex gap-1">
        <select
          className={`${campo} ${limite.tipo === "ninguno" ? "" : "w-[84px] shrink-0"}`}
          value={limite.tipo}
          onChange={(e) => {
            const tipo = e.target.value as TipoLimite;
            onCambiar({ tipo, valor: limite.valor > 0 ? limite.valor : tipo === "atr" ? 2 : 5 });
          }}
        >
          <option value="ninguno">{tr("Ninguno")}</option>
          <option value="porcentaje">%</option>
          <option value="atr">{tr("× ATR(14)")}</option>
        </select>
        {limite.tipo !== "ninguno" ? <NumeroCampo valor={limite.valor} onCambiar={(valor) => onCambiar({ ...limite, valor })} /> : null}
      </span>
    </label>
  );
}

function NumeroCampo({ valor, onCambiar, entero }: { valor: number; onCambiar: (n: number) => void; entero?: boolean }) {
  return (
    <input
      type="number"
      min={0}
      step={entero ? 1 : 0.1}
      className={campo}
      value={valor}
      onChange={(e) => {
        const numero = Number(e.target.value);
        if (Number.isFinite(numero) && numero >= 0) onCambiar(entero ? Math.round(numero) : numero);
      }}
    />
  );
}

/** Estrategias que el usuario ha guardado con nombre: cargar, sustituir o borrar. */
function MisEstrategias() {
  const guardadas = useEstrategiasGuardadas();
  const [nombre, setNombre] = useState("");
  return (
    <div className="flex flex-col gap-1.5 border-b border-tv-border p-3">
      <p className="font-medium">{tr("Mis estrategias")}</p>
      {guardadas.length === 0 ? (
        <p className="text-tv-muted">{tr("Aún no has guardado ninguna. Prepárala abajo y ponle un nombre.")}</p>
      ) : (
        <ul className="flex flex-col">
          {guardadas.map((item) => (
            <li key={item.id} className="group flex items-center gap-1 rounded hover:bg-tv-hover">
              <button
                type="button"
                className="min-w-0 flex-1 truncate px-2 py-1 text-left"
                title={tr("Cargar esta estrategia")}
                onClick={() => {
                  cambiarEstrategia(item.config);
                  setNombre(item.nombre);
                }}
              >
                {item.nombre}
              </button>
              <button
                type="button"
                aria-label={tr("Borrar {0}", item.nombre)}
                title={tr("Borrar esta estrategia")}
                onClick={() => {
                  if (window.confirm(tr("¿Borrar la estrategia «{0}»?", item.nombre))) borrarEstrategia(item.id);
                }}
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded text-tv-muted hover:text-tv-down"
              >
                <IconoCerrar size={12} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          guardarEstrategia(nombre);
        }}
      >
        <input
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          placeholder={tr("Nombre, p. ej. «RSI + SMA 200»")}
          className={campo}
        />
        <button type="submit" disabled={!nombre.trim()} className="shrink-0 rounded bg-tv-accent px-3 font-medium text-white disabled:opacity-40">
          {tr("Guardar")}
        </button>
      </form>
    </div>
  );
}
