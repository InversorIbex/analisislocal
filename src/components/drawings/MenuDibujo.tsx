import { useState } from "react";
import { IconoCandado, IconoCheck, IconoCopiar, IconoEngranaje, IconoPapelera } from "@/components/icons/Icons";
import { estiloLinea, LINEAS, nombreIndicador, resumenIndicador } from "@/data/indicators";
import { esOscilador } from "@/lib/chart/pintarIndicadores";
import { formatoPrecio } from "@/lib/chart/format";
import { CON_FLECHAS, crearDibujo, esIcono, TAM_ICONO, TAMANOS_ICONO, tieneFlechaFin } from "@/lib/drawings/geometry";
import { claveDibujos } from "@/lib/drawings/storage";
import { crearAlerta } from "@/state/alertas";
import { alternarPanel } from "@/state/seguimiento";
import type { BarraFlotante, EditorTexto, MenuContexto } from "@/components/chart/useDibujos";
import { PaletaColores } from "@/components/ui/PaletaColores";
import {
  borrarEstiloRapido,
  cambiosDeEstilo,
  guardarEstiloRapido,
  MAX_ESTILOS_RAPIDOS,
  useEstilosRapidos,
} from "@/lib/drawings/estilosRapidos";
import { nombreHerramienta } from "@/data/tools";
import { useChartSession } from "@/state/chartSession";
import type { EscalaId } from "@/types/chart";
import type { Dibujo, EstiloDibujo, EstiloLinea } from "@/types/drawing";

import { tr } from "@/i18n";

const ESCALAS_EJE: { id: EscalaId; etiqueta: string }[] = [
  { id: "normal", etiqueta: tr("Escala normal") },
  { id: "logarithmic", etiqueta: tr("Escala logarítmica") },
  { id: "percentage", etiqueta: tr("Escala porcentual") },
];

/** Líneas de dos puntos que pueden llevar alerta (el precio de la línea cambia con el tiempo). */
const LINEAS_CON_ALERTA = new Set(["trendline", "ray", "extended", "info-line"]);

const TRAZOS: { id: EstiloLinea; etiqueta: string }[] = [
  { id: "solid", etiqueta: tr("Continua") },
  { id: "dashed", etiqueta: tr("Discontinua") },
  { id: "dotted", etiqueta: tr("Punteada") },
];

export function MenuDibujo({
  menu,
  onCerrar,
  onCopiar,
  onEditarTexto,
  onPropiedades,
}: {
  menu: MenuContexto;
  onCerrar: () => void;
  onCopiar: () => void;
  onEditarTexto: (id: string) => void;
  onPropiedades: (id: string) => void;
}) {
  const alto = menu.tipo === "escala" ? 160 : menu.tipo === "indicador" ? 330 : menu.tipo === "grafico" ? 150 : 520;
  const left = Math.max(8, Math.min(menu.x, window.innerWidth - 272));
  const top = Math.max(8, Math.min(menu.y, window.innerHeight - alto));

  return (
    <div
      data-popup
      className="fixed z-50 w-64 rounded-md border border-tv-border bg-tv-panel py-2 shadow-2xl shadow-black/50"
      style={{ left, top }}
      onPointerDown={(evento) => evento.stopPropagation()}
    >
      {menu.tipo === "escala" ? (
        <MenuEscala onCerrar={onCerrar} />
      ) : menu.tipo === "grafico" ? (
        <MenuGrafico precio={menu.punto.price} punto={menu.punto} onCerrar={onCerrar} />
      ) : menu.tipo === "indicador" ? (
        <MenuIndicador uid={menu.uid} linea={menu.linea} onCerrar={onCerrar} />
      ) : (
        <MenuEstilo
          id={menu.id}
          onCerrar={onCerrar}
          onCopiar={onCopiar}
          onEditarTexto={onEditarTexto}
          onPropiedades={onPropiedades}
        />
      )}
    </div>
  );
}

