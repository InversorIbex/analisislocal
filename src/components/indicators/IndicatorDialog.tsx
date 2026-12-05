import { useEffect, useMemo, useRef, useState } from "react";
import {
  CATEGORIAS,
  crearIndicador,
  guardarFavoritos,
  INDICADORES,
  leerFavoritos,
  NUEVOS,
  type CategoriaIndicador,
} from "@/data/indicators";
import { IconoBuscar, IconoCerrar, IconoEstrella } from "@/components/icons/Icons";
import { useChartSession } from "@/state/chartSession";
import { borrarPlantilla, guardarPlantilla, indicadoresDe, usePlantillas } from "@/state/plantillas";
import { nombreCortoIndicador, resumenIndicador } from "@/data/indicators";

import { LOCALE, tr } from "@/i18n";

export function IndicatorDialog({ onCerrar }: { onCerrar: () => void }) {
  const entradaRef = useRef<HTMLInputElement>(null);
  const [consulta, setConsulta] = useState("");
  const [categoria, setCategoria] = useState<CategoriaIndicador | "favoritos" | "todos" | "plantillas">("favoritos");
  const [favoritos, setFavoritos] = useState<string[]>(() => leerFavoritos());
  const { estado, abrirAjustes, cambiar } = useChartSession();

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
    const porNombre = (lista: typeof INDICADORES) => [...lista].sort((a, b) => a.nombre.localeCompare(b.nombre, LOCALE));
    if (texto) {
      return porNombre(
        INDICADORES.filter(
          (indicador) =>
            indicador.nombre.toLowerCase().includes(texto) ||
            indicador.descripcion.toLowerCase().includes(texto),
        ),
      );
    }
    if (categoria === "favoritos") return INDICADORES.filter((indicador) => favoritos.includes(indicador.id));
    if (categoria === "plantillas") return [];
    if (categoria === "todos") return porNombre(INDICADORES);
    return porNombre(INDICADORES.filter((indicador) => indicador.categoria === categoria));
  }, [categoria, consulta, favoritos]);

  const alternarFavorito = (id: string) => {
    setFavoritos((actual) => {
      const siguiente = actual.includes(id) ? actual.filter((item) => item !== id) : [...actual, id];
      guardarFavoritos(siguiente);
      return siguiente;
    });
  };

  const cuantos = (id: string) => estado.indicadores.filter((item) => item.tipo === id).length;
  const activo = (id: string) => id === "volume" || cuantos(id) > 0;

  const elegir = (id: string) => {
    if (id === "volume") return;
    onCerrar();
    abrirAjustes({ modo: "nuevo", indicador: crearIndicador(id) });
  };

  return (
    <div
      data-popup
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/55 pt-[8vh]"
      onMouseDown={onCerrar}
    >
      <div
        role="dialog"
        aria-label={tr("Indicadores")}
        onMouseDown={(evento) => evento.stopPropagation()}
        className="flex h-[540px] w-[min(860px,calc(100%-32px))] flex-col overflow-hidden rounded-lg border border-tv-border bg-tv-panel shadow-2xl shadow-black/60"
      >
        <header className="flex h-11 shrink-0 items-center justify-between border-b border-tv-border px-4">
          <span className="text-[15px] font-semibold">{tr("Indicadores")}</span>
          <button
            type="button"
            aria-label={tr("Cerrar")}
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
                <span className="flex-1">{item.etiqueta}</span>
                {item.id !== "favoritos" && item.id !== "todos" && INDICADORES.some((i) => i.categoria === item.id && NUEVOS.has(i.id)) ? (
                  <span className="h-1.5 w-1.5 rounded-full bg-tv-accent" title={tr("Hay indicadores nuevos")} />
                ) : null}
              </button>
            ))}
            <div className="mx-4 my-2 h-px bg-tv-border" />
            <button
              type="button"
              onClick={() => {
                setCategoria("plantillas");
                setConsulta("");
              }}
              className={`flex h-8 w-full items-center px-4 text-left text-[13px] ${
                !consulta && categoria === "plantillas" ? "bg-tv-hover text-tv-text" : "text-tv-muted hover:bg-tv-hover hover:text-tv-text"
              }`}
            >
              {tr("Plantillas")}
            </button>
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
                placeholder={tr("Buscar indicador")}
                spellCheck={false}
                className="h-9 w-full rounded bg-tv-bg pr-3 pl-9 text-[13px] outline-none placeholder:text-tv-muted focus:ring-1 focus:ring-tv-accent"
              />
            </div>
            {categoria === "plantillas" && !consulta ? (
              <Plantillas
                onAplicar={(indicadores, sustituir) => {
                  cambiar({ indicadores: sustituir ? indicadores : [...estado.indicadores, ...indicadores] });
                  onCerrar();
                }}
              />
            ) : (
            <ul className="min-h-0 flex-1 overflow-y-auto py-1">
              {lista.length === 0 ? (
                <li className="px-4 py-8 text-center text-[13px] text-tv-muted">
                  {categoria === "favoritos" && !consulta
                    ? tr("Todavía no hay favoritos. Marca la estrella de un indicador.")
                    : tr("Sin resultados")}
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
                            elegir(indicador.id);
                          }}
                          className="min-w-0 flex-1 text-left"
                        >
                          <span className="flex items-center gap-2 text-[13px]">
                            {indicador.nombre}
                            {NUEVOS.has(indicador.id) ? (
                              <span className="rounded bg-[#089981]/20 px-1.5 text-[11px] text-[#089981]">{tr("Nuevo")}</span>
                            ) : null}
                            {indicador.id !== "volume" && cuantos(indicador.id) > 0 ? (
                              <span className="rounded bg-tv-accent/20 px-1.5 text-[11px] text-tv-accent">
                                {tr("en el gráfico")}{cuantos(indicador.id) > 1 ? ` ×${cuantos(indicador.id)}` : ""}
                              </span>
                            ) : null}
                          </span>
                          <span className="block text-[12px] text-tv-muted">
                            {indicador.id === "volume" ? tr("Siempre visible en su propio panel.") : indicador.descripcion}
                          </span>
                        </button>
                        <button
                          type="button"
                          aria-label={favorito ? tr("Quitar de favoritos") : tr("Añadir a favoritos")}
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
            )}
          </section>
        </div>
        <footer className="shrink-0 border-t border-tv-border px-4 py-2 text-[12px] text-tv-muted">
          {tr("Pulsa un indicador para elegir sus valores (p. ej. una media de 50 o 200 sesiones) y añadirlo. Puedes repetir el mismo indicador con valores distintos. Para cambiarlo después, pulsa su nombre en la leyenda del gráfico.")}
        </footer>
      </div>
    </div>
  );
}

