import { abrirFuentesDatos } from "@/components/layout/FuentesDatos";
import { SelectorIdioma } from "@/i18n/SelectorIdioma";
import {
  fijarAjusteDividendos,
  fijarColorFrase,
  fijarVerEventos,
  fijarVerFrase,
  useAjusteDividendos,
  useColorFrase,
  useVerEventos,
  useVerFrase,
} from "@/state/preferencias";
import { useCallback, useEffect, useRef, useState } from "react";
import { IndicatorDialog } from "@/components/indicators/IndicatorDialog";
import {
  IconoCheck,
  IconoChevron,
  IconoCerrar,
  IconoDeshacer,
  IconoEngranaje,
  IconoEstrella,
  IconoIndicadores,
  IconoMas,
  IconoPantalla,
  IconoRehacer,
  IconoTipo,
} from "@/components/icons/Icons";
import { abrirTusDatos } from "@/components/layout/Avisos";
import { capturarGrafico } from "@/lib/captura";
import { alternarRepeticion, useRepeticion } from "@/state/repeticion";
import {
  DISPOSICIONES,
  fijarDisposicion,
  fijarSincronizacion,
  useDisposicion,
  type DisposicionId,
} from "@/state/disposicion";
import { LogoSimbolo } from "@/components/symbol/LogoSimbolo";
import { SymbolSearch } from "@/components/symbol/SymbolSearch";
import { obtenerSimbolo, recordarSimbolo } from "@/data/symbols";
import { useBusquedaSimbolos } from "@/lib/market/useBusquedaSimbolos";
import { alternarTema, fijarFondo, FONDOS_PASTEL, useFondo, useTema } from "@/state/tema";
import { useCerrarAlExterior } from "@/lib/ui/useCerrarAlExterior";
import { alternarPantallaCompleta } from "@/lib/tauri/commands";
import { useChartSession } from "@/state/chartSession";
import { anadirASeguimiento, quitarDeSeguimiento, useSeguimiento } from "@/state/seguimiento";
import {
  COLORES_COMPARACION,
  ESCALAS,
  TEMPORALIDADES,
  TEMPORALIDADES_RAPIDAS,
  TIPOS_GRAFICO,
  etiquetaTemporalidad,
} from "@/types/chart";

import { tr } from "@/i18n";

type MenuId = "tiempo" | "tipo" | "comparar" | "ajustes" | "disposicion" | null;

const boton =
  "flex h-7 items-center justify-center gap-1 rounded px-2 text-[13px] text-tv-muted hover:bg-tv-hover hover:text-tv-text disabled:pointer-events-none disabled:opacity-30";
const botonActivo = "bg-tv-hover font-medium text-tv-text";

