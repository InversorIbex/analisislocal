import { useEffect, useRef, useState } from "react";

import { IDIOMA, IDIOMAS, cambiarIdioma, tr } from "@/i18n";

/** Botón 🌐 de la barra superior para elegir el idioma de toda la app. */
export function SelectorIdioma() {
  const [abierto, setAbierto] = useState(false);
  const caja = useRef<HTMLDivElement>(null);
  const actual = IDIOMAS.find((i) => i.code === IDIOMA) ?? IDIOMAS[0];

  useEffect(() => {
    if (!abierto) return;
    const cerrar = (evento: MouseEvent) => {
      if (!caja.current?.contains(evento.target as Node)) setAbierto(false);
    };
    const tecla = (evento: KeyboardEvent) => evento.key === "Escape" && setAbierto(false);
    window.addEventListener("mousedown", cerrar);
    window.addEventListener("keydown", tecla);
    return () => {
      window.removeEventListener("mousedown", cerrar);
      window.removeEventListener("keydown", tecla);
    };
  }, [abierto]);

  return (
    <div className="relative" ref={caja}>
      <button
        type="button"
        title={tr("Idioma de la aplicación")}
        aria-label={tr("Idioma de la aplicación")}
        aria-expanded={abierto}
        onClick={() => setAbierto((a) => !a)}
        className="flex h-8 items-center gap-1.5 rounded px-2 text-[13px] text-tv-muted hover:bg-tv-hover hover:text-tv-text"
      >
        <span aria-hidden="true">🌐</span>
        {actual.code.toUpperCase().replace("PT-BR", "PT")}
      </button>
      {abierto ? (
        <div className="absolute right-0 top-full z-50 mt-1 w-56 rounded-md border border-tv-border bg-tv-panel py-1 shadow-xl">
          <div className="px-3 pb-1 pt-1.5 text-[11px] uppercase tracking-wide text-tv-muted">{tr("Idioma de la aplicación")}</div>
          {IDIOMAS.map((idioma) => (
            <button
              key={idioma.code}
              type="button"
              lang={idioma.locale}
              onClick={() => {
                setAbierto(false);
                if (idioma.code !== IDIOMA) void cambiarIdioma(idioma.code);
              }}
              className={`flex w-full items-center gap-2 px-3 py-1.5 text-left text-[13px] hover:bg-tv-hover ${
                idioma.code === IDIOMA ? "text-tv-accent" : "text-tv-text"
              }`}
            >
              <span aria-hidden="true">{idioma.bandera}</span>
              <span className="flex-1">{idioma.nombre}</span>
              {idioma.code === IDIOMA ? <span aria-hidden="true">✓</span> : null}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
