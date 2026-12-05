import { atr } from "@/lib/chart/calcular";
import { Evaluador, type Condicion } from "@/lib/condiciones";
import type { Vela } from "@/types/market";

import { tr } from "@/i18n";

/**
 * Backtesting sin código: recorre las velas y simula una estrategia de
 * entradas y salidas por condiciones, con stop y objetivo opcionales.
 *
 * Reglas para no hacer trampas con el futuro:
 * - La señal se mira al cierre de una vela y la orden se ejecuta en la
 *   apertura de la siguiente.
 * - Stop y objetivo se comprueban con el máximo y el mínimo de cada vela; si
 *   en la misma vela se tocan los dos, se supone que saltó antes el stop.
 * - Si la apertura salta por encima del stop/objetivo, se ejecuta a la apertura.
 */

export type TipoLimite = "ninguno" | "porcentaje" | "atr";

export interface Limite {
  tipo: TipoLimite;
  valor: number;
}

export interface ConfigBacktest {
  direccion: "largo" | "corto";
  entrada: Condicion[];
  /** Condiciones de salida (opcionales: sin ellas solo salen stop, objetivo o tiempo). */
  salida: Condicion[];
  stop: Limite;
  objetivo: Limite;
  /** Cerrar tras N velas (0 = sin límite). */
  maxVelas: number;
  /** Comisión + deslizamiento en % por cada compra o venta. */
  comision: number;
}

export type MotivoSalida = "stop" | "objetivo" | "condicion" | "tiempo" | "abierta";

export interface Operacion {
  entrada: { indice: number; time: number; precio: number };
  salida: { indice: number; time: number; precio: number };
  motivo: MotivoSalida;
  /** Resultado neto en %, ya con comisiones. */
  resultado: number;
  velas: number;
}

export interface Estadisticas {
  operaciones: number;
  ganadoras: number;
  acierto: number;
  /** Rentabilidad total compuesta en %. */
  rentabilidad: number;
  /** Rentabilidad de comprar al principio y mantener, en %. */
  compraYMantener: number;
  factorBeneficio: number | null;
  maxDrawdown: number;
  mediaGanadora: number;
  mediaPerdedora: number;
  mejor: number;
  peor: number;
  /** % de velas con la posición abierta. */
  exposicion: number;
}

export interface ResultadoBacktest {
  operaciones: Operacion[];
  estadisticas: Estadisticas;
  /** Evolución del capital (100 al empezar), vela a vela. */
  capital: { time: number; valor: number }[];
  /** Evolución de comprar y mantener (100 al empezar). */
  referencia: { time: number; valor: number }[];
}

function nivel(limite: Limite, precio: number, rangoMedio: number | null, aFavor: boolean, largo: boolean): number | null {
  if (limite.tipo === "ninguno" || !(limite.valor > 0)) return null;
  const distancia = limite.tipo === "porcentaje" ? (precio * limite.valor) / 100 : rangoMedio == null ? null : rangoMedio * limite.valor;
  if (distancia === null) return null;
  // Largo: el objetivo está por encima y el stop por debajo; corto, al revés.
  return (largo ? aFavor : !aFavor) ? precio + distancia : precio - distancia;
}

