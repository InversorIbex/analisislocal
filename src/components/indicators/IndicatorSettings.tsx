import { useEffect, useMemo, useState } from "react";
import { IconoCerrar } from "@/components/icons/Icons";
import { PaletaColores } from "@/components/ui/PaletaColores";
import {
  ADMITE_FUENTE,
  ADMITE_TEMPORALIDAD,
  USA_SIMBOLO,
  crearIndicador,
  estiloLinea,
  FUENTES,
  LINEAS,
  nombreIndicador,
  PARAMETROS,
  parametrosPorDefecto,
  TRAZOS_LINEA,
  type DefinicionLinea,
} from "@/data/indicators";
import { esOscilador } from "@/lib/chart/pintarIndicadores";
import { useChartSession } from "@/state/chartSession";
import { indiceDeReferencia } from "@/lib/chart/velasExternas";
import { TEMPORALIDADES, type EstiloLineaIndicador, type FuentePrecio, type IndicadorActivo, type TemporalidadId, type TrazoLinea } from "@/types/chart";

import { tr } from "@/i18n";

type Pestana = "parametros" | "estilo";

/**
 * Formulario de un indicador (como el de «Configuración» de TradingView).
 * Sirve tanto para uno nuevo —se añade al pulsar «Añadir»— como para editar
 * uno que ya está en el gráfico.
 */
export function IndicatorSettings() {
  const { estado, ajustes, cerrarAjustes, anadirIndicador, actualizarIndicador, quitarIndicador } = useChartSession();

  const original = useMemo<IndicadorActivo | null>(() => {
    if (!ajustes) return null;
    if (ajustes.modo === "nuevo") return ajustes.indicador;
    return estado.indicadores.find((item) => item.uid === ajustes.uid) ?? null;
  }, [ajustes, estado.indicadores]);

  if (!ajustes || !original) return null;
  return (
    <Formulario
      key={original.uid}
      original={original}
      nuevo={ajustes.modo === "nuevo"}
      onCerrar={cerrarAjustes}
      onGuardar={(indicador) => {
        if (ajustes.modo === "nuevo") anadirIndicador(indicador);
        else actualizarIndicador(indicador.uid, indicador);
        cerrarAjustes();
      }}
      onEliminar={() => {
        quitarIndicador(original.uid);
        cerrarAjustes();
      }}
    />
  );
}

