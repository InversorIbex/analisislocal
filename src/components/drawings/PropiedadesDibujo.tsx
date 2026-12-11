import { useEffect, useState } from "react";
import { IconoCerrar } from "@/components/icons/Icons";
import { PaletaColores } from "@/components/ui/PaletaColores";
import { nombreHerramienta } from "@/data/tools";
import { formatoFecha } from "@/lib/chart/format";
import { CON_FLECHAS, esIcono, tieneFlechaFin, nivelesEditables, PATRONES, TAM_ICONO, TAMANOS_ICONO, tieneNiveles } from "@/lib/drawings/geometry";
import { borrarPredeterminado, guardarPredeterminado, predeterminado } from "@/lib/drawings/predeterminados";
import { useChartSession } from "@/state/chartSession";
import type { HerramientaId } from "@/types/chart";
import type { Dibujo, EstiloLinea, NivelDibujo } from "@/types/drawing";

import { tr } from "@/i18n";

type Pestana = "estilo" | "texto" | "niveles" | "coordenadas";

const LINEALES = new Set<HerramientaId>(["trendline", "info-line", "trend-angle"]);
const CON_RELLENO = new Set<HerramientaId>([
  "rectangle",
  "ellipse",
  "circle",
  "triangle",
  "rotated-rectangle",
  "polyline",
  "arc",
  "channel",
  "flat-top-bottom",
  "disjoint-channel",
  "regression",
  "gann-box",
  "date-price-range",
  "note",
  "callout",
  "xabcd",
  "cypher",
  "head-shoulders",
]);
const CON_TEXTO = new Set<HerramientaId>(["text", "note", "callout"]);
const EXTENSIBLES = new Set<HerramientaId>([...LINEALES, "rectangle", "fib-retracement", "fib-extension"]);

const TRAZOS: { id: EstiloLinea; etiqueta: string }[] = [
  { id: "solid", etiqueta: tr("Continua") },
  { id: "dashed", etiqueta: tr("Discontinua") },
  { id: "dotted", etiqueta: tr("Punteada") },
];

/**
 * Ventana «Propiedades» de un dibujo, como la de TradingView: estilo, relleno,
 * prolongar la línea, etiquetas de precio, texto, niveles de Fibonacci y
 * coordenadas exactas. Los cambios se aplican al pulsar «Aceptar».
 */