/** Clic derecho en una zona vacía del gráfico. */
function MenuGrafico({ precio, punto, onCerrar }: { precio: number; punto: { time: number; price: number }; onCerrar: () => void }) {
  const { estado, anadirDibujo } = useChartSession();
  return (
    <>
      <p className="px-3 pb-1 text-[11px] tracking-wide text-tv-muted uppercase">
        {estado.ticker} · {formatoPrecio.format(precio)}
      </p>
      <OpcionMenu
        onClick={() => {
          crearAlerta({ ticker: estado.ticker, precio: Number(precio.toFixed(4)), condicion: "cruza" });
          onCerrar();
        }}
      >
        {tr("🔔 Añadir alerta en")}{" "} {formatoPrecio.format(precio)}
      </OpcionMenu>
      <OpcionMenu
        onClick={() => {
          anadirDibujo(crearDibujo("horizontal", [punto]));
          onCerrar();
        }}
      >
        {tr("Línea horizontal en")}{" "} {formatoPrecio.format(precio)}
      </OpcionMenu>
      <OpcionMenu
        onClick={() => {
          alternarPanel("alertas");
          onCerrar();
        }}
      >
        {tr("Ver alertas…")}
      </OpcionMenu>
    </>
  );
}

function MenuEscala({ onCerrar }: { onCerrar: () => void }) {
  const { estado, cambiar } = useChartSession();
  return (
    <>
      <p className="px-3 pb-1 text-[11px] tracking-wide text-tv-muted uppercase">{tr("Eje de precios")}</p>
      {ESCALAS_EJE.map((opcion) => (
        <button
          key={opcion.id}
          type="button"
          className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-[13px] hover:bg-tv-hover"
          onClick={() => {
            cambiar({ escala: opcion.id });
            onCerrar();
          }}
        >
          <span className="flex h-4 w-4 items-center justify-center text-tv-accent">
            {estado.escala === opcion.id ? <IconoCheck size={14} /> : null}
          </span>
          {opcion.etiqueta}
        </button>
      ))}
    </>
  );
}

/**
 * Menú del botón derecho sobre la línea de un indicador (p. ej. una media
 * móvil): color, grosor y trazo de esa línea, más configuración, ocultar y eliminar.
 */
function MenuIndicador({ uid, linea, onCerrar }: { uid: string; linea: string; onCerrar: () => void }) {
  const { estado, actualizarIndicador, quitarIndicador, abrirAjustes } = useChartSession();
  const indicador = estado.indicadores.find((item) => item.uid === uid);
  if (!indicador) return null;
  const estilo = estiloLinea(indicador, linea);
  const etiqueta = LINEAS[indicador.tipo]?.find((item) => item.id === linea)?.etiqueta;
  const cambiar = (parcial: Partial<typeof estilo>) =>
    actualizarIndicador(uid, { estilos: { ...indicador.estilos, [linea]: { ...estilo, ...parcial } } });

  return (
    <>
      <p className="px-3 text-[13px] font-medium text-tv-text">
        {nombreIndicador(indicador.tipo)} <span className="font-normal text-tv-muted tabular-nums">{resumenIndicador(indicador)}</span>
      </p>
      {etiqueta && (LINEAS[indicador.tipo]?.length ?? 0) > 1 ? (
        <p className="px-3 pb-1 text-[11px] tracking-wide text-tv-muted uppercase">{etiqueta}</p>
      ) : (
        <div className="h-1" />
      )}
      <div className="px-3 py-1">
        <PaletaColores valor={estilo.color} onCambiar={(color) => cambiar({ color })} />
      </div>
      <Grosores valor={estilo.grosor} onCambiar={(grosor) => cambiar({ grosor })} />
      <div className="mt-1 flex gap-1 px-3">
        {TRAZOS.map((trazo) => (
          <button
            key={trazo.id}
            type="button"
            onClick={() => cambiar({ trazo: trazo.id })}
            className={`flex-1 rounded px-1 py-1 text-[11px] ${
              estilo.trazo === trazo.id ? "bg-tv-hover text-tv-text" : "text-tv-muted hover:bg-tv-hover"
            }`}
          >
            {trazo.etiqueta}
          </button>
        ))}
      </div>
      <div className="mx-3 my-2 h-px bg-tv-border" />
      <OpcionMenu
        onClick={() => {
          abrirAjustes({ modo: "editar", uid });
          onCerrar();
        }}
      >
        {tr("Configuración…")}
      </OpcionMenu>
      {indicador.eje ? (
        <OpcionMenu
          onClick={() => {
            const { eje: _eje, ...resto } = indicador;
            actualizarIndicador(uid, { ...resto, eje: undefined });
            onCerrar();
          }}
        >
          {tr("Eje vertical automático")}
        </OpcionMenu>
      ) : esOscilador(indicador.tipo) ? (
        <OpcionMenu
          onClick={() => {
            abrirAjustes({ modo: "editar", uid });
            onCerrar();
          }}
        >
          {tr("Fijar máximo y mínimo del eje…")}
        </OpcionMenu>
      ) : null}
      <OpcionMenu
        onClick={() => {
          actualizarIndicador(uid, { oculto: true });
          onCerrar();
        }}
      >
        {tr("Ocultar")}
      </OpcionMenu>
      <OpcionMenu
        peligro
        onClick={() => {
          quitarIndicador(uid);
          onCerrar();
        }}
      >
        {tr("Eliminar indicador")}
      </OpcionMenu>
    </>
  );
}

