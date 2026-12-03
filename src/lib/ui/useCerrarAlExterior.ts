import { useEffect, type RefObject } from "react";

export function useCerrarAlExterior(
  ref: RefObject<HTMLElement | null>,
  activo: boolean,
  cerrar: () => void,
) {
  useEffect(() => {
    if (!activo) return;
    const alPulsar = (evento: MouseEvent) => {
      const destino = evento.target as Element | null;
      // Las ventanas en portal (fuera del árbol del botón) marcan su contenido con data-portal.
      if (ref.current?.contains(destino) || destino?.closest?.("[data-portal]")) return;
      cerrar();
    };
    const alTecla = (evento: KeyboardEvent) => {
      if (evento.key !== "Escape") return;
      evento.stopPropagation();
      cerrar();
    };
    document.addEventListener("mousedown", alPulsar);
    document.addEventListener("keydown", alTecla, true);
    return () => {
      document.removeEventListener("mousedown", alPulsar);
      document.removeEventListener("keydown", alTecla, true);
    };
  }, [activo, cerrar, ref]);
}