function Formulario({
  original,
  nuevo,
  onCerrar,
  onGuardar,
  onEliminar,
}: {
  original: IndicadorActivo;
  nuevo: boolean;
  onCerrar: () => void;
  onGuardar: (indicador: IndicadorActivo) => void;
  onEliminar: () => void;
}) {
  const definiciones = PARAMETROS[original.tipo] ?? [];
  const lineas = LINEAS[original.tipo] ?? [];
  const [pestana, setPestana] = useState<Pestana>(definiciones.length > 0 ? "parametros" : "estilo");
  // Los valores se guardan como texto mientras se escriben para permitir campos vacíos o «2,5».
  const [textos, setTextos] = useState<Record<string, string>>(() =>
    Object.fromEntries(definiciones.map((def) => [def.id, String(original.params[def.id] ?? def.defecto)])),
  );
  const [fuente, setFuente] = useState<FuentePrecio | undefined>(original.fuente);
  const [temporalidad, setTemporalidad] = useState<TemporalidadId | undefined>(original.temporalidad);
  const [simbolo, setSimbolo] = useState(original.simbolo ?? "");
  const { estado } = useChartSession();
  const oscilador = esOscilador(original.tipo);
  const [ejeManual, setEjeManual] = useState(Boolean(original.eje));
  const [ejeTexto, setEjeTexto] = useState(() => ({
    min: original.eje ? String(original.eje.min) : (EJE_SUGERIDO[original.tipo]?.[0] ?? ""),
    max: original.eje ? String(original.eje.max) : (EJE_SUGERIDO[original.tipo]?.[1] ?? ""),
  }));
  const [estilos, setEstilos] = useState<Record<string, EstiloLineaIndicador>>(() =>
    Object.fromEntries(lineas.map((linea) => [linea.id, estiloLinea(original, linea.id)])),
  );
  const cambiarEstilo = (id: string, parcial: Partial<EstiloLineaIndicador>) =>
    setEstilos((actual) => {
      const previo = actual[id];
      return previo ? { ...actual, [id]: { ...previo, ...parcial } } : actual;
    });

  const errores = useMemo(() => {
    const salida: Record<string, string> = {};
    for (const def of definiciones) {
      const numero = Number((textos[def.id] ?? "").replace(",", "."));
      if (!Number.isFinite(numero) || (textos[def.id] ?? "").trim() === "") salida[def.id] = tr("Escribe un número");
      else if (numero < def.min || numero > def.max) salida[def.id] = tr("Entre {0} y {1}", def.min, def.max);
      else if (!def.paso && !Number.isInteger(numero)) salida[def.id] = tr("Debe ser un número entero");
    }
    if (oscilador && ejeManual) {
      const min = numeroDe(ejeTexto.min);
      const max = numeroDe(ejeTexto.max);
      if (min === null) salida.ejeMin = tr("Escribe un número");
      if (max === null) salida.ejeMax = tr("Escribe un número");
      if (min !== null && max !== null && max <= min) salida.ejeMax = tr("Debe ser mayor que el mínimo");
    }
    return salida;
  }, [definiciones, textos, oscilador, ejeManual, ejeTexto]);
  const valido = Object.keys(errores).length === 0;

  const guardar = () => {
    if (!valido) {
      setPestana("parametros");
      return;
    }
    const params = Object.fromEntries(
      definiciones.map((def) => [def.id, Number((textos[def.id] ?? "").replace(",", "."))]),
    );
    const min = numeroDe(ejeTexto.min);
    const max = numeroDe(ejeTexto.max);
    const { eje: _previo, temporalidad: _t, simbolo: _s, ...resto } = original;
    onGuardar({
      ...resto,
      params,
      fuente,
      estilos,
      ...(temporalidad && ADMITE_TEMPORALIDAD.has(original.tipo) ? { temporalidad } : {}),
      ...(simbolo.trim() && USA_SIMBOLO.has(original.tipo) ? { simbolo: simbolo.trim().toUpperCase() } : {}),
      ...(oscilador && ejeManual && min !== null && max !== null ? { eje: { min, max } } : {}),
    });
  };

  const restablecer = () => {
    const defecto = crearIndicador(original.tipo);
    const params = parametrosPorDefecto(original.tipo);
    setTextos(Object.fromEntries(Object.entries(params).map(([clave, valor]) => [clave, String(valor)])));
    setFuente(defecto.fuente);
    setTemporalidad(undefined);
    setSimbolo("");
    setEstilos(defecto.estilos);
    setEjeManual(false);
  };

  useEffect(() => {
    const alTecla = (evento: KeyboardEvent) => {
      if (evento.key === "Escape") {
        evento.stopPropagation();
        onCerrar();
      }
    };
    document.addEventListener("keydown", alTecla, true);
    return () => document.removeEventListener("keydown", alTecla, true);
  }, [onCerrar]);

  return (
    <div
      data-popup
      className="fixed inset-0 z-[60] flex items-start justify-center bg-black/55 pt-[10vh]"
      onMouseDown={onCerrar}
    >
      <form
        role="dialog"
        aria-label={tr("Configuración de {0}", nombreIndicador(original.tipo))}
        onMouseDown={(evento) => evento.stopPropagation()}
        onSubmit={(evento) => {
          evento.preventDefault();
          guardar();
        }}
        className="flex max-h-[80vh] w-[min(480px,calc(100%-32px))] flex-col overflow-hidden rounded-lg border border-tv-border bg-tv-panel shadow-2xl shadow-black/60"
      >
        <header className="flex h-12 shrink-0 items-center justify-between px-5">
          <span className="truncate text-[16px] font-semibold">{nombreIndicador(original.tipo)}</span>
          <button
            type="button"
            aria-label={tr("Cerrar")}
            onClick={onCerrar}
            className="flex h-7 w-7 items-center justify-center rounded text-tv-muted hover:bg-tv-hover hover:text-tv-text"
          >
            <IconoCerrar />
          </button>
        </header>

        <nav className="flex shrink-0 gap-5 border-b border-tv-border px-5 text-[13px]">
          {definiciones.length > 0 || ADMITE_FUENTE.has(original.tipo) || oscilador || ADMITE_TEMPORALIDAD.has(original.tipo) ? (
            <BotonPestana activa={pestana === "parametros"} onClick={() => setPestana("parametros")}>
              {tr("Parámetros")}
            </BotonPestana>
          ) : null}
          <BotonPestana activa={pestana === "estilo"} onClick={() => setPestana("estilo")}>
            {tr("Estilo")}
          </BotonPestana>
        </nav>

        <div className="min-h-[180px] flex-1 overflow-y-auto px-5 py-4">
          {pestana === "parametros" ? (
            <div className="flex flex-col gap-3">
              {definiciones.map((def, indice) =>
                def.min === 0 && def.max === 1 ? (
                  <label key={def.id} className="flex cursor-pointer items-center gap-2 text-[13px]">
                    <input
                      type="checkbox"
                      className="accent-tv-accent"
                      checked={(textos[def.id] ?? "0") === "1"}
                      onChange={(evento) => setTextos((actual) => ({ ...actual, [def.id]: evento.target.checked ? "1" : "0" }))}
                    />
                    {def.etiqueta.replace(/ \(1 = sí, 0 = no\)$/, "")}
                  </label>
                ) : (
                <label key={def.id} className="grid grid-cols-[1fr_120px] items-center gap-3 text-[13px]">
                  <span>{def.etiqueta}</span>
                  <span className="flex flex-col">
                    <input
                      autoFocus={indice === 0}
                      inputMode="decimal"
                      value={textos[def.id] ?? ""}
                      onChange={(evento) => setTextos((actual) => ({ ...actual, [def.id]: evento.target.value }))}
                      onFocus={(evento) => evento.target.select()}
                      onKeyDown={(evento) => {
                        if (evento.key !== "ArrowUp" && evento.key !== "ArrowDown") return;
                        evento.preventDefault();
                        const paso = def.paso ?? 1;
                        const actual = Number((textos[def.id] ?? "").replace(",", ".")) || def.defecto;
                        const siguiente = actual + (evento.key === "ArrowUp" ? paso : -paso);
                        const limitado = Math.min(def.max, Math.max(def.min, siguiente));
                        setTextos((previo) => ({ ...previo, [def.id]: String(Number(limitado.toFixed(4))) }));
                      }}
                      className={`h-8 w-full rounded border bg-tv-bg px-2 text-right tabular-nums outline-none focus:border-tv-accent ${
                        errores[def.id] ? "border-tv-down" : "border-tv-border"
                      }`}
                    />
                    {errores[def.id] ? <span className="mt-0.5 text-right text-[11px] text-tv-down">{errores[def.id]}</span> : null}
                  </span>
                </label>
                ),
              )}
              {USA_SIMBOLO.has(original.tipo) ? (
                <label className="grid grid-cols-[1fr_120px] items-center gap-3 text-[13px]">
                  <span>
                    {tr("Comparar con")}
                    <span className="block text-[11px] text-tv-muted">
                      {tr("Vacío = índice de su bolsa (")}{indiceDeReferencia(estado.ticker)})
                    </span>
                  </span>
                  <input
                    value={simbolo}
                    placeholder={indiceDeReferencia(estado.ticker)}
                    onChange={(evento) => setSimbolo(evento.target.value)}
                    className="h-8 w-full rounded border border-tv-border bg-tv-bg px-2 text-[13px] uppercase outline-none focus:border-tv-accent"
                  />
                </label>
              ) : null}
              {ADMITE_TEMPORALIDAD.has(original.tipo) ? (
                <label className="grid grid-cols-[1fr_120px] items-center gap-3 text-[13px]">
                  <span>
                    {tr("Temporalidad")}
                    <span className="block text-[11px] text-tv-muted">{tr("Una mayor que la del gráfico, p. ej. la SMA 200 diaria en 1H")}</span>
                  </span>
                  <select
                    value={temporalidad ?? ""}
                    onChange={(evento) => setTemporalidad((evento.target.value || undefined) as TemporalidadId | undefined)}
                    className="h-8 w-full rounded border border-tv-border bg-tv-bg px-1 text-[13px] outline-none focus:border-tv-accent"
                  >
                    <option value="">{tr("La del gráfico")}</option>
                    {TEMPORALIDADES.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.etiqueta}
                      </option>
                    ))}
                  </select>
                </label>
              ) : null}
              {ADMITE_FUENTE.has(original.tipo) ? (
                <label className="grid grid-cols-[1fr_120px] items-center gap-3 text-[13px]">
                  <span>{tr("Fuente")}</span>
                  <select
                    value={fuente ?? "close"}
                    onChange={(evento) => setFuente(evento.target.value as FuentePrecio)}
                    className="h-8 w-full rounded border border-tv-border bg-tv-bg px-1 text-[13px] outline-none focus:border-tv-accent"
                  >
                    {FUENTES.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.etiqueta}
                      </option>
                    ))}
                  </select>
                </label>
              ) : null}
              {oscilador ? (
                <fieldset className="mt-1 flex flex-col gap-2 border-t border-tv-border pt-3 text-[13px]">
                  <legend className="sr-only">{tr("Eje vertical")}</legend>
                  <label className="grid grid-cols-[1fr_120px] items-center gap-3">
                    <span>{tr("Eje vertical")}</span>
                    <select
                      value={ejeManual ? "manual" : "auto"}
                      onChange={(evento) => setEjeManual(evento.target.value === "manual")}
                      className="h-8 w-full rounded border border-tv-border bg-tv-bg px-1 text-[13px] outline-none focus:border-tv-accent"
                    >
                      <option value="auto">{tr("Automático")}</option>
                      <option value="manual">{tr("Manual")}</option>
                    </select>
                  </label>
                  {ejeManual ? (
                    (["max", "min"] as const).map((lado) => {
                      const error = errores[lado === "min" ? "ejeMin" : "ejeMax"];
                      return (
                        <label key={lado} className="grid grid-cols-[1fr_120px] items-center gap-3">
                          <span className="pl-3 text-tv-muted">{lado === "max" ? tr("Máximo") : tr("Mínimo")}</span>
                          <span className="flex flex-col">
                            <input
                              inputMode="decimal"
                              value={ejeTexto[lado]}
                              onChange={(evento) => setEjeTexto((actual) => ({ ...actual, [lado]: evento.target.value }))}
                              onFocus={(evento) => evento.target.select()}
                              className={`h-8 w-full rounded border bg-tv-bg px-2 text-right tabular-nums outline-none focus:border-tv-accent ${
                                error ? "border-tv-down" : "border-tv-border"
                              }`}
                            />
                            {error ? <span className="mt-0.5 text-right text-[11px] text-tv-down">{error}</span> : null}
                          </span>
                        </label>
                      );
                    })
                  ) : (
                    <p className="text-[12px] text-tv-muted">
                      {tr("Se ajusta solo a los valores visibles")}{LINEAS[original.tipo]?.some((linea) => linea.id === "niveles") ? tr(" y siempre muestra los niveles") : ""}.
                    </p>
                  )}
                </fieldset>
              ) : null}
              <p className="mt-1 text-[12px] text-tv-muted">
                {tr("Consejo: usa las flechas ↑ ↓ del teclado para subir o bajar el valor. Intro guarda.")}
              </p>
            </div>
          ) : (
            <div className="flex flex-col">
              <div className="grid grid-cols-[1fr_36px_64px_104px] items-center gap-2 pb-2 text-[11px] tracking-wide text-tv-muted uppercase">
                <span>{tr("Línea")}</span>
                <span>{tr("Color")}</span>
                <span>{tr("Grosor")}</span>
                <span>{tr("Trazo")}</span>
              </div>
              {lineas.map((linea) => {
                const estilo = estilos[linea.id];
                if (!estilo) return null;
                return (
                  <FilaEstilo
                    key={linea.id}
                    linea={linea}
                    estilo={estilo}
                    onCambiar={(parcial) => cambiarEstilo(linea.id, parcial)}
                  />
                );
              })}
            </div>
          )}
        </div>

        <footer className="flex shrink-0 items-center gap-2 border-t border-tv-border px-5 py-3">
          <button
            type="button"
            onClick={restablecer}
            className="rounded px-2 py-1.5 text-[13px] text-tv-muted hover:bg-tv-hover hover:text-tv-text"
          >
            {tr("Valores por defecto")}
          </button>
          {!nuevo ? (
            <button
              type="button"
              onClick={onEliminar}
              className="rounded px-2 py-1.5 text-[13px] text-tv-down hover:bg-tv-hover"
            >
              {tr("Eliminar")}
            </button>
          ) : null}
          <span className="flex-1" />
          <button
            type="button"
            onClick={onCerrar}
            className="rounded border border-tv-border px-3 py-1.5 text-[13px] hover:bg-tv-hover"
          >
            {tr("Cancelar")}
          </button>
          <button
            type="submit"
            disabled={!valido}
            className="rounded bg-tv-accent px-4 py-1.5 text-[13px] font-medium text-white hover:brightness-110 disabled:opacity-50"
          >
            {nuevo ? tr("Añadir") : tr("Aceptar")}
          </button>
        </footer>
      </form>
    </div>
  );
}

