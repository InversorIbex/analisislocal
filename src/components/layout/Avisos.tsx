import { invoke, isTauri } from "@tauri-apps/api/core";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { version as VERSION } from "../../../package.json";
import { IconoCerrar } from "@/components/icons/Icons";
import {
  abrirCarpeta,
  almacen,
  carpetaDatos,
  exportarCopia,
  guardaEnDisco,
  importarCopia,
  useEstadoGuardado,
} from "@/lib/almacen";

import { tr } from "@/i18n";

const URL_LANZAMIENTOS = "https://github.com/InversorIbex/analisislocal/releases/latest";
const CLAVE_AVISO = "vistalocal.aviso.aceptado";
const CLAVE_OMITIDA = "vistalocal.actualizacion.omitida";

// ── Qué ventana está abierta ─────────────────────────────────────────────

type Dialogo = "datos" | "aviso" | null;
let dialogo: Dialogo = almacen.getItem(CLAVE_AVISO) === "1" ? null : "aviso";
const oyentes = new Set<() => void>();

function fijarDialogo(siguiente: Dialogo) {
  dialogo = siguiente;
  for (const aviso of oyentes) aviso();
}

function useDialogo(): Dialogo {
  return useSyncExternalStore(
    (aviso) => {
      oyentes.add(aviso);
      return () => oyentes.delete(aviso);
    },
    () => dialogo,
    () => dialogo,
  );
}

export const abrirTusDatos = () => fijarDialogo("datos");
export const abrirAvisoLegal = () => fijarDialogo("aviso");

export async function abrirEnlace(url: string) {
  if (isTauri()) {
    const { openUrl } = await import("@tauri-apps/plugin-opener");
    await openUrl(url);
  } else {
    window.open(url, "_blank", "noopener");
  }
}

/** Todas las ventanas y avisos generales de la app. */
export function Avisos() {
  const abierto = useDialogo();
  return (
    <>
      {abierto === "aviso" ? <AvisoLegal /> : null}
      {abierto === "datos" ? <TusDatos /> : null}
      <AvisoGuardado />
      <AvisoActualizacion />
    </>
  );
}

function Ventana({
  titulo,
  children,
  onCerrar,
  ancho = 520,
}: {
  titulo: string;
  children: React.ReactNode;
  onCerrar?: () => void;
  ancho?: number;
}) {
  useEffect(() => {
    if (!onCerrar) return;
    const alTecla = (evento: KeyboardEvent) => {
      if (evento.key !== "Escape") return;
      evento.stopPropagation();
      onCerrar();
    };
    document.addEventListener("keydown", alTecla, true);
    return () => document.removeEventListener("keydown", alTecla, true);
  }, [onCerrar]);
  return (
    <div data-popup className="fixed inset-0 z-[70] flex items-start justify-center bg-black/55 pt-[10vh]" onMouseDown={onCerrar}>
      <section
        role="dialog"
        aria-label={titulo}
        onMouseDown={(evento) => evento.stopPropagation()}
        className="flex max-h-[80vh] flex-col overflow-hidden rounded-lg border border-tv-border bg-tv-panel shadow-2xl shadow-black/60"
        style={{ width: `min(${ancho}px, calc(100% - 32px))` }}
      >
        <header className="flex h-12 shrink-0 items-center justify-between px-5">
          <h2 className="text-[16px] font-semibold">{titulo}</h2>
          {onCerrar ? (
            <button
              type="button"
              aria-label={tr("Cerrar")}
              onClick={onCerrar}
              className="flex h-7 w-7 items-center justify-center rounded text-tv-muted hover:bg-tv-hover hover:text-tv-text"
            >
              <IconoCerrar />
            </button>
          ) : null}
        </header>
        {children}
      </section>
    </div>
  );
}

