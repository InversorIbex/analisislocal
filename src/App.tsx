import { AppShell } from "@/components/layout/AppShell";
import { ChartSessionProvider } from "@/state/chartSession";

export default function App() {
  return (
    <ChartSessionProvider>
      <AppShell />
    </ChartSessionProvider>
  );
}