function Grosores({ valor, onCambiar }: { valor: number; onCambiar: (grosor: number) => void }) {
  return (
    <div className="mt-1 flex gap-1 px-3">
      {[1, 2, 3, 4].map((grosor) => (
        <button
          key={grosor}
          type="button"
          aria-label={tr("Grosor {0}", grosor)}
          title={tr("Grosor {0}px", grosor)}
          onClick={() => onCambiar(grosor)}
          className={`flex h-7 flex-1 items-center justify-center rounded ${valor === grosor ? "bg-tv-hover" : "hover:bg-tv-hover"}`}
        >
          <span className="w-4 rounded-full bg-tv-text" style={{ height: grosor }} />
        </button>
      ))}
    </div>
  );
}

function OpcionMenu({
  onClick,
  children,
  atajo,
  peligro = false,
}: {
  onClick: () => void;
  children: React.ReactNode;
  atajo?: string;
  peligro?: boolean;
}) {
  return (
    <button
      type="button"
      className={`flex w-full items-center px-3 py-1.5 text-left text-[13px] hover:bg-tv-hover ${peligro ? "text-tv-down" : ""}`}
      onClick={onClick}
    >
      <span className="flex-1">{children}</span>
      {atajo ? <span className="text-[11px] text-tv-muted">{atajo}</span> : null}
    </button>
  );
}

