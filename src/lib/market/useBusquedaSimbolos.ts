import { useEffect, useState } from "react";
import { filtrarSimbolos, type Pais, type Simbolo } from "@/data/symbols";
import { buscarEnMercado } from "@/lib/market/yahoo";

export function useBusquedaSimbolos(consulta: string, pais?: Pais) {
  const [resultados, setResultados] = useState<Simbolo[]>(() => filtrarSimbolos(consulta, pais));
  const [buscando, setBuscando] = useState(false);

  useEffect(() => {
    const locales = filtrarSimbolos(consulta, pais);
    setResultados(locales);
    const texto = consulta.trim();
    if (texto.length < 1) {
      setBuscando(false);
      return;
    }
    const controlador = new AbortController();
    const espera = window.setTimeout(() => {
      setBuscando(true);
      void buscarEnMercado(texto, pais, controlador.signal)
        .then((remotos) => {
          if (controlador.signal.aborted) return;
          setResultados(unir(remotos, locales).slice(0, 50));
        })
        .catch(() => {
          if (controlador.signal.aborted) return;
          setResultados(locales);
        })
        .finally(() => {
          if (!controlador.signal.aborted) setBuscando(false);
        });
    }, 280);
    return () => {
      window.clearTimeout(espera);
      controlador.abort();
    };
  }, [consulta, pais]);

  return { resultados, buscando };
}

function unir(remotos: Simbolo[], locales: Simbolo[]): Simbolo[] {
  const mapa = new Map<string, Simbolo>();
  for (const simbolo of remotos) mapa.set(simbolo.ticker, simbolo);
  for (const simbolo of locales) if (!mapa.has(simbolo.ticker)) mapa.set(simbolo.ticker, simbolo);
  return [...mapa.values()];
}