/** Enlace que se abre en el navegador del sistema (en la app de escritorio no hay pestañas). */
function EnlaceExterno({ url, children }: { url: string; children: React.ReactNode }) {
  return (
    <a
      href={url}
      className="text-tv-accent hover:underline"
      onClick={async (evento) => {
        evento.preventDefault();
        try {
          const { openUrl } = await import("@tauri-apps/plugin-opener");
          await openUrl(url);
        } catch {
          window.open(url, "_blank", "noopener");
        }
      }}
    >
      {children}
    </a>
  );
}

// ── Aviso legal (la primera vez y desde la barra inferior) ───────────────

function AvisoLegal() {
  const aceptado = almacen.getItem(CLAVE_AVISO) === "1";
  const aceptar = () => {
    almacen.setItem(CLAVE_AVISO, "1");
    fijarDialogo(null);
  };
  return (
    <Ventana titulo={tr("Antes de empezar")} onCerrar={aceptado ? () => fijarDialogo(null) : undefined}>
      <div className="flex flex-col gap-3 overflow-y-auto px-5 pb-2 text-[13px] leading-relaxed">
        <p>
          <b>{tr("VistaLocal")}</b> {" "}{tr("es una aplicación gratuita para hacer análisis técnico en tu ordenador.")}
        </p>
        <ul className="flex list-disc flex-col gap-1.5 pl-5 text-tv-text/90">
          <li>
            {tr("Los precios se obtienen de")}{" "} <b>{tr("Yahoo Finance")}</b>{tr(", un servicio gratuito ajeno a VistaLocal. Pueden llevar")}{" "}
            <b>{tr("unos 15 minutos de retraso")}</b>{tr(", tener errores o dejar de estar disponibles.")}
          </li>
          <li>
            {tr("Nada de lo que muestra la app es")}{" "} <b>{tr("asesoramiento financiero")}</b> {" "}{tr("ni una recomendación de compra o venta. Invertir conlleva riesgo de pérdida; las decisiones son tuyas.")}
          </li>
          <li>
            {tr("Tus gráficos, dibujos, indicadores y listas se guardan")}{" "} <b>{tr("solo en tu ordenador")}</b>
            {guardaEnDisco() && carpetaDatos() ? (
              <>
                {tr(", en")}{" "} <code className="rounded bg-tv-bg px-1">{carpetaDatos()}</code>
              </>
            ) : null}
            {tr(". No hay cuentas ni se envía nada a ningún servidor.")}
          </li>
          <li>{tr("Se ofrece tal cual, sin garantías. Haz copias de seguridad de vez en cuando (Configuración → Tus datos).")}</li>
          <li>
            {tr("Es")}{" "} <b>{tr("software libre")}</b> {" "}{tr("(licencia GNU GPL v3.0): puedes usarlo, modificarlo y compartirlo. Código en")}{" "}
            <EnlaceExterno url="https://github.com/InversorIbex/analisislocal">github.com/InversorIbex/analisislocal</EnlaceExterno>.
          </li>
          <li className="text-[12px] text-tv-muted">
            {tr("Componentes de terceros: motor de gráficos Lightweight Charts™ © TradingView, Inc. (Apache 2.0,")}{" "}
            <EnlaceExterno url="https://www.tradingview.com/">tradingview.com</EnlaceExterno>).
          </li>
        </ul>
      </div>
      <footer className="flex justify-end border-t border-tv-border px-5 py-3">
        <button
          type="button"
          autoFocus
          onClick={aceptar}
          className="rounded bg-tv-accent px-4 py-1.5 text-[13px] font-medium text-white hover:brightness-110"
        >
          {aceptado ? tr("Cerrar") : tr("Entendido")}
        </button>
      </footer>
    </Ventana>
  );
}

// ── Tus datos: carpeta, exportar e importar ───────────────────────────────