/** Guardar los indicadores actuales como plantilla y aplicar las guardadas. */
function Plantillas({ onAplicar }: { onAplicar: (indicadores: ReturnType<typeof indicadoresDe>, sustituir: boolean) => void }) {
  const { estado } = useChartSession();
  const plantillas = usePlantillas();
  const [nombre, setNombre] = useState("");
  const boton = "rounded border border-tv-border px-2 py-1 text-[12px] hover:bg-tv-hover disabled:opacity-40";
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <form
        className="flex items-center gap-2 border-b border-tv-border p-3"
        onSubmit={(evento) => {
          evento.preventDefault();
          guardarPlantilla(nombre, estado.indicadores);
          setNombre("");
        }}
      >
        <input
          value={nombre}
          onChange={(evento) => setNombre(evento.target.value)}
          onKeyDown={(evento) => evento.stopPropagation()}
          placeholder={tr("Nombre, p. ej. «Mi set de swing»")}
          className="h-8 min-w-0 flex-1 rounded bg-tv-bg px-2 text-[13px] outline-none placeholder:text-tv-muted focus:ring-1 focus:ring-tv-accent"
        />
        <button
          type="submit"
          disabled={!nombre.trim() || estado.indicadores.length === 0}
          className="rounded bg-tv-accent px-3 py-1.5 text-[12px] font-medium text-white disabled:opacity-40"
        >
          {tr("Guardar los {0} actuales", estado.indicadores.length)}
        </button>
      </form>
      <ul className="min-h-0 flex-1 overflow-y-auto py-1">
        {plantillas.length === 0 ? (
          <li className="px-4 py-8 text-center text-[13px] text-tv-muted">
            {tr("Aún no tienes plantillas. Pon los indicadores que uses juntos y guárdalos aquí con un nombre.")}
          </li>
        ) : null}
        {plantillas.map((plantilla) => (
          <li key={plantilla.id} className="flex items-center gap-3 px-4 py-2.5 hover:bg-tv-hover">
            <div className="min-w-0 flex-1">
              <p className="text-[13px]">{plantilla.nombre}</p>
              <p className="truncate text-[12px] text-tv-muted">
                {plantilla.indicadores.map((item) => `${nombreCortoIndicador(item.tipo)} ${resumenIndicador(item)}`.trim()).join(" · ")}
              </p>
            </div>
            <button type="button" className={boton} onClick={() => onAplicar(indicadoresDe(plantilla), true)} title={tr("Sustituye los indicadores del gráfico")}>
              {tr("Aplicar")}
            </button>
            <button type="button" className={boton} onClick={() => onAplicar(indicadoresDe(plantilla), false)} title={tr("Los añade a los que ya tienes")}>
              {tr("Añadir")}
            </button>
            <button type="button" aria-label={tr("Borrar {0}", plantilla.nombre)} className="text-tv-muted hover:text-tv-down" onClick={() => borrarPlantilla(plantilla.id)}>
              <IconoCerrar size={14} />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
