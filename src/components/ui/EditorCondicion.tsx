import { useState } from "react";
import {
  COMPARADORES,
  OPERANDOS,
  PATRONES_VELA,
  operandoPorDefecto,
  tienePeriodo,
  type Comparador,
  type Condicion,
  type Operando,
  type PatronVela,
  type TipoOperando,
} from "@/lib/condiciones";

import { tr } from "@/i18n";

const campo = "h-8 min-w-0 rounded border border-tv-border bg-tv-panel px-1.5 text-[12px] outline-none focus:border-tv-accent";

/** Condición vacía con la que empieza el editor: RSI(14) < 30. */
export function condicionInicial(): Condicion {
  return { tipo: "comparar", a: { tipo: "rsi", periodo: 14 }, op: "menor", b: { tipo: "valor", valor: 30 } };
}

/**
 * Editor de una condición: «[indicador] [compara con] [indicador o valor]», o
 * un patrón de velas. Lo usan las alertas avanzadas y el escáner.
 */
export function EditorCondicion({ condicion, onCambiar }: { condicion: Condicion; onCambiar: (c: Condicion) => void }) {
  if (condicion.tipo === "patron") {
    return (
      <div className="flex items-center gap-1.5">
        <select
          className={`${campo} flex-1`}
          value={`patron:${condicion.patron}`}
          onChange={(e) => onCambiar(desdeSelector(e.target.value, condicion))}
        >
          <SelectorA />
        </select>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center gap-1.5">
        <select className={`${campo} flex-1`} value={condicion.a.tipo} onChange={(e) => onCambiar(desdeSelector(e.target.value, condicion))}>
          <SelectorA />
        </select>
        <Periodo operando={condicion.a} onCambiar={(a) => onCambiar({ ...condicion, a })} />
      </div>
      <div className="flex items-center gap-1.5">
        <select
          className={`${campo} w-[118px] shrink-0`}
          value={condicion.op}
          onChange={(e) => onCambiar({ ...condicion, op: e.target.value as Comparador })}
        >
          {COMPARADORES.map((item) => (
            <option key={item.id} value={item.id}>
              {item.etiqueta}
            </option>
          ))}
        </select>
        <select
          className={`${campo} flex-1`}
          value={condicion.b.tipo}
          onChange={(e) => onCambiar({ ...condicion, b: operandoPorDefecto(e.target.value as TipoOperando) })}
        >
          {OPERANDOS.map((item) => (
            <option key={item.tipo} value={item.tipo}>
              {item.etiqueta}
            </option>
          ))}
          {condicion.b.tipo === "linea" ? <option value="linea">{tr("Línea dibujada")}</option> : null}
        </select>
        <Periodo operando={condicion.b} onCambiar={(b) => onCambiar({ ...condicion, b })} />
      </div>
    </div>
  );
}

/** Opciones del primer desplegable: indicadores y, aparte, patrones de velas. */
function SelectorA() {
  return (
    <>
      <optgroup label={tr("Indicador")}>
        {OPERANDOS.filter((item) => item.tipo !== "valor").map((item) => (
          <option key={item.tipo} value={item.tipo}>
            {item.etiqueta}
          </option>
        ))}
      </optgroup>
      <optgroup label={tr("Patrón de velas")}>
        {PATRONES_VELA.map((item) => (
          <option key={item.id} value={`patron:${item.id}`}>
            {item.etiqueta}
          </option>
        ))}
      </optgroup>
    </>
  );
}

function desdeSelector(valor: string, actual: Condicion): Condicion {
  if (valor.startsWith("patron:")) return { tipo: "patron", patron: valor.slice(7) as PatronVela };
  const a = operandoPorDefecto(valor as TipoOperando);
  if (actual.tipo === "comparar") return { ...actual, a };
  return { tipo: "comparar", a, op: "mayor", b: { tipo: "valor", valor: 0 } };
}

/** Número escrito a mano: se guarda el texto para poder teclear «-», «1,» … */
function ValorFijo({ operando, onCambiar }: { operando: Extract<Operando, { tipo: "valor" }>; onCambiar: (o: Operando) => void }) {
  const [texto, setTexto] = useState(String(operando.valor).replace(".", ","));
  return (
    <input
      aria-label={tr("Valor")}
      inputMode="decimal"
      className={`${campo} w-[72px] shrink-0`}
      value={texto}
      onChange={(e) => {
        setTexto(e.target.value);
        const numero = Number(e.target.value.replace(",", "."));
        if (e.target.value.trim() && Number.isFinite(numero)) onCambiar({ ...operando, valor: numero });
      }}
    />
  );
}

/** Periodo del indicador o número del «valor fijo». */
function Periodo({ operando, onCambiar }: { operando: Operando; onCambiar: (o: Operando) => void }) {
  if (operando.tipo === "valor") return <ValorFijo operando={operando} onCambiar={onCambiar} />;
  if (!tienePeriodo(operando)) return null;
  return (
    <input
      aria-label={tr("Periodo")}
      title={tr("Periodo (número de velas)")}
      type="number"
      min={1}
      max={1000}
      className={`${campo} w-[60px] shrink-0`}
      value={operando.periodo}
      onChange={(e) => {
        const numero = Math.round(Number(e.target.value));
        if (numero >= 1 && numero <= 1000) onCambiar({ ...operando, periodo: numero });
      }}
    />
  );
}
