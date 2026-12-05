import { useEffect, useState, useSyncExternalStore } from "react";
import { IconoCerrar } from "@/components/icons/Icons";
import {
  fijarClave,
  fijarPrincipal,
  PROVEEDORES,
  probarClave,
  useProveedores,
  type InfoProveedor,
} from "@/lib/market/proveedores";

import { tr } from "@/i18n";

async function abrirEnlace(url: string) {
  try {
    const { openUrl } = await import("@tauri-apps/plugin-opener");
    await openUrl(url);
  } catch {
    window.open(url, "_blank", "noopener");
  }
}

let abierta = false;
const oyentes = new Set<() => void>();
function fijarAbierta(valor: boolean) {
  abierta = valor;
  for (const aviso of oyentes) aviso();
}

/** Abre la ventana «Fuentes de datos» (desde la barra superior o la inferior). */
export function abrirFuentesDatos() {
  fijarAbierta(true);
}

/** Se monta una vez en la app: muestra la ventana cuando alguien la abre. */
export function VentanaFuentesDatos() {
  const visible = useSyncExternalStore(
    (aviso) => {
      oyentes.add(aviso);
      return () => oyentes.delete(aviso);
    },
    () => abierta,
    () => abierta,
  );
  return visible ? <FuentesDatos onCerrar={() => fijarAbierta(false)} /> : null;
}

/** Ventana «Fuentes de datos»: claves gratuitas de proveedores de reserva por si Yahoo falla. */
function FuentesDatos({ onCerrar }: { onCerrar: () => void }) {
  const { principal } = useProveedores();

  useEffect(() => {
    const alTecla = (evento: KeyboardEvent) => {
      if (evento.key !== "Escape") return;
      evento.stopPropagation();
      onCerrar();
    };
    document.addEventListener("keydown", alTecla, true);
    return () => document.removeEventListener("keydown", alTecla, true);
  }, [onCerrar]);

  return (
    <div data-popup className="fixed inset-0 z-50 flex items-start justify-center bg-black/55 pt-[6vh]" onMouseDown={onCerrar}>
      <div
        role="dialog"
        aria-label={tr("Fuentes de datos")}
        onMouseDown={(evento) => evento.stopPropagation()}
        onKeyDown={(evento) => evento.stopPropagation()}
        className="flex max-h-[88vh] w-[min(640px,calc(100%-32px))] flex-col overflow-hidden rounded-lg border border-tv-border bg-tv-panel text-[13px] shadow-2xl shadow-black/60"
      >
        <header className="flex h-11 shrink-0 items-center justify-between border-b border-tv-border px-4">
          <span className="text-[15px] font-semibold">{tr("Fuentes de datos")}</span>
          <button
            type="button"
            aria-label={tr("Cerrar")}
            onClick={onCerrar}
            className="flex h-7 w-7 items-center justify-center rounded text-tv-muted hover:bg-tv-hover hover:text-tv-text"
          >
            <IconoCerrar />
          </button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          <p className="mb-3 leading-relaxed text-tv-muted">
            {tr("Los precios salen de")}{" "} <b className="text-tv-text">{tr("Yahoo Finance")}</b> {" "}{tr("(sin clave). Si falla, se prueba su segundo servidor,")}
            <b className="text-tv-text"> {" "}{tr("Binance")}</b> {" "}{tr("para criptomonedas y, después, estos proveedores, en este orden. Regístrate gratis, copia tu clave y pégala aquí. Las claves se guardan solo en tu equipo y solo se envían a su proveedor.")}
          </p>
          <div className="flex flex-col gap-3">
            {PROVEEDORES.map((info) => (
              <TarjetaProveedor key={info.id} info={info} principal={principal === info.id} />
            ))}
          </div>
        </div>
        <footer className="shrink-0 border-t border-tv-border px-4 py-2 text-[12px] text-tv-muted">
          {tr("La barra inferior indica de dónde salen los datos del gráfico que estás viendo.")}
        </footer>
      </div>
    </div>
  );
}

function TarjetaProveedor({ info, principal }: { info: InfoProveedor; principal: boolean }) {
  const { claves } = useProveedores();
  const guardada = claves[info.id] ?? "";
  const [texto, setTexto] = useState(guardada);
  const [prueba, setPrueba] = useState<{ ok: boolean; texto: string } | "probando" | null>(null);
  const cambiada = texto.trim() !== guardada;

  return (
    <section className="rounded-md border border-tv-border p-3">
      <div className="flex items-center gap-2">
        <h3 className="flex-1 text-[14px] font-semibold">
          {info.nombre}
          {guardada ? <span className="ml-2 rounded bg-tv-up/15 px-1.5 text-[11px] font-normal text-tv-up">{tr("con clave")}</span> : null}
        </h3>
        <button type="button" className="text-[12px] text-tv-accent hover:underline" onClick={() => void abrirEnlace(info.registro)}>
          {tr("Conseguir clave gratis ↗")}
        </button>
      </div>
      <p className="mt-1 text-[12px] text-tv-muted">
        {info.cubre} {info.limite}
      </p>
      <div className="mt-2 flex gap-2">
        <input
          value={texto}
          onChange={(evento) => {
            setTexto(evento.target.value);
            setPrueba(null);
          }}
          placeholder={tr("Pega aquí tu clave (API key)")}
          spellCheck={false}
          autoComplete="off"
          className="h-8 min-w-0 flex-1 rounded border border-tv-border bg-tv-bg px-2 font-mono text-[12px] outline-none focus:border-tv-accent"
        />
        <button
          type="button"
          disabled={!texto.trim() || prueba === "probando"}
          onClick={async () => {
            setPrueba("probando");
            const resultado = await probarClave(info.id, texto);
            setPrueba(resultado);
            if (resultado.ok) fijarClave(info.id, texto);
          }}
          className="shrink-0 rounded border border-tv-border px-3 hover:bg-tv-hover disabled:opacity-40"
          title={tr("Prueba la clave pidiendo las velas diarias de AAPL y, si funciona, la guarda")}
        >
          {prueba === "probando" ? tr("Probando…") : tr("Probar y guardar")}
        </button>
        {cambiada && texto.trim() ? (
          <button
            type="button"
            onClick={() => fijarClave(info.id, texto)}
            className="shrink-0 rounded bg-tv-accent px-3 font-medium text-white"
          >
            {tr("Guardar")}
          </button>
        ) : null}
        {guardada ? (
          <button
            type="button"
            onClick={() => {
              fijarClave(info.id, "");
              setTexto("");
              setPrueba(null);
            }}
            className="shrink-0 rounded border border-tv-border px-2 text-tv-muted hover:text-tv-down"
            title={tr("Borrar la clave")}
          >
            {tr("Quitar")}
          </button>
        ) : null}
      </div>
      {prueba && prueba !== "probando" ? (
        <p className={`mt-1.5 text-[12px] ${prueba.ok ? "text-tv-up" : "text-tv-down"}`}>
          {prueba.ok ? "✓ " : "✗ "}
          {prueba.texto}
        </p>
      ) : null}
      {guardada ? (
        <label className="mt-2 flex cursor-pointer items-center gap-2 text-[12px]">
          <input
            type="checkbox"
            checked={principal}
            onChange={(evento) => fijarPrincipal(evento.target.checked ? info.id : null)}
            className="accent-tv-accent"
          />
          {tr("Usarlo primero, antes que Yahoo (si no tiene el símbolo, se sigue usando Yahoo)")}
        </label>
      ) : null}
    </section>
  );
}
