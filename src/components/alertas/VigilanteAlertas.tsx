import { isTauri } from "@tauri-apps/api/core";
import { useEffect, useRef } from "react";
import { IconoCerrar } from "@/components/icons/Icons";
import { formatoPrecio } from "@/lib/chart/format";
import { Evaluador, type Condicion } from "@/lib/condiciones";
import { cargarDibujos } from "@/lib/drawings/storage";
import { cargarCotizacion, cargarVelas } from "@/lib/market/yahoo";
import { useChartSession } from "@/state/chartSession";
import {
  actualizarAlerta,
  anotarDisparada,
  descartarDisparada,
  leerAlertas,
  textoAlerta,
  useAlertas,
  useDisparadas,
  type Alerta,
} from "@/state/alertas";
import { avisarSegundoPlano } from "@/lib/tauri/bandeja";

import { LOCALE, tr } from "@/i18n";

const CADA = 30_000;

/**
 * Comprueba las alertas activas cada 30 s (también con la ventana oculta en la
 * bandeja del sistema) y avisa cuando se cumplen. Las de precio usan el último
 * precio; las avanzadas, las velas de su temporalidad.
 */
export function VigilanteAlertas() {
  const alertas = useAlertas();
  const previosRef = useRef(new Map<string, number>());
  const estadosRef = useRef(new Map<string, boolean>());
  const hayActivas = alertas.some((alerta) => alerta.activa);

  // Con alertas activas, cerrar la ventana la deja en la bandeja para seguir vigilando.
  useEffect(() => {
    avisarSegundoPlano(hayActivas);
  }, [hayActivas]);

  useEffect(() => {
    if (!hayActivas) return;
    let cancelado = false;
    const comprobar = async () => {
      const activas = leerAlertas().filter((alerta) => alerta.activa);
      await comprobarAvanzadas(activas.filter((alerta) => alerta.avanzada), estadosRef.current, () => cancelado);
      if (cancelado) return;
      const tickers = [...new Set(activas.filter((alerta) => !alerta.avanzada).map((alerta) => alerta.ticker))];
      for (const ticker of tickers) {
        let precio: number;
        try {
          precio = (await cargarCotizacion(ticker)).precio;
        } catch {
          continue;
        }
        if (cancelado) return;
        for (const alerta of leerAlertas().filter((a) => a.activa && !a.avanzada && a.ticker === ticker)) {
          const previo = previosRef.current.get(alerta.id);
          previosRef.current.set(alerta.id, precio);
          if (cumple(alerta, previo, precio)) void disparar(alerta, precio);
        }
      }
    };
    void comprobar();
    const temporizador = window.setInterval(() => void comprobar(), CADA);
    return () => {
      cancelado = true;
      window.clearInterval(temporizador);
    };
  }, [hayActivas]);

  return <AvisosAlertas />;
}

/**
 * «Por encima / por debajo»: salta en cuanto el precio está en ese lado (si es
 * repetitiva, solo cuando vuelve a pasar de un lado al otro). «Cruza»: hace
 * falta el precio anterior para saber que ha pasado de un lado al otro.
 */
export function cumple(alerta: Alerta, previo: number | undefined, precio: number): boolean {
  if (alerta.condicion === "encima") {
    return precio >= alerta.precio && (alerta.unaVez || previo === undefined || previo < alerta.precio);
  }
  if (alerta.condicion === "debajo") {
    return precio <= alerta.precio && (alerta.unaVez || previo === undefined || previo > alerta.precio);
  }
  if (previo === undefined) return false;
  return (previo < alerta.precio && precio >= alerta.precio) || (previo > alerta.precio && precio <= alerta.precio);
}

/**
 * Alertas avanzadas: se agrupan por símbolo y temporalidad para descargar las
 * velas una sola vez. Saltan cuando la condición pasa a cumplirse (si son
 * repetitivas, solo al pasar de «no se cumple» a «se cumple»).
 */
async function comprobarAvanzadas(alertas: Alerta[], estados: Map<string, boolean>, cancelado: () => boolean) {
  const grupos = new Map<string, Alerta[]>();
  for (const alerta of alertas) {
    const clave = `${alerta.ticker}|${alerta.avanzada!.temporalidad}`;
    grupos.set(clave, [...(grupos.get(clave) ?? []), alerta]);
  }
  for (const grupo of grupos.values()) {
    const { ticker, avanzada } = grupo[0]!;
    let velas;
    try {
      velas = await cargarVelas(ticker, avanzada!.temporalidad);
    } catch {
      continue;
    }
    if (cancelado()) return;
    const evaluador = new Evaluador(velas);
    for (const alerta of grupo) {
      const condiciones = condicionesActuales(alerta);
      if (!condiciones) {
        // La línea de la alerta se ha borrado del gráfico.
        actualizarAlerta(alerta.id, { activa: false });
        continue;
      }
      const ahora = evaluador.cumpleTodas(condiciones);
      const antes = estados.get(alerta.id);
      estados.set(alerta.id, ahora);
      if (ahora && (alerta.unaVez || antes !== true)) void disparar(alerta, velas[velas.length - 1]?.close ?? 0);
    }
  }
}