function MenuEstilo({
  id,
  onCerrar,
  onCopiar,
  onEditarTexto,
  onPropiedades,
}: {
  id: string;
  onCerrar: () => void;
  onCopiar: () => void;
  onEditarTexto: (id: string) => void;
  onPropiedades: (id: string) => void;
}) {
  const { estado, actualizarDibujo, eliminarDibujo, cambiar } = useChartSession();
  const dibujo = estado.dibujos.find((item) => item.id === id);
  if (!dibujo) return null;

  const cambiarEstilo = (parcial: Partial<EstiloDibujo>) => {
    actualizarDibujo(dibujo.id, { ...colorDeIcono(dibujo, parcial), estilo: { ...dibujo.estilo, ...parcial } });
  };
  const icono = esIcono(dibujo.tipo);
  const reordenar = (hacia: "frente" | "fondo") => {
    const resto = estado.dibujos.filter((item) => item.id !== dibujo.id);
    cambiar({ dibujos: hacia === "frente" ? [...resto, dibujo] : [dibujo, ...resto] });
    onCerrar();
  };

  return (
    <>
      <p className="px-3 pb-1 text-[11px] tracking-wide text-tv-muted uppercase">{nombreHerramienta(dibujo.tipo)}</p>
      <div className="px-3 py-1">
        <PaletaColores valor={dibujo.estilo.color} onCambiar={(color) => cambiarEstilo({ color })} />
      </div>
      {icono ? (
        <TamanosIcono dibujo={dibujo} onCambiar={(tamIcono) => actualizarDibujo(dibujo.id, { tamIcono })} />
      ) : (
        <Grosores valor={dibujo.estilo.grosor} onCambiar={(grosor) => cambiarEstilo({ grosor })} />
      )}
      {icono && dibujo.iconoColor ? (
        <OpcionMenu onClick={() => actualizarDibujo(dibujo.id, { iconoColor: false })}>{tr("Colores originales del emoji")}</OpcionMenu>
      ) : null}
      {CON_FLECHAS.has(dibujo.tipo) ? (
        <div className="mt-1 flex gap-1 px-3">
          <button
            type="button"
            title={tr("Flecha en el inicio")}
            aria-pressed={!!dibujo.flechaInicio}
            onClick={() => actualizarDibujo(dibujo.id, { flechaInicio: !dibujo.flechaInicio })}
            className={`flex-1 rounded px-1 py-1 text-[11px] ${dibujo.flechaInicio ? "bg-tv-hover text-tv-text" : "text-tv-muted hover:bg-tv-hover"}`}
          >
            ◀── {tr("Inicio")}
          </button>
          <button
            type="button"
            title={tr("Flecha en el final")}
            aria-pressed={tieneFlechaFin(dibujo)}
            onClick={() => actualizarDibujo(dibujo.id, { flechaFin: !tieneFlechaFin(dibujo) })}
            className={`flex-1 rounded px-1 py-1 text-[11px] ${tieneFlechaFin(dibujo) ? "bg-tv-hover text-tv-text" : "text-tv-muted hover:bg-tv-hover"}`}
          >
            {tr("Final")} ──▶
          </button>
        </div>
      ) : null}
      <div className={`mt-1 flex gap-1 px-3 ${icono ? "hidden" : ""}`}>
        {TRAZOS.map((trazo) => (
          <button
            key={trazo.id}
            type="button"
            onClick={() => cambiarEstilo({ estilo: trazo.id })}
            className={`flex-1 rounded px-1 py-1 text-[11px] ${
              dibujo.estilo.estilo === trazo.id ? "bg-tv-hover text-tv-text" : "text-tv-muted hover:bg-tv-hover"
            }`}
          >
            {trazo.etiqueta}
          </button>
        ))}
      </div>
      <label className="mt-2 flex items-center gap-2 px-3 text-[12px] text-tv-muted">
        {tr("Opacidad")}
        <input
          type="range"
          min={20}
          max={100}
          value={dibujo.estilo.opacidad}
          onChange={(evento) => cambiarEstilo({ opacidad: Number(evento.target.value) })}
          className="flex-1 accent-tv-accent"
        />
      </label>
      <div className="mx-3 my-2 h-px bg-tv-border" />
      <OpcionMenu
        atajo="Doble clic"
        onClick={() => {
          onPropiedades(dibujo.id);
          onCerrar();
        }}
      >
        {tr("Propiedades…")}
      </OpcionMenu>
      {dibujo.tipo === "text" || dibujo.tipo === "note" || dibujo.tipo === "callout" ? (
        <OpcionMenu
          onClick={() => {
            onEditarTexto(dibujo.id);
            onCerrar();
          }}
        >
          {tr("Editar texto")}
        </OpcionMenu>
      ) : null}
      {(dibujo.tipo === "horizontal" || dibujo.tipo === "horizontal-ray") && dibujo.puntos[0] ? (
        <OpcionMenu
          onClick={() => {
            crearAlerta({ ticker: estado.ticker, precio: Number((dibujo.puntos[0]?.price ?? 0).toFixed(4)), condicion: "cruza" });
            onCerrar();
          }}
        >
          {tr("🔔 Añadir alerta en esta línea")}
        </OpcionMenu>
      ) : null}
      {LINEAS_CON_ALERTA.has(dibujo.tipo) && dibujo.puntos.length >= 2 ? (
        <OpcionMenu
          onClick={() => {
            crearAlerta({
              ticker: estado.ticker,
              precio: 0,
              condicion: "cruza",
              avanzada: {
                temporalidad: estado.temporalidad,
                condiciones: [
                  {
                    tipo: "comparar",
                    a: { tipo: "precio" },
                    op: "cruza",
                    b: { tipo: "linea", puntos: dibujo.puntos.slice(0, 2), logaritmica: estado.escala === "logarithmic" },
                  },
                ],
                dibujo: { clave: claveDibujos(estado.ticker, estado.temporalidad), id: dibujo.id },
              },
            });
            onCerrar();
          }}
        >
          {tr("🔔 Añadir alerta en esta línea")}
        </OpcionMenu>
      ) : null}
      <OpcionMenu
        atajo="Ctrl + arrastrar"
        onClick={() => {
          onCopiar();
          onCerrar();
        }}
      >
        {tr("Copiar")}
      </OpcionMenu>
      <OpcionMenu onClick={() => reordenar("frente")}>{tr("Traer al frente")}</OpcionMenu>
      <OpcionMenu onClick={() => reordenar("fondo")}>{tr("Enviar al fondo")}</OpcionMenu>
      <OpcionMenu
        onClick={() => {
          actualizarDibujo(dibujo.id, { oculto: true });
          onCerrar();
        }}
      >
        {tr("Ocultar")}
      </OpcionMenu>
      <OpcionMenu onClick={() => actualizarDibujo(dibujo.id, { bloqueado: !dibujo.bloqueado })}>
        {dibujo.bloqueado ? tr("Desbloquear") : tr("Bloquear")}
      </OpcionMenu>
      <OpcionMenu
        peligro
        atajo="Supr"
        onClick={() => {
          eliminarDibujo(dibujo.id);
          onCerrar();
        }}
      >
        {tr("Eliminar")}
      </OpcionMenu>
    </>
  );
}

