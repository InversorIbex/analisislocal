import { useEffect, type RefObject } from "react";

export function useCerrarAlExterior(
  ref: RefObject<HTMLElement | null>,
  activo: boolean,
  cerrar: () => void,
) {
  useEffect(() => {
    if (!activo) return;
    const alPulsar = (evento: MouseEvent) => {
      if (!ref.current?.contains(evento.target as Node)) cerrar();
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
