import { useEffect, useState } from "react";
import { filtrarSimbolos, normalizar, type Pais, type Simbolo, type TipoSimbolo } from "@/data/symbols";
import { buscarEnMercado } from "@/lib/market/yahoo";

export function useBusquedaSimbolos(consulta: string, pais?: Pais, tipo?: TipoSimbolo) {
  const [resultados, setResultados] = useState<Simbolo[]>(() => filtrarSimbolos(consulta, pais, tipo));
  const [buscando, setBuscando] = useState(false);

  useEffect(() => {
    const locales = filtrarSimbolos(consulta, pais, tipo);
    setResultados(locales);
    const texto = consulta.trim();
    if (texto.length < 1) {
      setBuscando(false);
      return;
    }
    const controlador = new AbortController();
    const espera = window.setTimeout(() => {
      setBuscando(true);
      void buscarEnMercado(texto, pais, controlador.signal, tipo)
        .then((remotos) => {
          if (controlador.signal.aborted) return;
          setResultados(unir(remotos, locales, texto).slice(0, 50));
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
  }, [consulta, pais, tipo]);

  return { resultados, buscando };
}

/**
 * Orden: primero lo del catálogo cuyo ticker o nombre empieza por lo escrito
 * («ibex35» → IBEX 35 antes que cualquier ETF), luego Yahoo y luego el resto del catálogo.
 */
function unir(remotos: Simbolo[], locales: Simbolo[], consulta: string): Simbolo[] {
  const texto = normalizar(consulta);
  const empieza = (simbolo: Simbolo) =>
    [simbolo.ticker, simbolo.nombre, ...(simbolo.alias ?? [])].some((campo) => normalizar(campo).startsWith(texto));
  const mapa = new Map<string, Simbolo>();
  for (const simbolo of locales) if (empieza(simbolo)) mapa.set(simbolo.ticker, simbolo);
  for (const simbolo of remotos) if (!mapa.has(simbolo.ticker)) mapa.set(simbolo.ticker, simbolo);
  for (const simbolo of locales) if (!mapa.has(simbolo.ticker)) mapa.set(simbolo.ticker, simbolo);
  return [...mapa.values()];
}
