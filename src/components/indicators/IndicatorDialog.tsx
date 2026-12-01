import { useEffect, useMemo, useRef, useState } from "react";
import {
  CATEGORIAS,
  guardarFavoritos,
  INDICADORES,
  leerFavoritos,
  type CategoriaIndicador,
} from "@/data/indicators";
import { IconoBuscar, IconoCerrar, IconoEstrella } from "@/components/icons/Icons";
import { useChartSession } from "@/state/chartSession";

export function IndicatorDialog({ onCerrar }: { onCerrar: () => void }) {
  const entradaRef = useRef<HTMLInputElement>(null);
  const [consulta, setConsulta] = useState("");
  const [categoria, setCategoria] = useState<CategoriaIndicador | "favoritos">("favoritos");
  const [favoritos, setFavoritos] = useState<string[]>(() => leerFavoritos());
  const { estado, alternarIndicador } = useChartSession();

  useEffect(() => {
    entradaRef.current?.focus();
  }, []);

  useEffect(() => {
    const alTecla = (evento: KeyboardEvent) => {
      if (evento.key !== "Escape") return;
      evento.stopPropagation();
      onCerrar();
    };
    document.addEventListener("keydown", alTecla, true);
    return () => document.removeEventListener("keydown", alTecla, true);
  }, [onCerrar]);

  const lista = useMemo(() => {
    const texto = consulta.trim().toLowerCase();
    if (texto) {
      return INDICADORES.filter(
        (indicador) =>
          indicador.nombre.toLowerCase().includes(texto) ||
          indicador.descripcion.toLowerCase().includes(texto),
      );
    }
    if (categoria === "favoritos") return INDICADORES.filter((indicador) => favoritos.includes(indicador.id));
    return INDICADORES.filter((indicador) => indicador.categoria === categoria);
  }, [categoria, consulta, favoritos]);

  const alternarFavorito = (id: string) => {
    setFavoritos((actual) => {
      const siguiente = actual.includes(id) ? actual.filter((item) => item !== id) : [...actual, id];
      guardarFavoritos(siguiente);
      return siguiente;
    });
  };

  const activo = (id: string) => id === "volume" || estado.indicadores.some((item) => item.tipo === id);
  const nombresActivos = INDICADORES.filter((indicador) => indicador.id !== "volume" && activo(indicador.id)).map(
    (indicador) => indicador.nombre,
  );

  return (
    <div
      data-popup
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/55 pt-[8vh]"
      onMouseDown={onCerrar}
    >
      <div
        role="dialog"
        aria-label="Indicadores"
        onMouseDown={(evento) => evento.stopPropagation()}
        className="flex h-[540px] w-[min(860px,calc(100%-32px))] flex-col overflow-hidden rounded-lg border border-tv-border bg-tv-panel shadow-2xl shadow-black/60"
      >
        <header className="flex h-11 shrink-0 items-center justify-between border-b border-tv-border px-4">
          <span className="text-[15px] font-semibold">Indicadores</span>
          <button
            type="button"
            aria-label="Cerrar"
            onClick={onCerrar}
            className="flex h-7 w-7 items-center justify-center rounded text-tv-muted hover:bg-tv-hover hover:text-tv-text"
          >
            <IconoCerrar />
          </button>
        </header>
        <div className="flex min-h-0 flex-1">
          <nav className="w-[210px] shrink-0 border-r border-tv-border py-2">
            {CATEGORIAS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setCategoria(item.id);
                  setConsulta("");
                }}
                className={`flex h-8 w-full items-center px-4 text-left text-[13px] ${
                  !consulta && categoria === item.id
                    ? "bg-tv-hover text-tv-text"
                    : "text-tv-muted hover:bg-tv-hover hover:text-tv-text"
                }`}
              >
                {item.etiqueta}
              </button>
            ))}
          </nav>
          <section className="flex min-w-0 flex-1 flex-col">
            <div className="relative border-b border-tv-border p-3">
              <span className="pointer-events-none absolute top-1/2 left-6 -translate-y-1/2 text-tv-muted">
                <IconoBuscar />
              </span>
              <input
                ref={entradaRef}
                value={consulta}
                onChange={(evento) => setConsulta(evento.target.value)}
                placeholder="Buscar indicador"
                spellCheck={false}
                className="h-9 w-full rounded bg-tv-bg pr-3 pl-9 text-[13px] outline-none placeholder:text-tv-muted focus:ring-1 focus:ring-tv-accent"
              />
            </div>
            <ul className="min-h-0 flex-1 overflow-y-auto py-1">
              {lista.length === 0 ? (
                <li className="px-4 py-8 text-center text-[13px] text-tv-muted">
                  {categoria === "favoritos" && !consulta
                    ? "Todavía no hay favoritos. Marca la estrella de un indicador."
                    : "Sin resultados"}
                </li>
              ) : (
                lista.map((indicador) => {
                  const marcado = activo(indicador.id);
                  const favorito = favoritos.includes(indicador.id);
                  return (
                    <li key={indicador.id}>
                      <div
                        className={`flex items-center gap-3 px-4 py-2.5 ${marcado ? "bg-tv-hover" : "hover:bg-tv-hover"}`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            if (indicador.id !== "volume") alternarIndicador(indicador.id);
                          }}
                          className="min-w-0 flex-1 text-left"
                        >
                          <span className="block text-[13px]">{indicador.nombre}</span>
                          <span className="block text-[12px] text-tv-muted">
                            {indicador.id === "volume" ? "Siempre visible en su propio panel." : indicador.descripcion}
                          </span>
                        </button>
                        <button
                          type="button"
                          aria-label={favorito ? "Quitar de favoritos" : "Añadir a favoritos"}
                          onClick={() => alternarFavorito(indicador.id)}
                          className={`flex h-7 w-7 items-center justify-center rounded ${
                            favorito ? "text-[#f2a900]" : "text-tv-muted hover:text-tv-text"
                          }`}
                        >
                          <IconoEstrella llena={favorito} />
                        </button>
                      </div>
                    </li>
                  );
                })
              )}
            </ul>
          </section>
        </div>
        <footer className="shrink-0 border-t border-tv-border px-4 py-2 text-[12px] text-tv-muted">
          {nombresActivos.length > 0
            ? `En el gráfico: ${nombresActivos.join(", ")}. Pulsa de nuevo para quitarlo.`
            : "Pulsa un indicador para dibujarlo. El volumen permanece siempre visible."}
        </footer>
      </div>
    </div>
  );
}