export function PropiedadesDibujo({ id, temporalidad, onCerrar }: { id: string; temporalidad: Parameters<typeof formatoFecha>[1]; onCerrar: () => void }) {
  const { estado, actualizarDibujo } = useChartSession();
  const original = estado.dibujos.find((dibujo) => dibujo.id === id);
  const [borrador, setBorrador] = useState<Dibujo | null>(original ?? null);
  const [pestana, setPestana] = useState<Pestana>("estilo");
  const [aviso, setAviso] = useState<string | null>(null);

  useEffect(() => {
    const alTecla = (evento: KeyboardEvent) => {
      if (evento.key !== "Escape") return;
      evento.stopPropagation();
      onCerrar();
    };
    document.addEventListener("keydown", alTecla, true);
    return () => document.removeEventListener("keydown", alTecla, true);
  }, [onCerrar]);

  if (!original || !borrador) return null;
  const tipo = borrador.tipo;
  const cambiar = (parcial: Partial<Dibujo>) => setBorrador((actual) => (actual ? { ...actual, ...parcial } : actual));
  const cambiarEstilo = (parcial: Partial<Dibujo["estilo"]>) => cambiar({ estilo: { ...borrador.estilo, ...parcial } });
  const niveles = nivelesEditables(borrador);
  const fijarNiveles = (lista: NivelDibujo[]) => cambiar({ niveles: lista });

  const pestanas: { id: Pestana; etiqueta: string }[] = [
    { id: "estilo", etiqueta: tr("Estilo") },
    ...(CON_TEXTO.has(tipo) ? [{ id: "texto" as const, etiqueta: tr("Texto") }] : []),
    ...(tieneNiveles(tipo) ? [{ id: "niveles" as const, etiqueta: tr("Niveles") }] : []),
    { id: "coordenadas", etiqueta: tr("Coordenadas") },
  ];

  const aceptar = () => {
    const { id: _id, ...resto } = borrador;
    actualizarDibujo(id, resto);
    onCerrar();
  };

  return (
    <div data-popup className="fixed inset-0 z-[60] flex items-start justify-center bg-black/55 pt-[8vh]" onMouseDown={onCerrar}>
      <form
        role="dialog"
        aria-label={tr("Propiedades de {0}", nombreHerramienta(tipo))}
        onMouseDown={(evento) => evento.stopPropagation()}
        onSubmit={(evento) => {
          evento.preventDefault();
          aceptar();
        }}
        className="flex max-h-[84vh] w-[min(460px,calc(100%-32px))] flex-col overflow-hidden rounded-lg border border-tv-border bg-tv-panel shadow-2xl shadow-black/60"
      >
        <header className="flex h-12 shrink-0 items-center justify-between px-5">
          <span className="truncate text-[16px] font-semibold">{nombreHerramienta(tipo)}</span>
          <button type="button" aria-label={tr("Cerrar")} onClick={onCerrar} className="flex h-7 w-7 items-center justify-center rounded text-tv-muted hover:bg-tv-hover hover:text-tv-text">
            <IconoCerrar />
          </button>
        </header>
        <nav className="flex shrink-0 gap-5 border-b border-tv-border px-5 text-[13px]">
          {pestanas.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setPestana(item.id)}
              className={`-mb-px border-b-2 py-2 ${pestana === item.id ? "border-tv-text text-tv-text" : "border-transparent text-tv-muted hover:text-tv-text"}`}
            >
              {item.etiqueta}
            </button>
          ))}
        </nav>

        <div className="min-h-[220px] flex-1 overflow-y-auto px-5 py-4 text-[13px]">
          {pestana === "estilo" ? (
            <div className="flex flex-col gap-3">
              {esIcono(tipo) ? (
                <>
                  <Casilla
                    etiqueta={tr("Colores originales del emoji")}
                    valor={!borrador.iconoColor}
                    onCambiar={(v) => cambiar({ iconoColor: !v })}
                  />
                  <Fila etiqueta={tr("Color")}>
                    <SelectorColor
                      valor={borrador.estilo.color}
                      onCambiar={(color) => cambiar({ iconoColor: true, estilo: { ...borrador.estilo, color } })}
                    />
                  </Fila>
                  <Fila etiqueta={tr("Etiqueta")}>
                    <input
                      value={borrador.texto ?? ""}
                      maxLength={40}
                      placeholder={tr("Entrada, stop, objetivo…")}
                      onChange={(e) => cambiar({ texto: e.target.value })}
                      onKeyDown={(e) => e.stopPropagation()}
                      className={claseSelect + " px-2"}
                    />
                  </Fila>
                  <Fila etiqueta={tr("Tamaño")}>
                    <select value={borrador.tamIcono ?? TAM_ICONO} onChange={(e) => cambiar({ tamIcono: Number(e.target.value) })} className={claseSelect}>
                      {TAMANOS_ICONO.map((t) => (
                        <option key={t} value={t}>
                          {t} px
                        </option>
                      ))}
                    </select>
                  </Fila>
                </>
              ) : (
                <Fila etiqueta={tr("Color")}>
                  <SelectorColor valor={borrador.estilo.color} onCambiar={(color) => cambiarEstilo({ color })} />
                </Fila>
              )}
              {!esIcono(tipo) && (PATRONES[tipo] || !CON_TEXTO.has(tipo) || tipo === "callout") ? (
                <>
                  <Fila etiqueta={tr("Grosor")}>
                    <select value={borrador.estilo.grosor} onChange={(e) => cambiarEstilo({ grosor: Number(e.target.value) })} className={claseSelect}>
                      {[1, 2, 3, 4].map((g) => (
                        <option key={g} value={g}>
                          {g} px
                        </option>
                      ))}
                    </select>
                  </Fila>
                  <Fila etiqueta={tr("Trazo")}>
                    <select value={borrador.estilo.estilo} onChange={(e) => cambiarEstilo({ estilo: e.target.value as EstiloLinea })} className={claseSelect}>
                      {TRAZOS.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.etiqueta}
                        </option>
                      ))}
                    </select>
                  </Fila>
                </>
              ) : null}
              <Fila etiqueta={tr("Opacidad ({0} %)", borrador.estilo.opacidad)}>
                <input
                  type="range"
                  min={10}
                  max={100}
                  value={borrador.estilo.opacidad}
                  onChange={(e) => cambiarEstilo({ opacidad: Number(e.target.value) })}
                  className="w-full accent-tv-accent"
                />
              </Fila>
              {CON_RELLENO.has(tipo) ? (
                <Fila
                  etiqueta={
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        className="accent-tv-accent"
                        checked={borrador.relleno?.opacidad !== 0}
                        onChange={(e) =>
                          cambiar({
                            relleno: e.target.checked
                              ? { color: borrador.relleno?.color ?? borrador.estilo.color, opacidad: 15 }
                              : { color: borrador.relleno?.color ?? borrador.estilo.color, opacidad: 0 },
                          })
                        }
                      />
                      {tr("Relleno")}
                    </label>
                  }
                >
                  <div className="flex items-center gap-2">
                    <SelectorColor
                      valor={borrador.relleno?.color ?? borrador.estilo.color}
                      onCambiar={(color) => cambiar({ relleno: { color, opacidad: borrador.relleno?.opacidad || 15 } })}
                    />
                    <input
                      type="range"
                      min={0}
                      max={100}
                      title={tr("Opacidad del relleno")}
                      value={borrador.relleno?.opacidad ?? 12}
                      onChange={(e) =>
                        cambiar({ relleno: { color: borrador.relleno?.color ?? borrador.estilo.color, opacidad: Number(e.target.value) } })
                      }
                      className="flex-1 accent-tv-accent"
                    />
                  </div>
                </Fila>
              ) : null}
              {EXTENSIBLES.has(tipo) ? (
                <>
                  <Casilla
                    etiqueta={tr("Prolongar a la izquierda")}
                    valor={!!borrador.extenderIzquierda}
                    onCambiar={(v) => cambiar({ extenderIzquierda: v })}
                  />
                  <Casilla
                    etiqueta={tr("Prolongar a la derecha")}
                    valor={tipo.startsWith("fib-") ? borrador.extenderDerecha !== false : !!borrador.extenderDerecha}
                    onCambiar={(v) => cambiar({ extenderDerecha: v })}
                  />
                </>
              ) : null}
              {CON_FLECHAS.has(tipo) ? (
                <>
                  <Casilla etiqueta={tr("Flecha en el inicio")} valor={!!borrador.flechaInicio} onCambiar={(v) => cambiar({ flechaInicio: v })} />
                  <Casilla etiqueta={tr("Flecha en el final")} valor={tieneFlechaFin(borrador)} onCambiar={(v) => cambiar({ flechaFin: v })} />
                  {borrador.flechaInicio || tieneFlechaFin(borrador) ? (
                    <Fila etiqueta={tr("Punta de flecha")}>
                      <select
                        value={borrador.flechaEstilo ?? "rellena"}
                        onChange={(e) => cambiar({ flechaEstilo: e.target.value as "rellena" | "abierta" })}
                        className={claseSelect}
                      >
                        <option value="rellena">{tr("Rellena")} ▶</option>
                        <option value="abierta">{tr("Abierta")} ＞</option>
                      </select>
                    </Fila>
                  ) : null}
                </>
              ) : null}
              {LINEALES.has(tipo) || tipo === "rectangle" ? (
                <Casilla etiqueta={tr("Mostrar precios")} valor={!!borrador.mostrarPrecios} onCambiar={(v) => cambiar({ mostrarPrecios: v })} />
              ) : null}
              {tipo === "trendline" || tipo === "trend-angle" ? (
                <Casilla
                  etiqueta={tr("Mostrar estadísticas (variación, %, velas, ángulo)")}
                  valor={!!borrador.mostrarInfo}
                  onCambiar={(v) => cambiar({ mostrarInfo: v })}
                />
              ) : null}
            </div>
          ) : null}

          {pestana === "texto" ? (
            <div className="flex flex-col gap-3">
              <textarea
                autoFocus
                rows={4}
                value={borrador.texto ?? ""}
                onChange={(e) => cambiar({ texto: e.target.value })}
                onKeyDown={(e) => e.stopPropagation()}
                className="w-full rounded border border-tv-border bg-tv-bg px-2 py-1.5 outline-none focus:border-tv-accent"
              />
              <Fila etiqueta={tr("Tamaño de letra")}>
                <select value={borrador.tamTexto ?? 12} onChange={(e) => cambiar({ tamTexto: Number(e.target.value) })} className={claseSelect}>
                  {[10, 11, 12, 14, 16, 20, 24, 28, 32].map((t) => (
                    <option key={t} value={t}>
                      {t} px
                    </option>
                  ))}
                </select>
              </Fila>
            </div>
          ) : null}

          {pestana === "niveles" ? (
            <div className="flex flex-col gap-1.5">
              {niveles.map((nivel, indice) => (
                <div key={indice} className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    className="accent-tv-accent"
                    checked={nivel.visible}
                    onChange={(e) => fijarNiveles(niveles.map((n, i) => (i === indice ? { ...n, visible: e.target.checked } : n)))}
                  />
                  <input
                    inputMode="decimal"
                    defaultValue={String(nivel.valor)}
                    onBlur={(e) => {
                      const valor = Number(e.target.value.replace(",", "."));
                      if (Number.isFinite(valor)) fijarNiveles(niveles.map((n, i) => (i === indice ? { ...n, valor } : n)));
                    }}
                    onKeyDown={(e) => e.stopPropagation()}
                    className="h-7 w-24 rounded border border-tv-border bg-tv-bg px-2 text-right tabular-nums outline-none focus:border-tv-accent"
                  />
                  <SelectorColor
                    valor={nivel.color ?? borrador.estilo.color}
                    onCambiar={(color) => fijarNiveles(niveles.map((n, i) => (i === indice ? { ...n, color } : n)))}
                  />
                  <button
                    type="button"
                    aria-label={tr("Quitar nivel")}
                    className="ml-auto text-tv-muted hover:text-tv-down"
                    onClick={() => fijarNiveles(niveles.filter((_, i) => i !== indice))}
                  >
                    <IconoCerrar size={14} />
                  </button>
                </div>
              ))}
              <div className="mt-2 flex gap-2">
                <button
                  type="button"
                  className="rounded border border-tv-border px-2 py-1 hover:bg-tv-hover"
                  onClick={() => fijarNiveles([...niveles, { valor: (niveles[niveles.length - 1]?.valor ?? 1) + 0.5, visible: true }])}
                >
                  {tr("Añadir nivel")}
                </button>
                <button type="button" className="rounded px-2 py-1 text-tv-muted hover:bg-tv-hover" onClick={() => cambiar({ niveles: undefined })}>
                  {tr("Niveles por defecto")}
                </button>
              </div>
            </div>
          ) : null}

          {pestana === "coordenadas" ? (
            <div className="flex flex-col gap-2">
              <p className="text-[12px] text-tv-muted">{tr("Escribe el precio exacto de cada punto.")}</p>
              {borrador.puntos.map((punto, indice) => (
                <div key={indice} className="grid grid-cols-[1fr_120px] items-center gap-3">
                  <span>
                    {tr("Punto")}{" "} {indice + 1}
                    <span className="ml-2 text-[12px] text-tv-muted">{formatoFecha(punto.time, temporalidad)}</span>
                  </span>
                  <input
                    inputMode="decimal"
                    defaultValue={String(Number(punto.price.toFixed(4)))}
                    onBlur={(e) => {
                      const precio = Number(e.target.value.replace(",", "."));
                      if (!Number.isFinite(precio)) return;
                      cambiar({ puntos: borrador.puntos.map((p, i) => (i === indice ? { ...p, price: precio } : p)) });
                    }}
                    onKeyDown={(e) => e.stopPropagation()}
                    className="h-8 w-full rounded border border-tv-border bg-tv-bg px-2 text-right tabular-nums outline-none focus:border-tv-accent"
                  />
                </div>
              ))}
            </div>
          ) : null}
        </div>

        <footer className="flex shrink-0 items-center gap-2 border-t border-tv-border px-5 py-3">
          <select
            value=""
            onChange={(e) => {
              if (e.target.value === "guardar") {
                guardarPredeterminado(borrador);
                setAviso(tr("Guardado: los nuevos dibujos de este tipo saldrán así."));
              }
              if (e.target.value === "borrar") {
                borrarPredeterminado(tipo);
                setAviso(tr("Se usará el estilo original de la herramienta."));
              }
            }}
            className="h-8 rounded border border-tv-border bg-tv-bg px-1 text-[12px] text-tv-muted outline-none"
          >
            <option value="" disabled>
              {tr("Plantilla…")}
            </option>
            <option value="guardar">{tr("Guardar como predeterminado")}</option>
            {predeterminado(tipo) ? <option value="borrar">{tr("Volver al estilo original")}</option> : null}
          </select>
          <span className="flex-1 truncate text-[11px] text-tv-up">{aviso}</span>
          <button type="button" onClick={onCerrar} className="rounded border border-tv-border px-3 py-1.5 hover:bg-tv-hover">
            {tr("Cancelar")}
          </button>
          <button type="submit" className="rounded bg-tv-accent px-4 py-1.5 font-medium text-white hover:brightness-110">
            {tr("Aceptar")}
          </button>
        </footer>
      </form>
    </div>
  );
}

