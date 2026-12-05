import { useSyncExternalStore } from "react";

import { tr } from "@/i18n";

export interface EstadoCarga {
  fase: "inicial" | "cargando" | "listo" | "error" | "sin-conexion";
  texto: string;
}

const INICIAL: EstadoCarga = { fase: "inicial", texto: tr("Yahoo Finance") };
let carga: EstadoCarga = INICIAL;
const oyentes = new Set<() => void>();

export function useCarga(): EstadoCarga {
  return useSyncExternalStore(
    (aviso) => {
      oyentes.add(aviso);
      return () => oyentes.delete(aviso);
    },
    () => carga,
    () => INICIAL,
  );
}

export function publicarCarga(siguiente: EstadoCarga) {
  if (carga.fase === siguiente.fase && carga.texto === siguiente.texto) return;
  carga = siguiente;
  for (const aviso of oyentes) aviso();
}
