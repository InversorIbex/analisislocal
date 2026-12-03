import { useState } from "react";
import { IconoCerrar } from "@/components/icons/Icons";
import { LogoSimbolo } from "@/components/symbol/LogoSimbolo";
import { formatoPrecio } from "@/lib/chart/format";
import {
  actualizarAlerta,
  borrarAlerta,
  CONDICIONES,
  crearAlerta,
  textoCondicion,
  useAlertas,
  type CondicionAlerta,
} from "@/state/alertas";
import { useChartSession } from "@/state/chartSession";
import { useLectura } from "@/state/lectura";
import { alternarPanel, usePanelDerecho } from "@/state/seguimiento";

/** Panel derecho de alertas: crear, activar/desactivar y borrar. */
export function PanelAlertas() {
  const panel = usePanelDerecho();
  const alertas = useAlertas();
  const { estado, elegirSimbolo } = useChartSession();
  const lectura = useLectura();
  const [formulario, setFormulario] = useState(false);
  if (panel !== "alertas") return null;

  return (
    <section className="flex w-[300px] shrink-0 flex-col border-l border-tv-border bg-tv-bg">
      <header className="flex h-10 shrink-0 items-center gap-1 border-b border-tv-border pr-1 pl-3">
        <h2 className="flex-1 text-[14px] font-semibold">Alertas</h2>
        <button
          type="button"
          onClick={() => setFormulario((a) => !a)}
          className={`rounded px-2 py-1 text-[12px] ${formulario ? "bg-tv-hover text-tv-text" : "text-tv-accent hover:bg-tv-hover"}`}
        >
          + Crear alerta
        </button>
        <button
          type="button"
          aria-label="Cerrar alertas"
          onClick={() => alternarPanel("alertas")}
          className="flex h-7 w-7 items-center justify-center rounded text-tv-muted hover:bg-tv-hover hover:text-tv-text"
        >
          <IconoCerrar size={14} />
        </button>
      </header>
      {formulario ? (
        <NuevaAlerta ticker={estado.ticker} precioInicial={lectura.close} onCerrar={() => setFormulario(false)} />
      ) : null}
      <ul className="min-h-0 flex-1 overflow-y-auto py-1">
        {alertas.length === 0 ? (
          <li className="px-4 py-6 text-center text-[12px] leading-relaxed text-tv-muted">
            No tienes alertas. Créalas aquí, con <b>clic derecho</b> sobre el gráfico («Añadir alerta en…») o desde una
            línea horizontal. Avisan mientras la app está abierta.
          </li>
        ) : null}
        {alertas.map((alerta) => (
          <li key={alerta.id} className={`group flex items-center gap-2 px-3 py-2 text-[13px] hover:bg-tv-hover ${alerta.activa ? "" : "opacity-55"}`}>
            <button type="button" className="flex min-w-0 flex-1 items-center gap-2 text-left" onClick={() => elegirSimbolo(alerta.ticker)}>
              <LogoSimbolo ticker={alerta.ticker} tam={18} />
              <span className="min-w-0">
                <span className="block truncate">
                  <b>{alerta.ticker}</b> {textoCondicion(alerta).toLowerCase()} {formatoPrecio.format(alerta.precio)}
                </span>
                <span className="block truncate text-[11px] text-tv-muted">
                  {alerta.activa ? (alerta.unaVez ? "Activa · avisa una vez" : "Activa · cada vez") : alerta.disparada ? `Saltó el ${new Date(alerta.disparada).toLocaleString("es-ES", { dateStyle: "short", timeStyle: "short" })}` : "Pausada"}
                  {alerta.mensaje ? ` · ${alerta.mensaje}` : ""}
                </span>
              </span>
            </button>
            <label className="flex items-center" title={alerta.activa ? "Pausar" : "Activar"}>
              <input
                type="checkbox"
                className="accent-tv-accent"
                checked={alerta.activa}
                onChange={(e) => actualizarAlerta(alerta.id, { activa: e.target.checked, ...(e.target.checked ? { disparada: undefined } : {}) })}
              />
            </label>
            <button type="button" aria-label="Borrar alerta" className="text-tv-muted hover:text-tv-down" onClick={() => borrarAlerta(alerta.id)}>
              <IconoCerrar size={13} />
            </button>
          </li>
        ))}
      </ul>
      <p className="border-t border-tv-border px-3 py-2 text-[11px] text-tv-muted">
        Se comprueban cada 30 s mientras VistaLocal está abierta. Avisan con una notificación de Windows y un sonido.
      </p>
    </section>
  );
}

function NuevaAlerta({ ticker, precioInicial, onCerrar }: { ticker: string; precioInicial: number; onCerrar: () => void }) {
  const [simbolo, setSimbolo] = useState(ticker);
  const [condicion, setCondicion] = useState<CondicionAlerta>("cruza");
  const [precio, setPrecio] = useState(precioInicial ? String(Number(precioInicial.toFixed(2))) : "");
  const [mensaje, setMensaje] = useState("");
  const [unaVez, setUnaVez] = useState(true);
  const numero = Number(precio.replace(",", "."));
  const valido = simbolo.trim() && Number.isFinite(numero) && numero > 0;
  const campo = "h-8 w-full rounded border border-tv-border bg-tv-panel px-2 text-[13px] outline-none focus:border-tv-accent";
  return (
    <form
      className="flex flex-col gap-2 border-b border-tv-border p-3 text-[12px]"
      onSubmit={(e) => {
        e.preventDefault();
        if (!valido) return;
        crearAlerta({ ticker: simbolo.trim().toUpperCase(), condicion, precio: numero, mensaje: mensaje.trim() || undefined, unaVez });
        onCerrar();
      }}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <div className="grid grid-cols-2 gap-2">
        <label>
          Símbolo
          <input value={simbolo} onChange={(e) => setSimbolo(e.target.value)} className={campo} />
        </label>
        <label>
          Condición
          <select value={condicion} onChange={(e) => setCondicion(e.target.value as CondicionAlerta)} className={campo}>
            {CONDICIONES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.etiqueta}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label>
        Precio
        <input autoFocus inputMode="decimal" value={precio} onChange={(e) => setPrecio(e.target.value)} className={campo} />
      </label>
      <label>
        Mensaje (opcional)
        <input value={mensaje} onChange={(e) => setMensaje(e.target.value)} placeholder="p. ej. rotura de resistencia" className={campo} />
      </label>
      <label className="flex items-center gap-2">
        <input type="checkbox" className="accent-tv-accent" checked={!unaVez} onChange={(e) => setUnaVez(!e.target.checked)} />
        Repetir cada vez que se cumpla
      </label>
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onCerrar} className="rounded border border-tv-border px-3 py-1 hover:bg-tv-hover">
          Cancelar
        </button>
        <button type="submit" disabled={!valido} className="rounded bg-tv-accent px-3 py-1 font-medium text-white disabled:opacity-40">
          Crear
        </button>
      </div>
    </form>
  );
}