export function EditorAnotacion({
  editor,
  onValor,
  onConfirmar,
  onCancelar,
}: {
  editor: EditorTexto;
  onValor: (valor: string) => void;
  onConfirmar: () => void;
  onCancelar: () => void;
}) {
  const comun = {
    autoFocus: true,
    value: editor.valor,
    onChange: (evento: { target: { value: string } }) => onValor(evento.target.value),
    onKeyDown: (evento: { key: string; preventDefault: () => void; stopPropagation: () => void }) => {
      evento.stopPropagation();
      if (evento.key === "Enter" && editor.tipo !== "note") {
        evento.preventDefault();
        onConfirmar();
      }
      if (evento.key === "Escape") {
        evento.preventDefault();
        onCancelar();
      }
    },
    placeholder: editor.tipo === "note" ? "Nota" : "Texto",
    className:
      "absolute z-30 rounded border border-tv-accent bg-tv-panel px-2 py-1 text-[13px] text-tv-text outline-none",
    style: { left: editor.x, top: editor.y },
  };

  if (editor.tipo === "note") {
    return (
      <textarea
        {...comun}
        rows={3}
        onKeyDown={(evento) => {
          evento.stopPropagation();
          if (evento.key === "Enter" && (evento.ctrlKey || evento.metaKey)) {
            evento.preventDefault();
            onConfirmar();
          }
          if (evento.key === "Escape") {
            evento.preventDefault();
            onCancelar();
          }
        }}
      />
    );
  }
  return <input {...comun} />;
}

/**
 * Barra que aparece al pulsar un dibujo, como la barra flotante de TradingView:
 * color, grosor, copiar (la copia sigue al ratón), bloquear y eliminar.
 */
