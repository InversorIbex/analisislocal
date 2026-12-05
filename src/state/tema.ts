import { almacen } from "@/lib/almacen";
import { useSyncExternalStore } from "react";

import { tr } from "@/i18n";

export type TemaId = "oscuro" | "claro";

const CLAVE = "vistalocal.tema";

function leerTema(): TemaId {
  try {
    return almacen.getItem(CLAVE) === "claro" ? "claro" : "oscuro";
  } catch {
    return "oscuro";
  }
}

let tema: TemaId = leerTema();
const oyentes = new Set<() => void>();

function aplicar(valor: TemaId) {
  document.documentElement.dataset.tema = valor;
}

if (typeof document !== "undefined") aplicar(tema);

export function useTema(): TemaId {
  return useSyncExternalStore(
    (aviso) => {
      oyentes.add(aviso);
      return () => oyentes.delete(aviso);
    },
    () => tema,
    () => "oscuro",
  );
}

export function fijarTema(valor: TemaId) {
  tema = valor;
  aplicar(valor);
  try {
    almacen.setItem(CLAVE, valor);
  } catch {
    // El tema sigue aplicado en esta sesión.
  }
  for (const aviso of oyentes) aviso();
}

export function alternarTema() {
  fijarTema(tema === "oscuro" ? "claro" : "oscuro");
}

export type FondoId = "tema" | "marfil" | "rosa" | "melocoton" | "menta" | "salvia" | "cielo" | "lavanda" | "lila";

export interface FondoPastel {
  id: FondoId;
  nombre: string;
  fondo: string;
  borde: string;
  grid: string;
}

export const FONDOS_PASTEL: FondoPastel[] = [
  { id: "marfil", nombre: tr("Marfil"), fondo: "#f6f1e7", borde: "#e7dcc8", grid: "rgba(150, 124, 86, 0.22)" },
  { id: "rosa", nombre: tr("Rosa"), fondo: "#f8e9ef", borde: "#e8cfd9", grid: "rgba(166, 104, 128, 0.2)" },
  { id: "melocoton", nombre: tr("Melocotón"), fondo: "#fbe9df", borde: "#f0d2c2", grid: "rgba(176, 112, 78, 0.2)" },
  { id: "menta", nombre: tr("Menta"), fondo: "#e7f6ef", borde: "#cfe6da", grid: "rgba(72, 130, 104, 0.2)" },
  { id: "salvia", nombre: tr("Salvia"), fondo: "#eef2e8", borde: "#d5e0cc", grid: "rgba(96, 118, 82, 0.2)" },
  { id: "cielo", nombre: tr("Cielo"), fondo: "#e7f1fb", borde: "#cfdff0", grid: "rgba(78, 112, 156, 0.2)" },
  { id: "lavanda", nombre: tr("Lavanda"), fondo: "#eee9f8", borde: "#ddd4f0", grid: "rgba(112, 96, 156, 0.2)" },
  { id: "lila", nombre: tr("Lila"), fondo: "#f6eaf6", borde: "#e6d4e8", grid: "rgba(140, 96, 140, 0.2)" },
];

const CLAVE_FONDO = "vistalocal.fondo";

function leerFondo(): FondoId {
  try {
    const guardado = almacen.getItem(CLAVE_FONDO);
    return FONDOS_PASTEL.some((item) => item.id === guardado) ? (guardado as FondoId) : "tema";
  } catch {
    return "tema";
  }
}

let fondo: FondoId = leerFondo();
const oyentesFondo = new Set<() => void>();

export function useFondo(): FondoId {
  return useSyncExternalStore(
    (aviso) => {
      oyentesFondo.add(aviso);
      return () => oyentesFondo.delete(aviso);
    },
    () => fondo,
    () => "tema",
  );
}

export function fijarFondo(valor: FondoId) {
  fondo = valor;
  try {
    almacen.setItem(CLAVE_FONDO, valor);
  } catch {
    // El fondo sigue aplicado en esta sesión.
  }
  for (const aviso of oyentesFondo) aviso();
}

export interface ColoresTema {
  fondo: string;
  texto: string;
  borde: string;
  grid: string;
  cruz: string;
  etiqueta: string;
  separadorHover: string;
}

export function coloresGrafico(valor: TemaId, fondoElegido: FondoId = "tema"): ColoresTema {
  const base = coloresTema(valor);
  const pastel = FONDOS_PASTEL.find((item) => item.id === fondoElegido);
  if (!pastel) return base;
  return {
    fondo: pastel.fondo,
    texto: "#243044",
    borde: pastel.borde,
    grid: pastel.grid,
    cruz: "#7d8494",
    etiqueta: "#243044",
    separadorHover: "rgba(36, 48, 68, 0.16)",
  };
}

export function coloresTema(valor: TemaId): ColoresTema {
  if (valor === "claro") {
    return {
      fondo: "#ffffff",
      texto: "#131722",
      borde: "#e0e3eb",
      grid: "rgba(224, 227, 235, 0.95)",
      cruz: "#9598a1",
      etiqueta: "#131722",
      separadorHover: "rgba(19, 23, 34, 0.12)",
    };
  }
  return {
    fondo: "#131722",
    texto: "#d1d4dc",
    borde: "#2a2e39",
    grid: "rgba(42, 46, 57, 0.7)",
    cruz: "#758696",
    etiqueta: "#363a45",
    separadorHover: "rgba(178, 181, 189, 0.2)",
  };
}