export function TopToolbar() {
  const verEventos = useVerEventos();
  const verFrase = useVerFrase();
  const colorFrase = useColorFrase();
  const ajusteDividendos = useAjusteDividendos();
  const sesion = useChartSession();
  const { estado, busqueda } = sesion;
  const [menu, setMenu] = useState<MenuId>(null);
  const [indicadores, setIndicadores] = useState(false);
  const [pantallaCompleta, setPantallaCompleta] = useState(false);
  const [consultaComparar, setConsultaComparar] = useState("");
  const tema = useTema();
  const fondo = useFondo();
  const [avisoCaptura, setAvisoCaptura] = useState<string | null>(null);
  const repeticion = useRepeticion();
  const seguidos = useSeguimiento();
  const seguido = seguidos.includes(estado.ticker);
  const { resultados: sugerenciasBusqueda } = useBusquedaSimbolos(consultaComparar);
  const sugerencias = sugerenciasBusqueda.slice(0, 16);

  const simboloRef = useRef<HTMLDivElement>(null);
  const tiempoRef = useRef<HTMLDivElement>(null);
  const tipoRef = useRef<HTMLDivElement>(null);
  const compararRef = useRef<HTMLDivElement>(null);
  const ajustesRef = useRef<HTMLDivElement>(null);
  const disposicionRef = useRef<HTMLDivElement>(null);
  const disposicion = useDisposicion();

  const cerrarMenu = useCallback(() => setMenu(null), []);
  useCerrarAlExterior(simboloRef, busqueda.abierta, sesion.cerrarBusqueda);
  useCerrarAlExterior(tiempoRef, menu === "tiempo", cerrarMenu);
  useCerrarAlExterior(tipoRef, menu === "tipo", cerrarMenu);
  useCerrarAlExterior(compararRef, menu === "comparar", cerrarMenu);
  useCerrarAlExterior(ajustesRef, menu === "ajustes", cerrarMenu);
  useCerrarAlExterior(disposicionRef, menu === "disposicion", cerrarMenu);

  useEffect(() => {
    const sincronizar = () => setPantallaCompleta(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", sincronizar);
    return () => document.removeEventListener("fullscreenchange", sincronizar);
  }, []);

  const simbolo = obtenerSimbolo(estado.ticker);
  const temporalidadVisible = TEMPORALIDADES_RAPIDAS.includes(estado.temporalidad);

  const abrir = (id: MenuId) => {
    sesion.cerrarBusqueda();
    setMenu((actual) => (actual === id ? null : id));
  };

  return (
    <header className="relative z-30 flex h-[38px] shrink-0 items-center gap-1 border-b border-tv-border bg-tv-bg px-1.5">
      <div className="relative" ref={simboloRef}>
        <button
          type="button"
          onClick={() => {
            setMenu(null);
            if (busqueda.abierta) sesion.cerrarBusqueda();
            else sesion.abrirBusqueda("");
          }}
          className="flex h-7 max-w-[220px] items-center gap-2 rounded px-2 hover:bg-tv-hover"
        >
          <span className="relative -top-[2px] flex">
            <LogoSimbolo ticker={estado.ticker} tam={20} />
          </span>
          <span className="truncate text-[15px] font-semibold tracking-wide">{estado.ticker}</span>
          <span className="text-tv-muted">
            <IconoChevron size={12} />
          </span>
        </button>
        {busqueda.abierta && (
          <SymbolSearch
            textoInicial={busqueda.texto}
            onCerrar={sesion.cerrarBusqueda}
            onElegir={(ticker) => {
              sesion.elegirSimbolo(ticker);
              sesion.cerrarBusqueda();
            }}
          />
        )}
      </div>

      <button
        type="button"
        aria-label={seguido ? tr("Quitar de la lista de seguimiento") : tr("Añadir a la lista de seguimiento")}
        title={seguido ? tr("Quitar de la lista de seguimiento") : tr("Añadir a la lista de seguimiento")}
        className={`${boton} px-1.5 ${seguido ? "text-[#f7c948] hover:text-[#f7c948]" : ""}`}
        onClick={() => (seguido ? quitarDeSeguimiento(estado.ticker) : anadirASeguimiento(estado.ticker))}
      >
        <IconoEstrella size={16} llena={seguido} />
      </button>

      <div className="relative" ref={compararRef}>
        <button type="button" aria-label={tr("Comparar")} title={tr("Comparar")} className={boton} onClick={() => abrir("comparar")}>
          <IconoMas size={16} />
        </button>
        {menu === "comparar" && (
          <div data-popup className="absolute top-full left-0 z-50 mt-1 w-[320px] rounded-md border border-tv-border bg-tv-panel p-2 shadow-2xl shadow-black/50">
            <p className="px-1 pb-2 text-[12px] text-tv-muted">{tr("Comparar con otro símbolo. Máximo 3.")}</p>
            {estado.comparaciones.length > 0 && (
              <ul className="mb-2 flex flex-col gap-1">
                {estado.comparaciones.map((ticker, indice) => (
                  <li key={ticker} className="flex items-center gap-2 rounded px-2 py-1 text-[13px]">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ background: COLORES_COMPARACION[indice] ?? COLORES_COMPARACION[0] }}
                    />
                    <span className="flex-1">{ticker}</span>
                    <button
                      type="button"
                      aria-label={tr("Quitar {0}", ticker)}
                      onClick={() => sesion.quitarComparacion(ticker)}
                      className="text-tv-muted hover:text-tv-text"
                    >
                      <IconoCerrar size={14} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <input
              value={consultaComparar}
              onChange={(evento) => setConsultaComparar(evento.target.value)}
              placeholder={tr("Añadir símbolo")}
              spellCheck={false}
              className="h-8 w-full rounded bg-tv-bg px-2 text-[13px] outline-none placeholder:text-tv-muted focus:ring-1 focus:ring-tv-accent"
            />
            <ul className="mt-1 max-h-52 overflow-y-auto">
              {sugerencias.map((item) => {
                const yaEsta = item.ticker === estado.ticker || estado.comparaciones.includes(item.ticker);
                return (
                  <li key={item.ticker}>
                    <button
                      type="button"
                      disabled={yaEsta || estado.comparaciones.length >= 3}
                      onClick={() => {
                        recordarSimbolo(item);
                        sesion.agregarComparacion(item.ticker);
                        setConsultaComparar("");
                      }}
                      className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-[13px] hover:bg-tv-hover disabled:opacity-40"
                    >
                      <LogoSimbolo ticker={item.ticker} tam={16} />
                      <span className="font-medium">{item.ticker}</span>
                      <span className="truncate text-tv-muted">{item.nombre}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>

      <span className="mx-1 h-4 w-px bg-tv-border" />

      {TEMPORALIDADES_RAPIDAS.map((id) => (
        <button
          key={id}
          type="button"
          onClick={() => sesion.cambiar({ temporalidad: id })}
          className={`${boton} min-w-7 px-1.5 ${estado.temporalidad === id ? botonActivo : ""}`}
        >
          {etiquetaTemporalidad(id)}
        </button>
      ))}

      <div className="relative" ref={tiempoRef}>
        <button
          type="button"
          aria-label={tr("Más temporalidades")}
          onClick={() => abrir("tiempo")}
          className={`${boton} px-1.5 ${temporalidadVisible ? "" : botonActivo}`}
        >
          {temporalidadVisible ? null : etiquetaTemporalidad(estado.temporalidad)}
          <IconoChevron size={12} />
        </button>
        {menu === "tiempo" && (
          <Menu>
            {TEMPORALIDADES.map((item) => (
              <MenuOpcion
                key={item.id}
                activo={estado.temporalidad === item.id}
                onClick={() => {
                  sesion.cambiar({ temporalidad: item.id });
                  setMenu(null);
                }}
              >
                {item.etiqueta}
              </MenuOpcion>
            ))}
          </Menu>
        )}
      </div>

      <span className="mx-1 h-4 w-px bg-tv-border" />

      <div className="relative" ref={tipoRef}>
        <button type="button" aria-label={tr("Tipo de gráfico")} title={tr("Tipo de gráfico")} className={boton} onClick={() => abrir("tipo")}>
          <IconoTipo id={estado.tipo} size={18} />
          <IconoChevron size={12} />
        </button>
        {menu === "tipo" && (
          <Menu ancho="w-52">
            {TIPOS_GRAFICO.map((item) => (
              <MenuOpcion
                key={item.id}
                activo={estado.tipo === item.id}
                onClick={() => {
                  sesion.cambiar({ tipo: item.id });
                  setMenu(null);
                }}
              >
                <IconoTipo id={item.id} size={16} />
                {item.etiqueta}
              </MenuOpcion>
            ))}
          </Menu>
        )}
      </div>

      <button type="button" className={`${boton} px-2.5`} onClick={() => setIndicadores(true)}>
        <IconoIndicadores size={16} />
        {tr("Indicadores")}
      </button>

      <span className="mx-1 h-4 w-px bg-tv-border" />

      <button type="button" aria-label={tr("Deshacer")} title={tr("Deshacer (Ctrl+Z)")} className={boton} disabled={!sesion.puedeDeshacer} onClick={sesion.deshacer}>
        <IconoDeshacer size={16} />
      </button>
      <button type="button" aria-label={tr("Rehacer")} title={tr("Rehacer (Ctrl+Y)")} className={boton} disabled={!sesion.puedeRehacer} onClick={sesion.rehacer}>
        <IconoRehacer size={16} />
      </button>

      <div className="ml-auto flex items-center gap-1">
        {simbolo ? <span className="mr-2 hidden text-[12px] text-tv-muted lg:inline">{simbolo.nombre}</span> : null}
        <SelectorIdioma />
        <button
          type="button"
          title={tr("Fuentes de datos: claves de Twelve Data, Alpha Vantage, Finnhub y Tiingo por si falla Yahoo")}
          onClick={abrirFuentesDatos}
          className="flex h-8 items-center gap-1.5 rounded px-2 text-[13px] text-tv-muted hover:bg-tv-hover hover:text-tv-text"
        >
          <span aria-hidden="true">🔑</span>
          {tr("Datos")}
        </button>
        <button
          type="button"
          aria-label={tema === "claro" ? tr("Tema oscuro") : tr("Tema claro")}
          title={tema === "claro" ? tr("Tema oscuro") : tr("Tema claro")}
          className={boton}
          onClick={alternarTema}
        >
          <IconoTema sol={tema === "oscuro"} />
        </button>
        <div className="relative" ref={disposicionRef}>
          <button
            type="button"
            aria-label={tr("Varios gráficos")}
            title={tr("Varios gráficos: elige cuántos ves a la vez y qué se sincroniza")}
            className={`${boton} ${disposicion.disposicion !== "1" ? "text-tv-accent" : ""}`}
            onClick={() => abrir("disposicion")}
          >
            <IconoDisposicion id={disposicion.disposicion} />
          </button>
          {menu === "disposicion" && (
            <div data-popup className="absolute top-full right-0 z-50 mt-1 w-64 rounded-md border border-tv-border bg-tv-panel py-2 shadow-2xl shadow-black/50">
              <p className="px-3 pb-1 text-[11px] tracking-wide text-tv-muted uppercase">{tr("Gráficos a la vez")}</p>
              <div className="flex gap-1 px-3 py-1">
                {DISPOSICIONES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    title={item.nombre}
                    aria-label={item.nombre}
                    aria-pressed={disposicion.disposicion === item.id}
                    onClick={() => fijarDisposicion(item.id)}
                    className={`flex h-9 w-9 items-center justify-center rounded border ${
                      disposicion.disposicion === item.id
                        ? "border-tv-accent bg-tv-accent/15 text-tv-accent"
                        : "border-tv-border text-tv-text hover:bg-tv-hover"
                    }`}
                  >
                    <IconoDisposicion id={item.id} />
                  </button>
                ))}
              </div>
              <div className="mx-3 my-2 h-px bg-tv-border" />
              <p className="px-3 pb-1 text-[11px] tracking-wide text-tv-muted uppercase">{tr("Sincronizar en todos")}</p>
              {(
                [
                  ["sincSimbolo", tr("Símbolo")],
                  ["sincTemporalidad", "Temporalidad"],
                  ["sincCruz", tr("Cruz (misma fecha)")],
                ] as const
              ).map(([clave, texto]) => (
                <label key={clave} className="flex cursor-pointer items-center gap-2 px-3 py-1.5 text-[13px] hover:bg-tv-hover">
                  <input
                    type="checkbox"
                    checked={disposicion[clave]}
                    onChange={(evento) => fijarSincronizacion({ [clave]: evento.target.checked })}
                    className="accent-tv-accent"
                  />
                  {texto}
                </label>
              ))}
              <p className="px-3 pt-1 text-[11px] leading-4 text-tv-muted">
                {tr("Pulsa en un gráfico para hacerlo activo: las barras de herramientas trabajan sobre él.")}
              </p>
            </div>
          )}
        </div>
        <button
          type="button"
          aria-label={tr("Repetición")}
          title={tr("Repetición: vuelve a una vela del pasado y avanza vela a vela")}
          aria-pressed={repeticion.activa}
          className={`${boton} ${repeticion.activa ? "text-tv-accent" : ""}`}
          onClick={alternarRepeticion}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" aria-hidden="true">
            <path d="M4 5v14l8-7zM12 5v14l8-7z" />
          </svg>
        </button>
        <div className="relative">
          <button
            type="button"
            aria-label={tr("Captura del gráfico")}
            title={tr("Captura del gráfico (se copia al portapapeles y se guarda como PNG)")}
            className={boton}
            onClick={() => {
              void capturarGrafico()
                .then(setAvisoCaptura, (error: unknown) => setAvisoCaptura(error instanceof Error ? error.message : String(error)))
                .finally(() => window.setTimeout(() => setAvisoCaptura(null), 4000));
            }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" aria-hidden="true">
              <path d="M4 8h3l2-3h6l2 3h3v11H4Z" />
              <circle cx="12" cy="13" r="3.5" />
            </svg>
          </button>
          {avisoCaptura ? (
            <div className="absolute top-full right-0 z-50 mt-1 w-[300px] rounded-md border border-tv-border bg-tv-panel px-3 py-2 text-[12px] break-all shadow-2xl shadow-black/50">
              📷 {avisoCaptura}
            </div>
          ) : null}
        </div>
        <div className="relative" ref={ajustesRef}>
          <button type="button" aria-label={tr("Configuración del gráfico")} title={tr("Configuración del gráfico")} className={boton} onClick={() => abrir("ajustes")}>
            <IconoEngranaje size={16} />
          </button>
          {menu === "ajustes" && (
            <div data-popup className="absolute top-full right-0 z-50 mt-1 w-64 rounded-md border border-tv-border bg-tv-panel py-2 shadow-2xl shadow-black/50">
              <p className="px-3 pb-1 text-[11px] tracking-wide text-tv-muted uppercase">{tr("Escala de precios")}</p>
              {ESCALAS.map((item) => (
                <MenuOpcion
                  key={item.id}
                  activo={estado.escala === item.id}
                  onClick={() => sesion.cambiar({ escala: item.id })}
                >
                  {item.id === "normal"
                    ? tr("Escala normal")
                    : item.id === "logarithmic"
                      ? tr("Escala logarítmica")
                      : tr("Escala porcentual")}
                </MenuOpcion>
              ))}
              <div className="mx-3 my-2 h-px bg-tv-border" />
              <label className="flex cursor-pointer items-center gap-2 px-3 py-1.5 text-[13px] hover:bg-tv-hover">
                <input
                  type="checkbox"
                  checked={estado.cuadricula}
                  onChange={(evento) => sesion.cambiar({ cuadricula: evento.target.checked })}
                  className="accent-tv-accent"
                />
                {tr("Cuadrícula")}
              </label>
              <label className="flex cursor-pointer items-center gap-2 px-3 py-1.5 text-[13px] hover:bg-tv-hover">
                <input
                  type="checkbox"
                  checked={verEventos}
                  onChange={(evento) => fijarVerEventos(evento.target.checked)}
                  className="accent-tv-accent"
                />
                {tr("Dividendos y splits")}
              </label>
              <label
                className="flex cursor-pointer items-center gap-2 px-3 py-1.5 text-[13px] hover:bg-tv-hover"
                title={tr("Los precios pasados se rebajan en los dividendos pagados después: la subida del gráfico pasa a ser la rentabilidad total. Solo en diario, semanal y mensual.")}
              >
                <input
                  type="checkbox"
                  checked={ajusteDividendos}
                  onChange={(evento) => fijarAjusteDividendos(evento.target.checked)}
                  className="accent-tv-accent"
                />
                {tr("Ajustar por dividendos")}
              </label>
              <label className="flex cursor-pointer items-center gap-2 px-3 py-1.5 text-[13px] hover:bg-tv-hover" title={tr("Una frase de un gran inversor cada día, sobre el volumen.")}>
                <input
                  type="checkbox"
                  checked={verFrase}
                  onChange={(evento) => fijarVerFrase(evento.target.checked)}
                  className="accent-tv-accent"
                />
                {tr("Frase del día")}
              </label>
              {verFrase ? (
                <div className="flex items-center gap-1.5 px-3 pb-1.5 pl-8 text-[12px] text-tv-muted">
                  <span>{tr("Color de la frase")}</span>
                  <button
                    type="button"
                    onClick={() => fijarColorFrase("auto")}
                    title={tr("Se adapta al fondo del gráfico")}
                    className={`rounded border px-1.5 py-0.5 text-[11px] ${colorFrase === "auto" ? "border-tv-accent text-tv-text" : "border-tv-border hover:text-tv-text"}`}
                  >
                    {tr("Auto")}
                  </button>
                  {["#131722", "#ffffff", "#2962ff", "#b8860b"].map((color) => (
                    <button
                      key={color}
                      type="button"
                      aria-label={tr("Color {0}", color)}
                      title={color}
                      onClick={() => fijarColorFrase(color)}
                      className={`h-4 w-4 rounded-full border ${colorFrase === color ? "ring-2 ring-tv-accent" : ""} border-tv-border`}
                      style={{ background: color }}
                    />
                  ))}
                  <input
                    type="color"
                    aria-label={tr("Otro color")}
                    title={tr("Otro color")}
                    value={colorFrase === "auto" ? "#131722" : colorFrase}
                    onChange={(evento) => fijarColorFrase(evento.target.value)}
                    className="h-4 w-5 cursor-pointer border-0 bg-transparent p-0"
                  />
                </div>
              ) : null}
              <button
                type="button"
                onClick={() => {
                  cerrarMenu();
                  abrirFuentesDatos();
                }}
                className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-[13px] hover:bg-tv-hover"
              >
                {tr("🔑 Fuentes de datos y claves…")}
              </button>
              <div className="mx-3 my-2 h-px bg-tv-border" />
              <p className="px-3 pb-1 text-[11px] tracking-wide text-tv-muted uppercase">{tr("Fondo del gráfico")}</p>
              <div className="flex flex-wrap gap-1.5 px-3 py-1">
                <button
                  type="button"
                  aria-label={tr("Fondo del tema")}
                  title={tr("Del tema")}
                  aria-pressed={fondo === "tema"}
                  onClick={() => fijarFondo("tema")}
                  className={`h-6 w-6 rounded-full border ${fondo === "tema" ? "border-tv-accent ring-2 ring-tv-accent/40" : "border-tv-border"}`}
                  style={{ background: tema === "claro" ? "#ffffff" : "#131722" }}
                />
                {FONDOS_PASTEL.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-label={tr("Fondo {0}", item.nombre)}
                    title={item.nombre}
                    aria-pressed={fondo === item.id}
                    onClick={() => fijarFondo(item.id)}
                    className={`h-6 w-6 rounded-full border ${fondo === item.id ? "border-tv-accent ring-2 ring-tv-accent/40" : "border-black/10"}`}
                    style={{ background: item.fondo }}
                  />
                ))}
              </div>
              <div className="mx-3 my-2 h-px bg-tv-border" />
              <button
                type="button"
                onClick={() => {
                  setMenu(null);
                  abrirTusDatos();
                }}
                className="flex w-full items-center px-3 py-1.5 text-left text-[13px] hover:bg-tv-hover"
              >
                {tr("Tus datos y copias de seguridad…")}
              </button>
            </div>
          )}
        </div>
        <button
          type="button"
          aria-label={pantallaCompleta ? tr("Salir de pantalla completa") : tr("Pantalla completa")}
          title={tr("Pantalla completa")}
          className={boton}
          onClick={() => {
            void alternarPantallaCompleta()
              .then(setPantallaCompleta)
              .catch(() => undefined);
          }}
        >
          <IconoPantalla size={16} salir={pantallaCompleta} />
        </button>
      </div>

      {indicadores ? <IndicatorDialog onCerrar={() => setIndicadores(false)} /> : null}
    </header>
  );
}

function IconoTema({ sol }: { sol: boolean }) {
  if (sol) {
    return (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 3v2M12 19v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M3 12h2M19 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4" />
      </svg>
    );
  }
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <path d="M21 14.5A8.5 8.5 0 1 1 9.5 3 7 7 0 0 0 21 14.5Z" />
    </svg>
  );
}

function Menu({ children, ancho = "w-36" }: { children: React.ReactNode; ancho?: string }) {
  return (
    <div data-popup className={`absolute top-full left-0 z-50 mt-1 ${ancho} rounded-md border border-tv-border bg-tv-panel py-1 shadow-2xl shadow-black/50`}>
      {children}
    </div>
  );
}

function MenuOpcion({
  activo,
  onClick,
  children,
}: {
  activo: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-[13px] text-tv-text hover:bg-tv-hover"
    >
      <span className="flex flex-1 items-center gap-2">{children}</span>
      {activo ? <IconoCheck size={14} /> : <span className="w-4" />}
    </button>
  );
}

/** Miniatura de cada disposición de gráficos. */
function IconoDisposicion({ id }: { id: DisposicionId }) {
  const trazos: Record<DisposicionId, string> = {
    "1": "",
    "2v": "M12 4v16",
    "2h": "M4 12h16",
    "3": "M12 4v16M12 12h8",
    "4": "M12 4v16M4 12h16",
  };
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <rect x="4" y="4" width="16" height="16" rx="1.5" />
      {trazos[id] ? <path d={trazos[id]} /> : null}
    </svg>
  );
}
