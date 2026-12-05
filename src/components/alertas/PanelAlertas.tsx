import { useState } from "react";
import { IconoCerrar } from "@/components/icons/Icons";
import { LogoSimbolo } from "@/components/symbol/LogoSimbolo";
import { condicionInicial, EditorCondicion } from "@/components/ui/EditorCondicion";
import { formatoPrecio } from "@/lib/chart/format";
import type { Condicion } from "@/lib/condiciones";
import {
  actualizarAlerta,
  borrarAlerta,
  CONDICIONES,
  crearAlerta,
  textoAlerta,
  useAlertas,
  type CondicionAlerta,
} from "@/state/alertas";
import { TEMPORALIDADES, type TemporalidadId } from "@/types/chart";
import { useChartSession } from "@/state/chartSession";
import { useLectura } from "@/state/lectura";
import { alternarPanel, usePanelDerecho } from "@/state/seguimiento";

import { LOCALE, tr } from "@/i18n";

/** Panel derecho de alertas: crear, activar/desactivar y borrar. */
export function PanelAlertas() {
  const panel = usePanelDerecho();
  const alertas = useAlertas();
  const { estado, elegirSimbolo } = useChartSession();
  const lectura = useLectura();
  const [formulario, setFormulario] = useState(false);
  if (panel !== "alertas") return null;

  return (
    <section className="flex w-[320px] shrink-0 flex-col border-l border-tv-border bg-tv-bg">
      <header className="flex h-10 shrink-0 items-center gap-1 border-b border-tv-border pr-1 pl-3">
        <h2 className="flex-1 text-[14px] font-semibold">{tr("Alertas")}</h2>
        <button
          type="button"
          onClick={() => setFormulario((a) => !a)}
          className={`rounded px-2 py-1 text-[12px] ${formulario ? "bg-tv-hover text-tv-text" : "text-tv-accent hover:bg-tv-hover"}`}
        >
          {tr("+ Crear alerta")}
        </button>
        <button
          type="button"
          aria-label={tr("Cerrar alertas")}
          onClick={() => alternarPanel("alertas")}
          className="flex h-7 w-7 items-center justify-center rounded text-tv-muted hover:bg-tv-hover hover:text-tv-text"
        >
          <IconoCerrar size={14} />
        </button>
      </header>
      {formulario ? (
        <NuevaAlerta
          ticker={estado.ticker}
          temporalidad={estado.temporalidad}
          precioInicial={lectura.close}
          onCerrar={() => setFormulario(false)}
        />
      ) : null}
      <ul className="min-h-0 flex-1 overflow-y-auto py-1">
        {alertas.length === 0 ? (
          <li className="px-4 py-6 text-center text-[12px] leading-relaxed text-tv-muted">
            {tr("No tienes alertas. Créalas aquí (de precio o de indicadores: RSI, cruces de medias, patrones…), con")}{" "}
            <b>{tr("clic derecho")}</b> {" "}{tr("sobre el gráfico («Añadir alerta en…») o desde una línea horizontal o de tendencia.")}
          </li>
        ) : null}
        {alertas.map((alerta) => (
          <li key={alerta.id} className={`group flex items-center gap-2 px-3 py-2 text-[13px] hover:bg-tv-hover ${alerta.activa ? "" : "opacity-55"}`}>
            <button type="button" className="flex min-w-0 flex-1 items-center gap-2 text-left" onClick={() => elegirSimbolo(alerta.ticker)}>
              <LogoSimbolo ticker={alerta.ticker} tam={18} />
              <span className="min-w-0">
                <span className="block truncate">
                  <b>{alerta.ticker}</b> {textoAlerta(alerta, (n) => formatoPrecio.format(n))}
                </span>
                <span className="block truncate text-[11px] text-tv-muted">
                  {alerta.activa ? (alerta.unaVez ? tr("Activa · avisa una vez") : tr("Activa · cada vez")) : alerta.disparada ? tr("Saltó el {0}", new Date(alerta.disparada).toLocaleString(LOCALE, { dateStyle: "short", timeStyle: "short" })) : tr("Pausada")}
                  {alerta.mensaje ? ` · ${alerta.mensaje}` : ""}
                </span>
              </span>
            </button>
            <label className="flex items-center" title={alerta.activa ? tr("Pausar") : tr("Activar")}>
              <input
                type="checkbox"
                className="accent-tv-accent"
                checked={alerta.activa}
                onChange={(e) => actualizarAlerta(alerta.id, { activa: e.target.checked, ...(e.target.checked ? { disparada: undefined } : {}) })}
              />
            </label>
            <button type="button" aria-label={tr("Borrar alerta")} className="text-tv-muted hover:text-tv-down" onClick={() => borrarAlerta(alerta.id)}>
              <IconoCerrar size={13} />
            </button>
          </li>
        ))}
      </ul>
      <p className="border-t border-tv-border px-3 py-2 text-[11px] text-tv-muted">
        {tr("Se comprueban cada 30 s. Con alertas activas, al cerrar la ventana VistaLocal sigue vigilando desde la bandeja del sistema (junto al reloj).")}
      </p>
    </section>
  );
}

