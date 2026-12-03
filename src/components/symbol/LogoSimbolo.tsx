import { colorDeTicker, obtenerSimbolo } from "@/data/symbols";

export function LogoSimbolo({ ticker, tam = 18 }: { ticker: string; tam?: number }) {
  // Índices, divisas, cripto…: la inicial de su nombre (^GSPC → «S» de S&P 500).
  const info = obtenerSimbolo(ticker);
  const base = info?.tipo && info.tipo !== "accion" ? info.nombre : ticker.replace(/\..*$/, "");
  const letra = (base.match(/[A-Za-z0-9]/)?.[0] ?? "?").toUpperCase();
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full leading-none font-semibold text-white"
      style={{ width: tam, height: tam, background: colorDeTicker(ticker), fontSize: tam < 18 ? 9 : tam >= 24 ? 13 : tam >= 20 ? 12 : 11 }}
    >
      {letra}
    </span>
  );
}