/** Valores con los que se rellena el eje manual la primera vez. */
const EJE_SUGERIDO: Record<string, [string, string]> = {
  rsi: ["0", "100"],
  stoch: ["0", "100"],
  cci: ["-250", "250"],
};

function numeroDe(texto: string): number | null {
  const limpio = texto.trim().replace(",", ".");
  if (!limpio) return null;
  const numero = Number(limpio);
  return Number.isFinite(numero) ? numero : null;
}

function BotonPestana({ activa, onClick, children }: { activa: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`-mb-px border-b-2 py-2 ${activa ? "border-tv-text text-tv-text" : "border-transparent text-tv-muted hover:text-tv-text"}`}
    >
      {children}
    </button>
  );
}

function FilaEstilo({
  linea,
  estilo,
  onCambiar,
}: {
  linea: DefinicionLinea;
  estilo: EstiloLineaIndicador;
  onCambiar: (parcial: Partial<EstiloLineaIndicador>) => void;
}) {
  const [paleta, setPaleta] = useState(false);
  const selector =
    "h-8 w-full rounded border border-tv-border bg-tv-bg px-1 text-[12px] outline-none focus:border-tv-accent disabled:opacity-40";
  return (
    <div className="border-t border-tv-border/60 py-2">
      <div className="grid grid-cols-[1fr_36px_64px_104px] items-center gap-2 text-[13px]">
        <label className="flex min-w-0 cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            checked={estilo.visible}
            onChange={(evento) => onCambiar({ visible: evento.target.checked })}
            className="accent-tv-accent"
          />
          <span className={`truncate ${estilo.visible ? "" : "text-tv-muted line-through"}`}>{linea.etiqueta}</span>
        </label>
        <button
          type="button"
          aria-label={tr("Color de {0}", linea.etiqueta)}
          onClick={() => setPaleta((actual) => !actual)}
          className={`flex h-8 w-9 items-center justify-center rounded border ${
            paleta ? "border-tv-accent" : "border-tv-border hover:border-tv-muted"
          }`}
        >
          <span className="h-4 w-5 rounded-sm border border-black/20" style={{ background: estilo.color }} />
        </button>
        {linea.soloColor ? (
          <span className="col-span-2 text-[11px] text-tv-muted">{tr("Solo color")}</span>
        ) : (
          <>
            <select
              aria-label={tr("Grosor de {0}", linea.etiqueta)}
              value={estilo.grosor}
              onChange={(evento) => onCambiar({ grosor: Number(evento.target.value) })}
              className={selector}
            >
              {[1, 2, 3, 4].map((valor) => (
                <option key={valor} value={valor}>
                  {valor} px
                </option>
              ))}
            </select>
            <select
              aria-label={tr("Trazo de {0}", linea.etiqueta)}
              value={estilo.trazo}
              onChange={(evento) => onCambiar({ trazo: evento.target.value as TrazoLinea })}
              className={selector}
            >
              {TRAZOS_LINEA.map((trazo) => (
                <option key={trazo.id} value={trazo.id}>
                  {trazo.etiqueta}
                </option>
              ))}
            </select>
          </>
        )}
      </div>
      {paleta ? (
        <div className="mt-2 rounded-md border border-tv-border bg-tv-bg p-3">
          <PaletaColores
            valor={estilo.color}
            onCambiar={(color) => {
              onCambiar({ color });
              setPaleta(false);
            }}
          />
        </div>
      ) : null}
      {!linea.soloColor && estilo.visible ? (
        <svg className="mt-1.5 block h-2 w-full" aria-hidden="true">
          <line
            x1="0"
            x2="100%"
            y1="4"
            y2="4"
            stroke={estilo.color}
            strokeWidth={estilo.grosor}
            strokeDasharray={estilo.trazo === "dashed" ? "8 5" : estilo.trazo === "dotted" ? "1.5 4" : undefined}
            strokeLinecap="round"
          />
        </svg>
      ) : null}
    </div>
  );
}
