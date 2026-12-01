import type { HerramientaId } from "@/types/chart";

export type EstiloLinea = "solid" | "dashed" | "dotted";

export interface PuntoDibujo {
  time: number;
  price: number;
}

export interface EstiloDibujo {
  color: string;
  grosor: number;
  estilo: EstiloLinea;
  opacidad: number;
}

export interface Dibujo {
  id: string;
  tipo: HerramientaId;
  puntos: PuntoDibujo[];
  texto?: string;
  estilo: EstiloDibujo;
  bloqueado: boolean;
}

export const COLORES_DIBUJO = [
  "#2962ff",
  "#f23645",
  "#089981",
  "#f2a900",
  "#ab47bc",
  "#42a5f5",
  "#d1d4dc",
  "#ffffff",
] as const;