const claseSelect = "h-8 w-full rounded border border-tv-border bg-tv-bg px-1 outline-none focus:border-tv-accent";

function Fila({ etiqueta, children }: { etiqueta: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[1fr_180px] items-center gap-3">
      <span>{etiqueta}</span>
      {children}
    </div>
  );
}

function Casilla({ etiqueta, valor, onCambiar }: { etiqueta: string; valor: boolean; onCambiar: (valor: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-2">
      <input type="checkbox" className="accent-tv-accent" checked={valor} onChange={(e) => onCambiar(e.target.checked)} />
      {etiqueta}
    </label>
  );
}

function SelectorColor({ valor, onCambiar }: { valor: string; onCambiar: (color: string) => void }) {
  const [abierto, setAbierto] = useState(false);
  return (
    <div className="relative">
      <button
        type="button"
        aria-label={tr("Elegir color")}
        onClick={() => setAbierto((a) => !a)}
        className={`flex h-8 w-10 items-center justify-center rounded border ${abierto ? "border-tv-accent" : "border-tv-border hover:border-tv-muted"}`}
      >
        <span className="h-4 w-6 rounded-sm border border-black/20" style={{ background: valor }} />
      </button>
      {abierto ? (
        <div className="absolute top-full right-0 z-10 mt-1 w-[244px] rounded-md border border-tv-border bg-tv-panel p-3 shadow-2xl shadow-black/50">
          <PaletaColores
            valor={valor}
            onCambiar={(color) => {
              onCambiar(color);
              setAbierto(false);
            }}
          />
        </div>
      ) : null}
    </div>
  );
}
