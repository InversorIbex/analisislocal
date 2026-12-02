import { colorDeTicker } from "@/data/symbols";

export function LogoSimbolo({ ticker, tam = 18 }: { ticker: string; tam?: number }) {
  const letra = ticker.replace(/\..*$/, "").slice(0, 1);
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full leading-none font-semibold text-white"
      style={{ width: tam, height: tam, background: colorDeTicker(ticker), fontSize: tam < 18 ? 9 : tam >= 20 ? 12 : 11 }}
    >
      {letra}
    </span>
  );
}