export function backtest(velas: readonly Vela[], config: ConfigBacktest): ResultadoBacktest {
  const evaluador = new Evaluador(velas);
  const rangos = atr([...velas], 14);
  const largo = config.direccion === "largo";
  const coste = (config.comision / 100) * 2;
  const operaciones: Operacion[] = [];
  const capital: { time: number; valor: number }[] = [];

  let cuenta = 100;
  let abierta: { indice: number; precio: number; stop: number | null; objetivo: number | null } | null = null;
  let velasDentro = 0;
  /** Salida programada para la apertura de la vela siguiente (por condición). */
  let salirEnApertura = false;
  /** Entrada programada para la apertura de la vela siguiente. */
  let entrarEnApertura = false;

  const rendimiento = (entrada: number, salida: number) => (largo ? salida / entrada - 1 : 1 - salida / entrada);

  const cerrar = (indice: number, precio: number, motivo: MotivoSalida) => {
    if (!abierta) return;
    const resultado = (rendimiento(abierta.precio, precio) - coste) * 100;
    operaciones.push({
      entrada: { indice: abierta.indice, time: Number(velas[abierta.indice]!.time), precio: abierta.precio },
      salida: { indice, time: Number(velas[indice]!.time), precio },
      motivo,
      resultado,
      velas: indice - abierta.indice + 1,
    });
    cuenta *= 1 + resultado / 100;
    abierta = null;
  };

  for (let i = 0; i < velas.length; i += 1) {
    const vela = velas[i]!;
    // 1. Órdenes a la apertura (decididas al cierre de la vela anterior).
    if (salirEnApertura && abierta) cerrar(i, vela.open, "condicion");
    salirEnApertura = false;
    if (entrarEnApertura && !abierta) {
      const rango = rangos[i - 1] ?? null;
      abierta = {
        indice: i,
        precio: vela.open,
        stop: nivel(config.stop, vela.open, rango, false, largo),
        objetivo: nivel(config.objetivo, vela.open, rango, true, largo),
      };
      velasDentro = 0;
    }
    entrarEnApertura = false;

    // 2. Stop y objetivo dentro de la vela (primero el stop, por prudencia).
    if (abierta) {
      velasDentro += 1;
      const { stop, objetivo } = abierta;
      const tocaStop = stop !== null && (largo ? vela.low <= stop : vela.high >= stop);
      const tocaObjetivo = objetivo !== null && (largo ? vela.high >= objetivo : vela.low <= objetivo);
      if (tocaStop) {
        cerrar(i, largo ? Math.min(vela.open, stop!) : Math.max(vela.open, stop!), "stop");
      } else if (tocaObjetivo) {
        cerrar(i, largo ? Math.max(vela.open, objetivo!) : Math.min(vela.open, objetivo!), "objetivo");
      } else if (config.maxVelas > 0 && velasDentro >= config.maxVelas) {
        cerrar(i, vela.close, "tiempo");
      }
    }

    // 3. Señales al cierre: se ejecutan en la apertura de la vela siguiente.
    if (i < velas.length - 1) {
      if (abierta && config.salida.length > 0 && evaluador.cumpleTodas(config.salida, i)) salirEnApertura = true;
      else if (!abierta && evaluador.cumpleTodas(config.entrada, i)) entrarEnApertura = true;
    }

    // Capital al cierre, con la operación abierta valorada a mercado.
    const valor = abierta ? cuenta * (1 + rendimiento(abierta.precio, vela.close) - coste / 2) : cuenta;
    capital.push({ time: Number(vela.time), valor });
  }
  const ultima = velas.length - 1;
  if (abierta && ultima >= 0) cerrar(ultima, velas[ultima]!.close, "abierta");

  const primera = velas[0];
  const referencia = velas.map((vela) => ({
    time: Number(vela.time),
    valor: primera && primera.open > 0 ? (vela.close / primera.open) * 100 : 100,
  }));

  return { operaciones, estadisticas: estadisticas(operaciones, capital, velas.length, referencia), capital, referencia };
}