function TusDatos() {
  const [mensaje, setMensaje] = useState<{ texto: string; error?: boolean } | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const archivoRef = useRef<HTMLInputElement>(null);
  const enDisco = guardaEnDisco();

  const exportar = async () => {
    setOcupado(true);
    try {
      const ruta = await exportarCopia();
      setMensaje({ texto: tr("Copia guardada en {0}", ruta) });
    } catch (error) {
      setMensaje({ texto: tr("No se ha podido exportar: {0}", String(error)), error: true });
    } finally {
      setOcupado(false);
    }
  };

  const importar = async (archivo: File) => {
    if (
      !window.confirm(
        tr("Se sustituirán tus dibujos, indicadores y listas actuales por los de la copia.\n\nAntes se guarda automáticamente una copia de lo que tienes ahora. ¿Continuar?"),
      )
    ) {
      return;
    }
    setOcupado(true);
    try {
      const total = await importarCopia(await archivo.text());
      setMensaje({ texto: tr("Copia restaurada ({0} elementos). Recargando…", total) });
      window.setTimeout(() => window.location.reload(), 700);
    } catch (error) {
      setMensaje({ texto: error instanceof Error ? error.message : String(error), error: true });
      setOcupado(false);
    }
  };

  const boton =
    "rounded border border-tv-border px-3 py-1.5 text-[13px] hover:bg-tv-hover disabled:pointer-events-none disabled:opacity-50";

  return (
    <Ventana titulo={tr("Tus datos")} onCerrar={() => fijarDialogo(null)}>
      <div className="flex flex-col gap-4 overflow-y-auto px-5 pb-4 text-[13px]">
        <section>
          <h3 className="mb-1 font-medium">{tr("Dónde se guardan")}</h3>
          {enDisco ? (
            <>
              <p className="text-tv-muted">
                {tr("Todo se guarda automáticamente en tu ordenador, en archivos dentro de esta carpeta:")}
              </p>
              <p className="mt-1.5 rounded bg-tv-bg px-2 py-1.5 font-mono text-[12px] break-all">{carpetaDatos()}</p>
              <button type="button" className={`${boton} mt-2`} onClick={() => void abrirCarpeta(false)}>
                {tr("Abrir carpeta")}
              </button>
            </>
          ) : (
            <p className="text-tv-muted">
              {tr("En la versión de navegador los datos se guardan en el almacenamiento del navegador. En la app instalada se guardan en archivos en")}{" "} <i>{tr("Documentos\\VistaLocal")}</i>.
            </p>
          )}
        </section>
        <section>
          <h3 className="mb-1 font-medium">{tr("Copia de seguridad")}</h3>
          <p className="text-tv-muted">
            {tr("Un único archivo con todos tus dibujos, indicadores, listas y ajustes. Sirve para guardarlo aparte o para pasarlo a otro ordenador.")}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" className={boton} disabled={ocupado} onClick={() => void exportar()}>
              {tr("Exportar copia")}
            </button>
            <button type="button" className={boton} disabled={ocupado} onClick={() => archivoRef.current?.click()}>
              {tr("Importar copia…")}
            </button>
            {enDisco ? (
              <button type="button" className={boton} onClick={() => void abrirCarpeta(true)}>
                {tr("Ver copias guardadas")}
              </button>
            ) : null}
          </div>
          <input
            ref={archivoRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(evento) => {
              const archivo = evento.target.files?.[0];
              evento.target.value = "";
              if (archivo) void importar(archivo);
            }}
          />
        </section>
        {mensaje ? (
          <p className={`rounded px-2 py-1.5 text-[12px] break-all ${mensaje.error ? "bg-tv-down/15 text-tv-down" : "bg-tv-up/15 text-tv-up"}`}>
            {mensaje.texto}
          </p>
        ) : null}
      </div>
    </Ventana>
  );
}

// ── Aviso si no se puede guardar ─────────────────────────────────────────

