import { ChartView } from "@/components/chart/ChartView";
import { IndicatorSettings } from "@/components/indicators/IndicatorSettings";
import { DrawingToolbar } from "@/components/layout/DrawingToolbar";
import { BarraDerecha, ListaSeguimiento } from "@/components/layout/ListaSeguimiento";
import { StatusBar } from "@/components/layout/StatusBar";
import { TopToolbar } from "@/components/layout/TopToolbar";

export function AppShell() {
  return (
    <div className="flex h-full min-h-0 flex-col bg-tv-bg text-tv-text">
      <TopToolbar />
      <div className="flex min-h-0 flex-1">
        <DrawingToolbar />
        <main className="min-w-0 flex-1">
          <ChartView />
        </main>
        <ListaSeguimiento />
        <BarraDerecha />
      </div>
      <StatusBar />
      <IndicatorSettings />
    </div>
  );
}
