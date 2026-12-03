import { ChartView } from "@/components/chart/ChartView";
import { ChartSessionProvider } from "@/state/chartSession";
import { fijarPanelActivo, panelesDe, useDisposicion, type DisposicionId } from "@/state/disposicion";

/** Reparto de la cuadrícula para cada disposición (clases de Tailwind). */
const REJILLA: Record<DisposicionId, { contenedor: string; paneles: string[] }> = {
  "1": { contenedor: "grid-cols-1 grid-rows-1", paneles: [""] },
  "2v": { contenedor: "grid-cols-2 grid-rows-1", paneles: ["", ""] },
  "2h": { contenedor: "grid-cols-1 grid-rows-2", paneles: ["", ""] },
  "3": { contenedor: "grid-cols-2 grid-rows-2", paneles: ["row-span-2", "", ""] },
  "4": { contenedor: "grid-cols-2 grid-rows-2", paneles: ["", "", "", ""] },
};

/** Uno o varios gráficos. Cada uno tiene su propio símbolo, dibujos e indicadores. */
export function RejillaGraficos() {
  const { disposicion, activo } = useDisposicion();
  const rejilla = REJILLA[disposicion];
  const varios = panelesDe(disposicion) > 1;

  return (
    <div className={`grid h-full min-h-0 w-full gap-px bg-tv-border ${rejilla.contenedor}`}>
      {rejilla.paneles.map((clase, panel) => (
        <div
          // El índice como clave mantiene vivo cada gráfico al cambiar de disposición.
          key={panel}
          className={`relative min-h-0 min-w-0 bg-tv-bg ${clase}`}
          onPointerDownCapture={() => fijarPanelActivo(panel)}
          onContextMenuCapture={() => fijarPanelActivo(panel)}
        >
          <ChartSessionProvider panel={panel}>
            <ChartView />
          </ChartSessionProvider>
          {varios ? (
            <div
              className={`pointer-events-none absolute inset-0 z-40 border-2 ${panel === activo ? "border-tv-accent/70" : "border-transparent"}`}
            />
          ) : null}
        </div>
      ))}
    </div>
  );
}
