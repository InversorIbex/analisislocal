import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { PAISES, TIPOS_SIMBOLO, recordarSimbolo, tipoDe, type Pais, type TipoSimbolo } from "@/data/symbols";
import { IconoBuscar, IconoCerrar } from "@/components/icons/Icons";
import { LogoSimbolo } from "@/components/symbol/LogoSimbolo";
import { useBusquedaSimbolos } from "@/lib/market/useBusquedaSimbolos";

import { tr } from "@/i18n";

interface SymbolSearchProps {
  textoInicial: string;
  onCerrar: () => void;
  onElegir: (ticker: string) => void;
}

const SINGULAR = Object.fromEntries(TIPOS_SIMBOLO.map((item) => [item.id, item.singular])) as Record<TipoSimbolo, string>;

/** Ventana de búsqueda de símbolos, centrada y con pestañas por clase de activo (como TradingView). */
export function SymbolSearch({ textoInicial, onCerrar, onElegir }: SymbolSearchProps) {
  const [consulta, setConsulta] = useState(textoInicial);
  const [pais, setPais] = useState<Pais | undefined>();
  const [tipo, setTipo] = useState<TipoSimbolo | undefined>();
  const [indice, setIndice] = useState(0);
  const entradaRef = useRef<HTMLInputElement>(null);
  const filaRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setConsulta(textoInicial);
    setIndice(0);
    entradaRef.current?.focus();
  }, [textoInicial]);

  const { resultados, buscando } = useBusquedaSimbolos(consulta, pais, tipo);
  const elegir = (ticker: string) => {
    const simbolo = resultados.find((item) => item.ticker === ticker);
    if (simbolo) recordarSimbolo(simbolo);
    onElegir(ticker);
  };

  useEffect(() => {
    setIndice(0);
  }, [consulta, pais, tipo]);

  useEffect(() => {
    filaRef.current?.scrollIntoView({ block: "nearest" });
  }, [indice, resultados.length]);

  return createPortal(
    <div
      data-popup
      data-portal
      className="fixed inset-0 z-[60] flex items-start justify-center bg-black/50 pt-[7vh]"
      onMouseDown={(evento) => {
        if (evento.target === evento.currentTarget) onCerrar();
      }}
    >
      <div className="flex h-[min(680px,84vh)] w-[min(820px,94vw)] flex-col overflow-hidden rounded-lg border border-tv-border bg-tv-panel shadow-2xl shadow-black/60">
        <div className="flex items-center justify-between px-5 pt-4 pb-2">
          <h2 className="text-[18px] font-semibold">{tr("Buscar símbolo")}</h2>
          <button
            type="button"
            aria-label={tr("Cerrar")}
            onClick={onCerrar}
            className="flex h-8 w-8 items-center justify-center rounded text-tv-muted hover:bg-tv-hover hover:text-tv-text"
          >
            <IconoCerrar size={18} />
          </button>
        </div>
        <div className="relative border-b border-tv-border px-5 pb-3">
          <span className="pointer-events-none absolute top-[22px] left-8 -translate-y-1/2 text-tv-muted">
            <IconoBuscar />
          </span>
          <input
            ref={entradaRef}
            value={consulta}
            onChange={(evento) => setConsulta(evento.target.value)}
            onKeyDown={(evento) => {
              if (evento.key === "ArrowDown") {
                evento.preventDefault();
                setIndice((actual) => Math.min(actual + 1, Math.max(resultados.length - 1, 0)));
              } else if (evento.key === "ArrowUp") {
                evento.preventDefault();
                setIndice((actual) => Math.max(actual - 1, 0));
              } else if (evento.key === "Enter" && resultados[indice]) {
                evento.preventDefault();
                elegir(resultados[indice].ticker);
              } else if (evento.key === "Escape") {
                evento.preventDefault();
                onCerrar();
              }
            }}
            placeholder={tr("Empresa, índice, ETF, divisa, cripto… (p. ej. IBEX 35, S&P 500, Apple)")}
            spellCheck={false}
            className="h-11 w-full rounded-md bg-tv-bg pr-3 pl-10 text-[15px] text-tv-text outline-none placeholder:text-tv-muted focus:ring-1 focus:ring-tv-accent"
          />
        </div>
        <div className="flex items-center gap-1 border-b border-tv-border px-4 py-2">
          <div className="flex min-w-0 flex-1 gap-1 overflow-x-auto">
            <Pestana activa={!tipo} onClick={() => setTipo(undefined)}>
              {tr("Todos")}
            </Pestana>
            {TIPOS_SIMBOLO.map((item) => (
              <Pestana key={item.id} activa={tipo === item.id} onClick={() => setTipo(item.id)}>
                {item.nombre}
              </Pestana>
            ))}
          </div>
          <select
            aria-label={tr("País o región")}
            value={pais ?? ""}
            onChange={(evento) => setPais((evento.target.value || undefined) as Pais | undefined)}
            className="h-8 shrink-0 rounded-md border border-tv-border bg-tv-bg px-2 text-[13px] text-tv-text outline-none focus:ring-1 focus:ring-tv-accent"
          >
            <option value="">{tr("Todos los países")}</option>
            {PAISES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>
        <ul className="min-h-0 flex-1 overflow-y-auto py-1">
          {!consulta.trim() ? (
            <li className="px-5 pt-1 pb-2 text-[12px] text-tv-muted">
              {tr("Escribe un nombre o un ticker para buscar en todo el mercado, o elige una pestaña para ver la lista.")}
            </li>
          ) : null}
          {buscando ? <li className="px-5 pb-1 text-[12px] text-tv-muted">{tr("Buscando…")}</li> : null}
          {resultados.length === 0 ? (
            <li className="px-5 py-10 text-center text-[14px] text-tv-muted">{tr("Sin resultados")}</li>
          ) : (
            resultados.map((simbolo, posicion) => {
              const activo = posicion === indice;
              return (
                <li key={simbolo.ticker}>
                  <button
                    ref={activo ? filaRef : undefined}
                    type="button"
                    onMouseEnter={() => setIndice(posicion)}
                    onClick={() => elegir(simbolo.ticker)}
                    className={`flex w-full items-center gap-4 px-5 py-2.5 text-left ${activo ? "bg-tv-hover" : ""}`}
                  >
                    <LogoSimbolo ticker={simbolo.ticker} tam={26} />
                    <span className="w-[120px] shrink-0 truncate text-[14px] font-semibold">{simbolo.ticker}</span>
                    <span className="min-w-0 flex-1 truncate text-[14px] text-tv-muted">{simbolo.nombre}</span>
                    <span className="shrink-0 text-right text-[12px] leading-4 text-tv-muted">
                      <span className="block">{SINGULAR[tipoDe(simbolo)]}</span>
                      <span className="block">{[simbolo.mercado, simbolo.pais && tr(simbolo.pais)].filter((v, i, a) => v && a.indexOf(v) === i).join(" · ")}</span>
                    </span>
                  </button>
                </li>
              );
            })
          )}
        </ul>
      </div>
    </div>,
    document.body,
  );
}

function Pestana({ activa, onClick, children }: { activa: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`shrink-0 rounded-full px-3.5 py-1.5 text-[13px] ${
        activa ? "bg-tv-accent text-white" : "text-tv-muted hover:bg-tv-hover hover:text-tv-text"
      }`}
    >
      {children}
    </button>
  );
}