function estadisticas(
  operaciones: Operacion[],
  capital: { valor: number }[],
  totalVelas: number,
  referencia: { valor: number }[],
): Estadisticas {
  const ganadoras = operaciones.filter((op) => op.resultado > 0);
  const perdedoras = operaciones.filter((op) => op.resultado <= 0);
  const suma = (lista: Operacion[]) => lista.reduce((total, op) => total + op.resultado, 0);
  const brutoGanado = suma(ganadoras);
  const brutoPerdido = -suma(perdedoras);
  let pico = 100;
  let maxDrawdown = 0;
  for (const { valor } of capital) {
    pico = Math.max(pico, valor);
    maxDrawdown = Math.max(maxDrawdown, ((pico - valor) / pico) * 100);
  }
  const final = capital[capital.length - 1]?.valor ?? 100;
  const dentro = operaciones.reduce((total, op) => total + op.velas, 0);
  return {
    operaciones: operaciones.length,
    ganadoras: ganadoras.length,
    acierto: operaciones.length ? (ganadoras.length / operaciones.length) * 100 : 0,
    rentabilidad: final - 100,
    compraYMantener: (referencia[referencia.length - 1]?.valor ?? 100) - 100,
    factorBeneficio: brutoPerdido > 0 ? brutoGanado / brutoPerdido : ganadoras.length > 0 ? null : 0,
    maxDrawdown,
    mediaGanadora: ganadoras.length ? brutoGanado / ganadoras.length : 0,
    mediaPerdedora: perdedoras.length ? -brutoPerdido / perdedoras.length : 0,
    mejor: operaciones.length ? Math.max(...operaciones.map((op) => op.resultado)) : 0,
    peor: operaciones.length ? Math.min(...operaciones.map((op) => op.resultado)) : 0,
    exposicion: totalVelas ? (dentro / totalVelas) * 100 : 0,
  };
}

// ── Estrategias de ejemplo ───────────────────────────────────────────────

export interface EstrategiaEjemplo {
  id: string;
  nombre: string;
  config: ConfigBacktest;
}

const sinLimite: Limite = { tipo: "ninguno", valor: 0 };

export const ESTRATEGIAS_EJEMPLO: EstrategiaEjemplo[] = [
  {
    id: "cruce-dorado",
    nombre: tr("Cruce dorado (SMA 50 / SMA 200)"),
    config: {
      direccion: "largo",
      entrada: [{ tipo: "comparar", a: { tipo: "sma", periodo: 50 }, op: "cruzaArriba", b: { tipo: "sma", periodo: 200 } }],
      salida: [{ tipo: "comparar", a: { tipo: "sma", periodo: 50 }, op: "cruzaAbajo", b: { tipo: "sma", periodo: 200 } }],
      stop: sinLimite,
      objetivo: sinLimite,
      maxVelas: 0,
      comision: 0.1,
    },
  },
  {
    id: "rsi-rebote",
    nombre: "Rebote de RSI (entra < 30, sale > 55) con tendencia",
    config: {
      direccion: "largo",
      entrada: [
        { tipo: "comparar", a: { tipo: "rsi", periodo: 14 }, op: "cruzaArriba", b: { tipo: "valor", valor: 30 } },
        { tipo: "comparar", a: { tipo: "precio" }, op: "mayor", b: { tipo: "sma", periodo: 200 } },
      ],
      salida: [{ tipo: "comparar", a: { tipo: "rsi", periodo: 14 }, op: "mayor", b: { tipo: "valor", valor: 55 } }],
      stop: { tipo: "atr", valor: 2 },
      objetivo: sinLimite,
      maxVelas: 0,
      comision: 0.1,
    },
  },
  {
    id: "ruptura",
    nombre: tr("Ruptura del máximo de 20 velas (stop 2 ATR, objetivo 4 ATR)"),
    config: {
      direccion: "largo",
      entrada: [{ tipo: "comparar", a: { tipo: "precio" }, op: "mayor", b: { tipo: "maximo", periodo: 20 } }],
      salida: [],
      stop: { tipo: "atr", valor: 2 },
      objetivo: { tipo: "atr", valor: 4 },
      maxVelas: 0,
      comision: 0.1,
    },
  },
  {
    id: "macd",
    nombre: tr("MACD cruza su señal sobre la EMA 50"),
    config: {
      direccion: "largo",
      entrada: [
        { tipo: "comparar", a: { tipo: "macd" }, op: "cruzaArriba", b: { tipo: "macdSenal" } },
        { tipo: "comparar", a: { tipo: "precio" }, op: "mayor", b: { tipo: "ema", periodo: 50 } },
      ],
      salida: [{ tipo: "comparar", a: { tipo: "macd" }, op: "cruzaAbajo", b: { tipo: "macdSenal" } }],
      stop: { tipo: "porcentaje", valor: 5 },
      objetivo: sinLimite,
      maxVelas: 0,
      comision: 0.1,
    },
  },
];