export function BarraDibujo({
  barra,
  onCopiar,
  onCerrar,
  onPropiedades,
}: {
  barra: BarraFlotante;
  onCopiar: () => void;
  onCerrar: () => void;
  onPropiedades: (id: string) => void;
}) {
  const { estado, actualizarDibujo, eliminarDibujo } = useChartSession();
  const [paleta, setPaleta] = useState(false);
  const [estilos, setEstilos] = useState(false);
  const rapidos = useEstilosRapidos();
  const dibujo = estado.dibujos.find((item) => item.id === barra.id);
  if (!dibujo) return null;

  const ANCHO = 380;
  const left = Math.max(8, Math.min(barra.x - ANCHO / 2, window.innerWidth - ANCHO - 8));
  const arriba = barra.y - 60 > 8;
  const top = arriba ? barra.y - 56 : barra.y + 20;
  const cambiarEstilo = (parcial: Partial<EstiloDibujo>) =>
    actualizarDibujo(dibujo.id, { ...colorDeIcono(dibujo, parcial), estilo: { ...dibujo.estilo, ...parcial } });
  const icono = esIcono(dibujo.tipo);
  const tamIcono = dibujo.tamIcono ?? TAM_ICONO;

  return (
    <div
      data-barra-dibujo
      className="fixed z-40 flex h-10 items-center gap-0.5 rounded-md border border-tv-border bg-tv-panel px-1 shadow-xl shadow-black/40"
      style={{ left, top }}
      onPointerDown={(evento) => evento.stopPropagation()}
    >
      <div className="relative">
        <BotonBarra nombre={tr("Color")} onClick={() => setPaleta((actual) => !actual)} activo={paleta}>
          <span className="h-4 w-4 rounded-full border border-black/30" style={{ background: dibujo.estilo.color }} />
        </BotonBarra>
        {paleta ? (
          <div
            className={`absolute left-0 z-50 w-[244px] rounded-md border border-tv-border bg-tv-panel p-3 shadow-2xl shadow-black/50 ${
              arriba ? "top-full mt-1" : "bottom-full mb-1"
            }`}
          >
            <PaletaColores
              valor={dibujo.estilo.color}
              onCambiar={(color) => {
                cambiarEstilo({ color });
                setPaleta(false);
              }}
            />
          </div>
        ) : null}
      </div>
      {icono ? (
        <>
          <BotonBarra nombre={tr("Más pequeño")} onClick={() => actualizarDibujo(dibujo.id, { tamIcono: pasoTamano(tamIcono, -1) })}>
            <span className="text-[15px] leading-none">−</span>
          </BotonBarra>
          <span className="w-7 text-center text-[11px] text-tv-muted tabular-nums" title={tr("Tamaño (Ctrl + rueda sobre el icono)")}>
            {tamIcono}
          </span>
          <BotonBarra nombre={tr("Más grande")} onClick={() => actualizarDibujo(dibujo.id, { tamIcono: pasoTamano(tamIcono, 1) })}>
            <span className="text-[15px] leading-none">+</span>
          </BotonBarra>
        </>
      ) : (
        <BotonBarra
          nombre={tr("Grosor {0}px (pulsa para cambiar)", dibujo.estilo.grosor)}
          onClick={() => cambiarEstilo({ grosor: (dibujo.estilo.grosor % 4) + 1 })}
        >
          <span className="w-5 rounded-full bg-tv-text" style={{ height: dibujo.estilo.grosor }} />
        </BotonBarra>
      )}
      <div className="relative">
        <BotonBarra nombre={tr("Estilos rápidos")} onClick={() => setEstilos((actual) => !actual)} activo={estilos}>
          <span className="text-[14px] leading-none">★</span>
        </BotonBarra>
        {estilos ? (
          <div
            className={`absolute left-0 z-50 w-[230px] rounded-md border border-tv-border bg-tv-panel p-2 shadow-2xl shadow-black/50 ${
              arriba ? "top-full mt-1" : "bottom-full mb-1"
            }`}
          >
            <p className="px-1 pb-1.5 text-[11px] tracking-wide text-tv-muted uppercase">{tr("Estilos rápidos")}</p>
            {rapidos.length === 0 ? (
              <p className="px-1 pb-2 text-[12px] text-tv-muted">{tr("Guarda aquí tus combinaciones de color, grosor y flechas para aplicarlas con un clic.")}</p>
            ) : (
              <div className="grid grid-cols-3 gap-1 pb-2">
                {rapidos.map((rapido) => (
                  <div key={rapido.id} className="group relative">
                    <button
                      type="button"
                      title={tr("Aplicar este estilo")}
                      onClick={() => {
                        actualizarDibujo(dibujo.id, cambiosDeEstilo(rapido));
                        setEstilos(false);
                      }}
                      className="flex h-9 w-full items-center justify-center gap-0.5 rounded border border-tv-border hover:border-tv-muted"
                      style={{ opacity: Math.max(0.35, rapido.estilo.opacidad / 100) }}
                    >
                      {rapido.flechaInicio ? <span className="text-[9px]" style={{ color: rapido.estilo.color }}>◀</span> : null}
                      <span
                        className="w-8"
                        style={{
                          borderTop: `${rapido.estilo.grosor}px ${rapido.estilo.estilo === "solid" ? "solid" : rapido.estilo.estilo} ${rapido.estilo.color}`,
                        }}
                      />
                      {rapido.flechaFin ? <span className="text-[9px]" style={{ color: rapido.estilo.color }}>▶</span> : null}
                    </button>
                    <button
                      type="button"
                      aria-label={tr("Borrar este estilo")}
                      title={tr("Borrar este estilo")}
                      onClick={() => borrarEstiloRapido(rapido.id)}
                      className="absolute -top-1 -right-1 hidden h-4 w-4 items-center justify-center rounded-full bg-tv-border text-[10px] leading-none text-tv-text group-hover:flex hover:bg-tv-down"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
            <button
              type="button"
              onClick={() => guardarEstiloRapido(dibujo)}
              className="w-full rounded px-1 py-1 text-left text-[12px] text-tv-accent hover:bg-tv-hover"
              title={rapidos.length >= MAX_ESTILOS_RAPIDOS ? tr("Sustituye al estilo más antiguo") : undefined}
            >
              + {tr("Guardar el estilo de este dibujo")}
            </button>
          </div>
        ) : null}
      </div>
      <BotonBarra nombre={tr("Propiedades (doble clic sobre el dibujo)")} onClick={() => onPropiedades(dibujo.id)}>
        <IconoEngranaje size={16} />
      </BotonBarra>
      <Divisor />
      <BotonBarra nombre={tr("Copiar: la copia sigue al ratón; arrástrala con el botón pulsado y suéltala donde quieras")} onClick={onCopiar} texto={tr("Copiar")}>
        <IconoCopiar size={16} />
      </BotonBarra>
      <BotonBarra
        nombre={dibujo.bloqueado ? tr("Desbloquear") : tr("Bloquear (no se podrá mover)")}
        activo={dibujo.bloqueado}
        onClick={() => actualizarDibujo(dibujo.id, { bloqueado: !dibujo.bloqueado })}
      >
        <IconoCandado size={16} abierto={!dibujo.bloqueado} />
      </BotonBarra>
      <Divisor />
      <BotonBarra
        nombre={tr("Eliminar (Supr)")}
        peligro
        texto={tr("Eliminar")}
        onClick={() => {
          eliminarDibujo(dibujo.id);
          onCerrar();
        }}
      >
        <IconoPapelera size={16} />
      </BotonBarra>
    </div>
  );
}

function BotonBarra({
  nombre,
  onClick,
  children,
  texto,
  activo = false,
  peligro = false,
}: {
  nombre: string;
  onClick: () => void;
  children: React.ReactNode;
  texto?: string;
  activo?: boolean;
  peligro?: boolean;
}) {
  return (
    <button
      type="button"
      title={nombre}
      aria-label={nombre}
      onClick={onClick}
      className={`flex h-8 min-w-8 items-center justify-center gap-1.5 rounded px-1.5 text-[13px] ${
        activo ? "bg-tv-hover text-tv-text" : peligro ? "text-tv-down hover:bg-tv-hover" : "text-tv-text hover:bg-tv-hover"
      }`}
    >
      {children}
      {texto ? <span>{texto}</span> : null}
    </button>
  );
}

function Divisor() {
  return <span className="mx-0.5 h-5 w-px bg-tv-border" />;
}

/** Al elegir un color para un icono, se deja de usar el color original del emoji. */
function colorDeIcono(dibujo: Dibujo, parcial: Partial<EstiloDibujo>): Partial<Dibujo> {
  return parcial.color && esIcono(dibujo.tipo) ? { iconoColor: true } : {};
}

/** Tamaño de icono anterior o siguiente de la lista. */
function pasoTamano(actual: number, paso: -1 | 1): number {
  if (paso > 0) return TAMANOS_ICONO.find((t) => t > actual) ?? actual;
  return [...TAMANOS_ICONO].reverse().find((t) => t < actual) ?? actual;
}

function TamanosIcono({ dibujo, onCambiar }: { dibujo: Dibujo; onCambiar: (tam: number) => void }) {
  const actual = dibujo.tamIcono ?? TAM_ICONO;
  return (
    <div className="mt-1 flex flex-wrap gap-1 px-3">
      {TAMANOS_ICONO.map((tam) => (
        <button
          key={tam}
          type="button"
          title={tr("Tamaño")}
          onClick={() => onCambiar(tam)}
          className={`min-w-[38px] flex-1 rounded px-1 py-1 text-[11px] tabular-nums ${actual === tam ? "bg-tv-hover text-tv-text" : "text-tv-muted hover:bg-tv-hover"}`}
        >
          {tam}
        </button>
      ))}
    </div>
  );
}