/** Las condiciones de la alerta con la posición actual de su línea (por si se ha movido). */
function condicionesActuales(alerta: Alerta): Condicion[] | null {
  const { condiciones, dibujo } = alerta.avanzada!;
  if (!dibujo) return condiciones;
  const actual = cargarDibujos(dibujo.clave).find((item) => item.id === dibujo.id);
  if (!actual) return null;
  return condiciones.map((condicion) =>
    condicion.tipo === "comparar" && condicion.b.tipo === "linea"
      ? { ...condicion, b: { ...condicion.b, puntos: actual.puntos.slice(0, 2) } }
      : condicion,
  );
}

async function disparar(alerta: Alerta, precio: number) {
  actualizarAlerta(alerta.id, { disparada: Date.now(), ...(alerta.unaVez ? { activa: false } : {}) });
  anotarDisparada({ alerta, precio, cuando: Date.now() });
  pitar();
  const titulo = `🔔 ${alerta.ticker} ${textoAlerta(alerta, (n) => formatoPrecio.format(n))}`;
  const cuerpo = tr("{0}Precio actual: {1}", alerta.mensaje ? `${alerta.mensaje} · ` : "", formatoPrecio.format(precio));
  try {
    if (isTauri()) {
      const { isPermissionGranted, requestPermission, sendNotification } = await import("@tauri-apps/plugin-notification");
      let permiso = await isPermissionGranted();
      if (!permiso) permiso = (await requestPermission()) === "granted";
      if (permiso) sendNotification({ title: titulo, body: cuerpo });
    } else if ("Notification" in window) {
      if (Notification.permission === "default") await Notification.requestPermission();
      if (Notification.permission === "granted") new Notification(titulo, { body: cuerpo });
    }
  } catch {
    // El aviso dentro de la app sigue apareciendo.
  }
}

/** Dos tonos cortos, sin archivos de sonido. */
function pitar() {
  try {
    const audio = new AudioContext();
    [880, 1320].forEach((frecuencia, indice) => {
      const inicio = audio.currentTime + indice * 0.18;
      const oscilador = audio.createOscillator();
      const volumen = audio.createGain();
      oscilador.frequency.value = frecuencia;
      volumen.gain.setValueAtTime(0.0001, inicio);
      volumen.gain.exponentialRampToValueAtTime(0.2, inicio + 0.02);
      volumen.gain.exponentialRampToValueAtTime(0.0001, inicio + 0.16);
      oscilador.connect(volumen).connect(audio.destination);
      oscilador.start(inicio);
      oscilador.stop(inicio + 0.17);
    });
    window.setTimeout(() => void audio.close(), 800);
  } catch {
    // Sin sonido disponible.
  }
}

/** Tarjetas en la esquina superior derecha con las alertas que han saltado. */
function AvisosAlertas() {
  const disparadas = useDisparadas();
  const { elegirSimbolo } = useChartSession();
  if (disparadas.length === 0) return null;
  return (
    <div className="fixed top-12 right-14 z-[78] flex w-[300px] flex-col gap-2">
      {disparadas.map(({ alerta, precio, cuando }) => (
        <div key={alerta.id + cuando} className="rounded-md border border-[#f7a600]/70 bg-tv-panel px-3 py-2.5 text-[13px] shadow-2xl shadow-black/50">
          <div className="flex items-start gap-2">
            <span>🔔</span>
            <button type="button" className="flex-1 text-left" onClick={() => elegirSimbolo(alerta.ticker)}>
              <b>{alerta.ticker}</b> {textoAlerta(alerta, (n) => formatoPrecio.format(n))}
              <span className="block text-[12px] text-tv-muted">
                {tr("Precio:")}{" "} {formatoPrecio.format(precio)} · {new Date(cuando).toLocaleTimeString(LOCALE, { timeStyle: "short" })}
                {alerta.mensaje ? ` · ${alerta.mensaje}` : ""}
              </span>
            </button>
            <button type="button" aria-label={tr("Cerrar aviso")} className="text-tv-muted hover:text-tv-text" onClick={() => descartarDisparada(alerta.id)}>
              <IconoCerrar size={14} />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