function AvisoGuardado() {
  const { error } = useEstadoGuardado();
  const [oculto, setOculto] = useState<string | null>(null);
  if (!error || oculto === error) return null;
  return (
    <div className="fixed bottom-9 left-1/2 z-[80] flex max-w-[640px] -translate-x-1/2 items-start gap-3 rounded-md border border-tv-down/60 bg-tv-panel px-4 py-2.5 text-[13px] shadow-2xl shadow-black/50">
      <span className="text-tv-down">⚠</span>
      <span className="flex-1">{error}</span>
      <button type="button" className="text-tv-accent hover:underline" onClick={abrirTusDatos}>
        {tr("Copia de seguridad")}
      </button>
      <button type="button" aria-label={tr("Ocultar")} className="text-tv-muted hover:text-tv-text" onClick={() => setOculto(error)}>
        <IconoCerrar size={14} />
      </button>
    </div>
  );
}

// ── Aviso de versión nueva ───────────────────────────────────────────────

function esMasNueva(remota: string, local: string): boolean {
  const partes = (texto: string) => texto.replace(/^v/, "").split(".").map((n) => Number.parseInt(n, 10) || 0);
  const a = partes(remota);
  const b = partes(local);
  for (let i = 0; i < 3; i += 1) {
    if ((a[i] ?? 0) !== (b[i] ?? 0)) return (a[i] ?? 0) > (b[i] ?? 0);
  }
  return false;
}

async function consultarVersion(): Promise<string | null> {
  if (isTauri()) return invoke<string>("ultima_version");
  const respuesta = await fetch("https://api.github.com/repos/InversorIbex/analisislocal/releases/latest");
  if (!respuesta.ok) return null;
  return ((await respuesta.json()) as { tag_name?: string }).tag_name ?? null;
}

function AvisoActualizacion() {
  const [nueva, setNueva] = useState<string | null>(null);
  useEffect(() => {
    const espera = window.setTimeout(() => {
      void consultarVersion()
        .then((remota) => {
          if (remota && esMasNueva(remota, VERSION) && almacen.getItem(CLAVE_OMITIDA) !== remota) setNueva(remota);
        })
        .catch(() => undefined);
    }, 4000);
    return () => window.clearTimeout(espera);
  }, []);
  if (!nueva) return null;
  return (
    <div className="fixed right-3 bottom-9 z-[75] flex w-[320px] flex-col gap-2 rounded-md border border-tv-accent/60 bg-tv-panel px-4 py-3 text-[13px] shadow-2xl shadow-black/50">
      <p>
        <b>{tr("Hay una versión nueva:")}{" "} {nueva}</b>
        <br />
        <span className="text-tv-muted">{tr("Tienes la")}{" "} {VERSION}{tr(". Al instalarla conservas todos tus datos.")}</span>
      </p>
      <div className="flex justify-end gap-2">
        <button
          type="button"
          className="rounded px-2 py-1 text-tv-muted hover:bg-tv-hover hover:text-tv-text"
          onClick={() => {
            almacen.setItem(CLAVE_OMITIDA, nueva);
            setNueva(null);
          }}
        >
          {tr("Ahora no")}
        </button>
        <button
          type="button"
          className="rounded bg-tv-accent px-3 py-1 font-medium text-white hover:brightness-110"
          onClick={() => void abrirEnlace(URL_LANZAMIENTOS)}
        >
          {tr("Descargar")}
        </button>
      </div>
    </div>
  );
}

/** Estado del guardado para la barra inferior. */
export function IndicadorGuardado() {
  const { error, guardando } = useEstadoGuardado();
  const enDisco = guardaEnDisco();
  return (
    <button
      type="button"
      onClick={abrirTusDatos}
      title={enDisco ? tr("Tus datos se guardan en {0}", carpetaDatos()) : tr("Tus datos se guardan en este navegador")}
      className={`hover:text-tv-text ${error ? "text-tv-down" : ""}`}
    >
      {error ? tr("⚠ Sin guardar") : guardando ? tr("Guardando…") : enDisco ? tr("Guardado en tu PC") : tr("Guardado en el navegador")}
    </button>
  );
}