function NuevaAlerta({
  ticker,
  temporalidad: temporalidadInicial,
  precioInicial,
  onCerrar,
}: {
  ticker: string;
  temporalidad: TemporalidadId;
  precioInicial: number;
  onCerrar: () => void;
}) {
  const [modo, setModo] = useState<"precio" | "indicador">("precio");
  const [temporalidad, setTemporalidad] = useState<TemporalidadId>(temporalidadInicial);
  const [condiciones, setCondiciones] = useState<Condicion[]>([condicionInicial()]);
  const [simbolo, setSimbolo] = useState(ticker);
  const [condicion, setCondicion] = useState<CondicionAlerta>("cruza");
  const [precio, setPrecio] = useState(precioInicial ? String(Number(precioInicial.toFixed(2))) : "");
  const [mensaje, setMensaje] = useState("");
  const [unaVez, setUnaVez] = useState(true);
  const numero = Number(precio.replace(",", "."));
  const valido = simbolo.trim() && (modo === "indicador" ? condiciones.length > 0 : Number.isFinite(numero) && numero > 0);
  const campo = "h-8 w-full rounded border border-tv-border bg-tv-panel px-2 text-[13px] outline-none focus:border-tv-accent";
  return (
    <form
      className="flex flex-col gap-2 border-b border-tv-border p-3 text-[12px]"
      onSubmit={(e) => {
        e.preventDefault();
        if (!valido) return;
        const comunes = { ticker: simbolo.trim().toUpperCase(), mensaje: mensaje.trim() || undefined, unaVez };
        if (modo === "indicador") crearAlerta({ ...comunes, condicion: "cruza", precio: 0, avanzada: { temporalidad, condiciones } });
        else crearAlerta({ ...comunes, condicion, precio: numero });
        onCerrar();
      }}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <div className="flex rounded border border-tv-border p-0.5">
        {(["precio", "indicador"] as const).map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => setModo(id)}
            className={`flex-1 rounded py-1 ${modo === id ? "bg-tv-hover font-medium text-tv-text" : "text-tv-muted hover:text-tv-text"}`}
          >
            {id === "precio" ? tr("Precio") : tr("Indicador / patrón")}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <label>
          {tr("Símbolo")}
          <input value={simbolo} onChange={(e) => setSimbolo(e.target.value)} className={campo} />
        </label>
        {modo === "indicador" ? (
          <label>
            {tr("Temporalidad")}
            <select value={temporalidad} onChange={(e) => setTemporalidad(e.target.value as TemporalidadId)} className={campo}>
              {TEMPORALIDADES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.etiqueta}
                </option>
              ))}
            </select>
          </label>
        ) : (
        <label>
          {tr("Condición")}
          <select value={condicion} onChange={(e) => setCondicion(e.target.value as CondicionAlerta)} className={campo}>
            {CONDICIONES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.etiqueta}
              </option>
            ))}
          </select>
        </label>
        )}
      </div>
      {modo === "precio" ? (
        <label>
          {tr("Precio")}
          <input autoFocus inputMode="decimal" value={precio} onChange={(e) => setPrecio(e.target.value)} className={campo} />
        </label>
      ) : (
        <div className="flex flex-col gap-2">
          {condiciones.map((item, indice) => (
            <div key={indice} className="rounded border border-tv-border p-2">
              <div className="mb-1 flex items-center text-[11px] text-tv-muted">
                <span className="flex-1">{indice === 0 ? tr("Condición") : tr("Y además")}</span>
                {condiciones.length > 1 ? (
                  <button
                    type="button"
                    aria-label={tr("Quitar condición")}
                    className="hover:text-tv-down"
                    onClick={() => setCondiciones(condiciones.filter((_, i) => i !== indice))}
                  >
                    <IconoCerrar size={12} />
                  </button>
                ) : null}
              </div>
              <EditorCondicion
                condicion={item}
                onCambiar={(nueva) => setCondiciones(condiciones.map((c, i) => (i === indice ? nueva : c)))}
              />
            </div>
          ))}
          {condiciones.length < 4 ? (
            <button
              type="button"
              className="self-start text-tv-accent hover:underline"
              onClick={() => setCondiciones([...condiciones, condicionInicial()])}
            >
              {tr("+ Añadir otra condición")}
            </button>
          ) : null}
        </div>
      )}
      <label>
        {tr("Mensaje (opcional)")}
        <input value={mensaje} onChange={(e) => setMensaje(e.target.value)} placeholder={tr("p. ej. rotura de resistencia")} className={campo} />
      </label>
      <label className="flex items-center gap-2">
        <input type="checkbox" className="accent-tv-accent" checked={!unaVez} onChange={(e) => setUnaVez(!e.target.checked)} />
        {tr("Repetir cada vez que se cumpla")}
      </label>
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onCerrar} className="rounded border border-tv-border px-3 py-1 hover:bg-tv-hover">
          {tr("Cancelar")}
        </button>
        <button type="submit" disabled={!valido} className="rounded bg-tv-accent px-3 py-1 font-medium text-white disabled:opacity-40">
          {tr("Crear")}
        </button>
      </div>
    </form>
  );
}
