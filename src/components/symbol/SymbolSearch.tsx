import { useEffect, useRef, useState } from "react";
import { PAISES, recordarSimbolo, type Pais } from "@/data/symbols";
import { IconoBuscar } from "@/components/icons/Icons";
import { LogoSimbolo } from "@/components/symbol/LogoSimbolo";
import { useBusquedaSimbolos } from "@/lib/market/useBusquedaSimbolos";

interface SymbolSearchProps {
  textoInicial: string;
  onCerrar: () => void;
  onElegir: (ticker: string) => void;
}

export function SymbolSearch({ textoInicial, onCerrar, onElegir }: SymbolSearchProps) {
  const [consulta, setConsulta] = useState(textoInicial);
  const [pais, setPais] = useState<Pais | undefined>();
  const [indice, setIndice] = useState(0);
  const entradaRef = useRef<HTMLInputElement>(null);
  const filaRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setConsulta(textoInicial);
    setIndice(0);
    entradaRef.current?.focus();
  }, [textoInicial]);

  const { resultados, buscando } = useBusquedaSimbolos(consulta, pais);
  const elegir = (ticker: string) => {
    const simbolo = resultados.find((item) => item.ticker === ticker);
    if (simbolo) recordarSimbolo(simbolo);
    onElegir(ticker);
  };

  useEffect(() => {
    setIndice(0);
  }, [consulta, pais]);

  useEffect(() => {
    filaRef.current?.scrollIntoView({ block: "nearest" });
  }, [indice, resultados.length]);

  return (
    <div
      data-popup
      className="absolute top-full left-0 z-50 mt-1 flex max-h-[460px] w-[440px] flex-col overflow-hidden rounded-md border border-tv-border bg-tv-panel shadow-2xl shadow-black/50"
    >
      <div className="relative border-b border-tv-border p-2">
        <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-tv-muted">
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
          placeholder="Buscar símbolo, empresa o mercado"
          spellCheck={false}
          className="h-9 w-full rounded bg-tv-bg pr-3 pl-9 text-[13px] text-tv-text outline-none placeholder:text-tv-muted focus:ring-1 focus:ring-tv-accent"
        />
      </div>
      <div className="flex gap-1 overflow-x-auto px-2 py-2">
        <Filtro activo={!pais} onClick={() => setPais(undefined)}>
          Todos
        </Filtro>
        {PAISES.map((item) => (
          <Filtro key={item} activo={pais === item} onClick={() => setPais(item)}>
            {etiquetaPais(item)}
          </Filtro>
        ))}
      </div>
      <ul className="min-h-0 flex-1 overflow-y-auto pb-1">
        {!consulta.trim() ? (
          <li className="px-3 pt-1 pb-2 text-[11px] text-tv-muted">
            Escribe un nombre o un ticker para buscar en todo el mercado.
          </li>
        ) : null}
        {buscando ? <li className="px-3 pb-1 text-[11px] text-tv-muted">Buscando…</li> : null}
        {resultados.length === 0 ? (
          <li className="px-3 py-6 text-center text-[13px] text-tv-muted">Sin resultados</li>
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
                  className={`flex w-full items-center gap-3 px-3 py-2 text-left ${activo ? "bg-tv-hover" : ""}`}
                >
                  <LogoSimbolo ticker={simbolo.ticker} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-semibold">{simbolo.ticker}</span>
                    <span className="block truncate text-[12px] text-tv-muted">{simbolo.nombre}</span>
                  </span>
                  <span className="text-right text-[11px] leading-4 text-tv-muted">
                    <span className="block">{simbolo.mercado}</span>
                    <span className="block">Acción</span>
                  </span>
                </button>
              </li>
            );
          })
        )}
      </ul>
    </div>
  );
}

function Filtro({
  activo,
  onClick,
  children,
}: {
  activo: boolean;
  onClick: () => void;
  children: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`shrink-0 rounded-full px-2.5 py-1 text-[12px] ${
        activo ? "bg-tv-hover text-tv-text" : "text-tv-muted hover:bg-tv-hover hover:text-tv-text"
      }`}
    >
      {children}
    </button>
  );
}

function etiquetaPais(pais: Pais): string {
  if (pais === "Estados Unidos") return "EE. UU.";
  return pais;
}
