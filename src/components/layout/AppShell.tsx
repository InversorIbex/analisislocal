import { RejillaGraficos } from "@/components/chart/RejillaGraficos";
import { IndicatorSettings } from "@/components/indicators/IndicatorSettings";
import { PanelAlertas } from "@/components/alertas/PanelAlertas";
import { VigilanteAlertas } from "@/components/alertas/VigilanteAlertas";
import { Avisos } from "@/components/layout/Avisos";
import { DrawingToolbar } from "@/components/layout/DrawingToolbar";
import { BarraDerecha, ListaSeguimiento } from "@/components/layout/ListaSeguimiento";
import { StatusBar } from "@/components/layout/StatusBar";
import { TopToolbar } from "@/components/layout/TopToolbar";
import { SesionActiva } from "@/state/chartSession";

/** Las barras de fuera de la cuadrícula trabajan sobre el gráfico activo. */
export function AppShell() {
  return (
    <div className="flex h-full min-h-0 flex-col bg-tv-bg text-tv-text">
      <SesionActiva>
        <TopToolbar />
      </SesionActiva>
      <div className="flex min-h-0 flex-1">
        <SesionActiva>
          <DrawingToolbar />
        </SesionActiva>
        <main className="min-w-0 flex-1">
          <RejillaGraficos />
        </main>
        <SesionActiva>
          <ListaSeguimiento />
          <PanelAlertas />
          <BarraDerecha />
        </SesionActiva>
      </div>
      <SesionActiva>
        <StatusBar />
        <IndicatorSettings />
        <VigilanteAlertas />
      </SesionActiva>
      <Avisos />
    </div>
  );
}
