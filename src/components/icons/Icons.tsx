import type { ReactNode } from "react";
import type { HerramientaId, TipoGraficoId } from "@/types/chart";

import { tr } from "@/i18n";

function Trazo({ children, size = 18 }: { children: ReactNode; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export function IconoHerramienta({ id, size = 18 }: { id: HerramientaId; size?: number }) {
  switch (id) {
    case "crosshair":
      return (
        <Trazo size={size}>
          <path d="M12 3.5v17" />
          <path d="M3.5 12h17" />
          <circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none" />
        </Trazo>
      );
    case "cursor":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <path fill="currentColor" d="M6 3.8 6 17.6 9.4 14.4 12.3 19.6 14.4 18.6 11.5 13.5 16.6 13.5Z" />
        </svg>
      );
    case "trendline":
      return (
        <Trazo size={size}>
          <path d="M5 18 19 6" />
          <circle cx="5" cy="18" r="1.3" fill="currentColor" stroke="none" />
          <circle cx="19" cy="6" r="1.3" fill="currentColor" stroke="none" />
        </Trazo>
      );
    case "ray":
      return (
        <Trazo size={size}>
          <path d="M5 18 18 7" />
          <path d="M13.5 7H18v4.5" />
        </Trazo>
      );
    case "horizontal":
      return (
        <Trazo size={size}>
          <path d="M4 12h16" />
          <circle cx="4.5" cy="12" r="1.2" fill="currentColor" stroke="none" />
          <circle cx="19.5" cy="12" r="1.2" fill="currentColor" stroke="none" />
        </Trazo>
      );
    case "vertical":
      return (
        <Trazo size={size}>
          <path d="M12 4v16" />
          <circle cx="12" cy="4.5" r="1.2" fill="currentColor" stroke="none" />
          <circle cx="12" cy="19.5" r="1.2" fill="currentColor" stroke="none" />
        </Trazo>
      );
    case "channel":
      return (
        <Trazo size={size}>
          <path d="M4 15.5 16 6" />
          <path d="M8 19 20 9.5" />
        </Trazo>
      );
    case "fib-retracement":
      return (
        <Trazo size={size}>
          <path d="M4 6h16" />
          <path d="M4 12h12" />
          <path d="M4 18h8" />
        </Trazo>
      );
    case "fib-extension":
      return (
        <Trazo size={size}>
          <path d="M4 5h16" />
          <path d="M4 10h13" />
          <path d="M4 15h10" />
          <path d="M4 20h16" />
        </Trazo>
      );
    case "rectangle":
      return (
        <Trazo size={size}>
          <rect x="4.5" y="6.5" width="15" height="11" rx="1" />
        </Trazo>
      );
    case "triangle":
      return (
        <Trazo size={size}>
          <path d="M12 5 20 19H4Z" />
        </Trazo>
      );
    case "ellipse":
      return (
        <Trazo size={size}>
          <ellipse cx="12" cy="12" rx="7.5" ry="5" />
        </Trazo>
      );
    case "text":
      return (
        <Trazo size={size}>
          <path d="M6 6h12" />
          <path d="M12 6v13" />
          <path d="M8.5 19h7" />
        </Trazo>
      );
    case "note":
      return (
        <Trazo size={size}>
          <path d="M7 4.5h7l4 4V20H7Z" />
          <path d="M14 4.5V9h4.5" />
        </Trazo>
      );
    case "long":
      return (
        <Trazo size={size}>
          <path d="M12 19V6" />
          <path d="m7 10 5-5 5 5" />
          <path d="M6 19h12" />
        </Trazo>
      );
    case "short":
      return (
        <Trazo size={size}>
          <path d="M12 5v13" />
          <path d="m7 14 5 5 5-5" />
          <path d="M6 5h12" />
        </Trazo>
      );
    case "measure":
      return (
        <Trazo size={size}>
          <path d="M5 19 19 5" />
          <path d="M5 19h4" />
          <path d="M5 19v-4" />
          <path d="M19 5h-4" />
          <path d="M19 5v4" />
        </Trazo>
      );
    case "extended":
      return (
        <Trazo size={size}>
          <path d="M4 19 20 5" />
          <circle cx="9" cy="14" r="1.2" fill="currentColor" stroke="none" />
          <circle cx="15" cy="8" r="1.2" fill="currentColor" stroke="none" />
        </Trazo>
      );
    case "info-line":
      return (
        <Trazo size={size}>
          <path d="M5 18 19 6" />
          <path d="M14 16h6v4h-6z" />
        </Trazo>
      );
    case "horizontal-ray":
      return (
        <Trazo size={size}>
          <path d="M4 12h16" />
          <circle cx="4" cy="12" r="1.3" fill="currentColor" stroke="none" />
        </Trazo>
      );
    case "crossline":
      return (
        <Trazo size={size}>
          <path d="M4 12h16" />
          <path d="M12 4v16" />
        </Trazo>
      );
    case "pitchfork":
      return (
        <Trazo size={size}>
          <path d="M6 18h8" />
          <path d="M6 18 10 5" />
          <path d="M14 18 14 5" />
          <path d="M10 18 10 5" />
        </Trazo>
      );
    case "fib-channel":
      return (
        <Trazo size={size}>
          <path d="M5 16 17 8" />
          <path d="M7 19 19 11" />
          <path d="M6 17.5 8 17.5" />
        </Trazo>
      );
    case "fib-timezone":
      return (
        <Trazo size={size}>
          <path d="M6 5v14" />
          <path d="M10 5v14" />
          <path d="M15 5v14" />
          <path d="M19 5v14" />
        </Trazo>
      );
    case "circle":
      return (
        <Trazo size={size}>
          <circle cx="12" cy="12" r="7" />
        </Trazo>
      );
    case "arrow":
      return (
        <Trazo size={size}>
          <path d="M5 18 18 6" />
          <path d="M11 6h7v7" />
        </Trazo>
      );
    case "price-label":
      return (
        <Trazo size={size}>
          <path d="M8 8h9l2 4-2 4H8l-2-4Z" />
        </Trazo>
      );
    case "arrow-up":
      return (
        <Trazo size={size}>
          <path d="M12 19V6" />
          <path d="m7 11 5-5 5 5" />
        </Trazo>
      );
    case "arrow-down":
      return (
        <Trazo size={size}>
          <path d="M12 5v13" />
          <path d="m7 13 5 5 5-5" />
        </Trazo>
      );
    case "price-range":
      return (
        <Trazo size={size}>
          <path d="M6 7h12" />
          <path d="M6 17h12" />
          <path d="M12 7v10" />
        </Trazo>
      );
    case "date-range":
      return (
        <Trazo size={size}>
          <path d="M7 5v14" />
          <path d="M17 5v14" />
          <path d="M7 12h10" />
        </Trazo>
      );
    case "date-price-range":
      return (
        <Trazo size={size}>
          <rect x="5" y="6" width="14" height="12" rx="1" />
          <path d="M12 8v8" />
          <path d="M7 12h10" />
        </Trazo>
      );
    case "gann-fan":
      return (
        <Trazo size={size}>
          <path d="M4 20 20 4" />
          <path d="M4 20 20 12" />
          <path d="M4 20 12 4" />
          <path d="M4 20h16" />
        </Trazo>
      );
    case "flag":
      return (
        <Trazo size={size}>
          <path d="M6 21V4" />
          <path d="M6 4h11l-2.5 4L17 12H6" />
        </Trazo>
      );
    case "abcd":
      return (
        <Trazo size={size}>
          <path d="M3 18 9 6l5 8 7-10" />
          <path d="M3 18 14 14" strokeDasharray="2 2" />
        </Trazo>
      );
    case "xabcd":
      return (
        <Trazo size={size}>
          <path d="M3 17 7 5l4 9 5-7 5 12" />
          <path d="M3 17 11 14 21 19" strokeDasharray="2 2" />
        </Trazo>
      );
    case "elliott":
      return (
        <Trazo size={size}>
          <path d="M3 19 7 11l3 4 5-11 2 5 4-5" />
        </Trazo>
      );
    case "head-shoulders":
      return (
        <Trazo size={size}>
          <path d="M2 18 6 10l3 5 3-11 3 11 3-5 4 8" />
          <path d="M5 15h14" strokeDasharray="2 2" />
        </Trazo>
      );
    case "brush":
      return (
        <Trazo size={size}>
          <path d="M20 4 10.5 13.5" />
          <path d="M10.5 13.5c-2-.6-4 .6-4.5 2.6-.3 1.3-1 2.4-2.5 2.9 2.6 1.3 6.8 1 7.8-1.6.5-1.3.2-2.8-.8-3.9Z" />
        </Trazo>
      );
    case "highlighter":
      return (
        <Trazo size={size}>
          <path d="m14.5 4.5 5 5L11 18l-5-5Z" />
          <path d="M6 13 3.5 18.5h4L11 18" />
          <path d="M3 21h18" />
        </Trazo>
      );
    case "arrow-marker":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <path fill="currentColor" d="M4.5 18.2 14 8.7l-2.3-2.3H19v7.3l-2.3-2.3-9.5 9.5Z" />
        </svg>
      );
    case "rotated-rectangle":
      return (
        <Trazo size={size}>
          <path d="m12 3 9 9-9 9-9-9Z" />
        </Trazo>
      );
    case "path":
      return (
        <Trazo size={size}>
          <path d="M3 18 8 9l5 6 6-10" />
          <path d="M15 5h4v4" />
        </Trazo>
      );
    case "polyline":
      return (
        <Trazo size={size}>
          <path d="M4 17 7 6l7 3 6-3-2 12Z" />
          <circle cx="4" cy="17" r="1.2" fill="currentColor" stroke="none" />
          <circle cx="7" cy="6" r="1.2" fill="currentColor" stroke="none" />
          <circle cx="14" cy="9" r="1.2" fill="currentColor" stroke="none" />
        </Trazo>
      );
    case "arc":
      return (
        <Trazo size={size}>
          <path d="M3 18C5 7 19 7 21 18" />
          <path d="M3 18h18" strokeDasharray="2 2" />
        </Trazo>
      );
    case "curve":
      return (
        <Trazo size={size}>
          <path d="M3 18C6 4 15 4 21 12" />
        </Trazo>
      );
    case "double-curve":
      return (
        <Trazo size={size}>
          <path d="M3 16C6 4 10 4 12 12s6 8 9-4" />
        </Trazo>
      );
    case "trend-angle":
      return (
        <Trazo size={size}>
          <path d="M4 19 19 6" />
          <path d="M4 19h16" />
          <path d="M11 19a7 7 0 0 0-1.8-4.7" />
        </Trazo>
      );
    case "flat-top-bottom":
      return (
        <Trazo size={size}>
          <path d="M3 6h18" />
          <path d="M3 18 21 10" />
        </Trazo>
      );
    case "disjoint-channel":
      return (
        <Trazo size={size}>
          <path d="M3 8 21 4" />
          <path d="M3 14 21 20" />
        </Trazo>
      );
    case "anchored-vwap":
      return (
        <Trazo size={size}>
          <path d="M5 4v16" />
          <path d="M5 14c3-1 4-6 7-6s4 4 7 2" />
          <circle cx="5" cy="14" r="1.6" fill="currentColor" stroke="none" />
        </Trazo>
      );
    case "fixed-volume-profile":
      return (
        <Trazo size={size}>
          <path d="M4 3v18M20 3v18" strokeDasharray="2 2" />
          <path d="M4 6h6M4 10h11M4 14h8M4 18h4" />
        </Trazo>
      );
    case "regression":
      return (
        <Trazo size={size}>
          <path d="M3 15 21 7" />
          <path d="M3 10 21 2" strokeDasharray="2 2" />
          <path d="M3 21 21 13" strokeDasharray="2 2" />
        </Trazo>
      );
    case "schiff-pitchfork":
    case "modified-schiff":
      return (
        <Trazo size={size}>
          <path d="M3 15h4" strokeDasharray="2 2" />
          <path d="M7 15 21 9" />
          <path d="M9 7 21 3" />
          <path d="M9 21 21 15" />
          <path d="M9 7v14" />
        </Trazo>
      );
    case "fib-fan":
      return (
        <Trazo size={size}>
          <path d="M3 20 21 4" />
          <path d="M3 20 21 10" />
          <path d="M3 20 21 16" />
          <path d="M3 20h18" />
        </Trazo>
      );
    case "fib-circles":
      return (
        <Trazo size={size}>
          <circle cx="12" cy="12" r="3" />
          <circle cx="12" cy="12" r="6" />
          <circle cx="12" cy="12" r="9" />
        </Trazo>
      );
    case "fib-arcs":
      return (
        <Trazo size={size}>
          <path d="M6 20a6 6 0 0 1 12 0" />
          <path d="M2 20a10 10 0 0 1 20 0" />
          <path d="M12 20 18 9" />
        </Trazo>
      );
    case "gann-box":
      return (
        <Trazo size={size}>
          <rect x="3.5" y="3.5" width="17" height="17" rx="1" />
          <path d="M9 3.5v17M15 3.5v17M3.5 9h17M3.5 15h17" strokeDasharray="1.5 1.5" />
        </Trazo>
      );
    case "cypher":
      return (
        <Trazo size={size}>
          <path d="M3 18 8 6l3 7 5-9 5 14" />
          <path d="M3 18 11 13" strokeDasharray="2 2" />
        </Trazo>
      );
    case "three-drives":
      return (
        <Trazo size={size}>
          <path d="M2 20 6 13l2 3 4-8 2 3 5-8" />
        </Trazo>
      );
    case "triangle-pattern":
      return (
        <Trazo size={size}>
          <path d="M3 5 8 18l5-10 4 7 4-4" />
          <path d="M3 5l18 6M8 18l13-7" strokeDasharray="2 2" />
        </Trazo>
      );
    case "elliott-correction":
      return (
        <Trazo size={size}>
          <path d="M3 5 9 15l4-5 8 10" />
        </Trazo>
      );
    case "elliott-triangle":
      return (
        <Trazo size={size}>
          <path d="M2 4 6 19l3-12 3 9 3-6 3 4 4-2" />
        </Trazo>
      );
    case "elliott-combo":
      return (
        <Trazo size={size}>
          <path d="M3 5 9 14l4-4 8 9" />
          <path d="M9 14h4" strokeDasharray="2 2" />
        </Trazo>
      );
    case "callout":
      return (
        <Trazo size={size}>
          <path d="M4 4h16v11H11l-5 5v-5H4Z" />
          <path d="M8 8.5h8M8 11.5h5" />
        </Trazo>
      );
    case "zoom":
      return (
        <Trazo size={size}>
          <circle cx="10.5" cy="10.5" r="6.5" />
          <path d="m15.5 15.5 5 5" />
          <path d="M10.5 7.5v6M7.5 10.5h6" />
        </Trazo>
      );
    case "icon-heart":
      return (
        <Trazo size={size}>
          <path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10Z" />
        </Trazo>
      );
    case "icon-star":
      return (
        <Trazo size={size}>
          <path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8Z" />
        </Trazo>
      );
    case "icon-check":
      return (
        <Trazo size={size}>
          <path d="m5 12.5 4.5 4.5L19 7.5" />
        </Trazo>
      );
    case "icon-cross":
      return (
        <Trazo size={size}>
          <path d="M6 6l12 12M18 6 6 18" />
        </Trazo>
      );
    case "icon-thumb-up":
    case "icon-thumb-down":
      return (
        <Trazo size={size}>
          <g transform={id === "icon-thumb-down" ? tr("rotate(180 12 12)") : undefined}>
            <path d="M7 11v9H4v-9Z" />
            <path d="M7 11l4-7c1.5 0 2.5 1 2.2 2.6L12.6 10H19a1.6 1.6 0 0 1 1.6 1.9l-1.3 6.6A2 2 0 0 1 17.3 20H7" />
          </g>
        </Trazo>
      );
    case "icon-fire":
      return (
        <Trazo size={size}>
          <path d="M12 21c-3.9 0-6.5-2.6-6.5-6 0-4 3.5-5.5 3.5-10 3 1.5 4.5 4 4.5 6.5 1-.7 1.6-1.8 1.8-3 2 1.6 3.2 4 3.2 6.5 0 3.4-2.6 6-6.5 6Z" />
        </Trazo>
      );
    case "icon-rocket":
      return (
        <Trazo size={size}>
          <path d="M14 4c3 0 6 3 6 6l-8 8-6-6Z" />
          <path d="M8 12H4l3-3h4M12 16v4l3-3v-4" />
          <circle cx="15" cy="9" r="1.5" />
        </Trazo>
      );
    case "icon-bell":
      return (
        <Trazo size={size}>
          <path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15Z" />
          <path d="M10 20.5a2 2 0 0 0 4 0" />
        </Trazo>
      );
    case "icon-warning":
      return (
        <Trazo size={size}>
          <path d="M12 3.5 21.5 20h-19Z" />
          <path d="M12 9.5v5M12 17.5v.01" />
        </Trazo>
      );
    case "icon-money":
      return (
        <Trazo size={size}>
          <circle cx="12" cy="12" r="8.5" />
          <path d="M14.8 9c-.5-1-1.5-1.5-2.8-1.5-1.6 0-2.8.8-2.8 2.1 0 3 5.8 1.6 5.8 4.6 0 1.3-1.3 2.3-3 2.3-1.4 0-2.5-.6-3-1.6M12 6v1.5M12 16.5V18" />
        </Trazo>
      );
    case "icon-target":
      return (
        <Trazo size={size}>
          <circle cx="12" cy="12" r="8.5" />
          <circle cx="12" cy="12" r="5" />
          <circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none" />
        </Trazo>
      );
    default: {
      const nunca: never = id;
      return nunca;
    }
  }
}

/** Regla de la parte baja de la barra de dibujo (herramienta «Medir»). */
export function IconoRegla({ size = 18 }: { size?: number }) {
  return (
    <Trazo size={size}>
      <path d="m3.5 15.5 12-12 5 5-12 12Z" />
      <path d="m7 12 2 2M9.5 9.5l1.5 1.5M12 7l2 2M14.5 4.5 16 6" />
    </Trazo>
  );
}

export function IconoTipo({ id, size = 18 }: { id: TipoGraficoId; size?: number }) {
  if (id === "bars") {
    return (
      <Trazo size={size}>
        <path d="M7 5v14" />
        <path d="M5 8h2" />
        <path d="M7 15h2" />
        <path d="M12 4v13" />
        <path d="M10 7h2" />
        <path d="M12 14h2" />
        <path d="M17 7v12" />
        <path d="M15 10h2" />
        <path d="M17 16h2" />
      </Trazo>
    );
  }
  if (id === "line") {
    return (
      <Trazo size={size}>
        <path d="M4 16 9 11l4 3 7-8" />
      </Trazo>
    );
  }
  if (id === "area" || id === "baseline") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 17 9 11l4 3 7-8v10H4Z" fill="currentColor" opacity="0.35" />
        <path
          d="M4 17 9 11l4 3 7-8"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  const hueca = id === "hollow";
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M8 3.5v17M16 4v16" stroke="currentColor" strokeWidth="1.4" />
      <rect x="6" y="8" width="4" height="8" fill={hueca ? "none" : "currentColor"} stroke="currentColor" strokeWidth="1.3" />
      <rect x="14" y="7" width="4" height="7" fill="currentColor" />
    </svg>
  );
}

export function IconoDeshacer({ size = 18 }: { size?: number }) {
  return (
    <Trazo size={size}>
      <path d="M8 8h7a5 5 0 1 1 0 10H9" />
      <path d="M8 8 11.5 4.8" />
      <path d="M8 8l3.5 3.2" />
    </Trazo>
  );
}

export function IconoRehacer({ size = 18 }: { size?: number }) {
  return (
    <Trazo size={size}>
      <path d="M16 8H9a5 5 0 1 0 0 10h6" />
      <path d="M16 8 12.5 4.8" />
      <path d="M16 8l-3.5 3.2" />
    </Trazo>
  );
}

export function IconoMas({ size = 18 }: { size?: number }) {
  return (
    <Trazo size={size}>
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </Trazo>
  );
}

export function IconoIndicadores({ size = 18 }: { size?: number }) {
  return (
    <Trazo size={size}>
      <path d="M4 16 8 8l4 8" />
      <path d="M5.6 13h4.8" />
      <path d="M15 8h5" />
      <path d="M15 12h4" />
      <path d="M15 16h5" />
    </Trazo>
  );
}

export function IconoEngranaje({ size = 18 }: { size?: number }) {
  return (
    <Trazo size={size}>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3.5v2.2M12 18.3V20.5M3.5 12h2.2M18.3 12H20.5M5.8 5.8l1.6 1.6M16.6 16.6l1.6 1.6M18.2 5.8l-1.6 1.6M7.4 16.6 5.8 18.2" />
    </Trazo>
  );
}

export function IconoPantalla({ size = 18, salir = false }: { size?: number; salir?: boolean }) {
  if (salir) {
    return (
      <Trazo size={size}>
        <path d="M9 4v5H4" />
        <path d="M15 9h5V4" />
        <path d="M15 20v-5h5" />
        <path d="M4 15h5v5" />
      </Trazo>
    );
  }
  return (
    <Trazo size={size}>
      <path d="M4 9V4h5" />
      <path d="M15 4h5v5" />
      <path d="M20 15v5h-5" />
      <path d="M9 20H4v-5" />
    </Trazo>
  );
}

export function IconoChevron({ size = 14 }: { size?: number }) {
  return (
    <Trazo size={size}>
      <path d="m7 10 5 5 5-5" />
    </Trazo>
  );
}

export function IconoCheck({ size = 16 }: { size?: number }) {
  return (
    <Trazo size={size}>
      <path d="m5 12 4.5 4.5L19 7" />
    </Trazo>
  );
}

export function IconoCerrar({ size = 16 }: { size?: number }) {
  return (
    <Trazo size={size}>
      <path d="M6 6 18 18" />
      <path d="M18 6 6 18" />
    </Trazo>
  );
}

export function IconoBuscar({ size = 16 }: { size?: number }) {
  return (
    <Trazo size={size}>
      <circle cx="11" cy="11" r="6" />
      <path d="m16 16 4 4" />
    </Trazo>
  );
}

export function IconoEstrella({ size = 16, llena = false }: { size?: number; llena?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="m12 3.8 2.4 5 5.5.7-4 3.8.9 5.4L12 16.2 7.2 18.7l.9-5.4-4-3.8 5.5-.7Z"
        fill={llena ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function IconoIman({ size = 18 }: { size?: number }) {
  return (
    <Trazo size={size}>
      <path d="M7 13V9a5 5 0 0 1 10 0v4" />
      <path d="M7 13H4V9" />
      <path d="M17 13h3V9" />
      <path d="M7 13v2" />
      <path d="M17 13v2" />
    </Trazo>
  );
}

export function IconoLapiz({ size = 18 }: { size?: number }) {
  return (
    <Trazo size={size}>
      <path d="M4 20 8 19 19 8l-3-3L5 16Z" />
      <path d="m14 7 3 3" />
    </Trazo>
  );
}

export function IconoOjo({ size = 18, cerrado = false }: { size?: number; cerrado?: boolean }) {
  return (
    <Trazo size={size}>
      <path d="M2.5 12S6 6.5 12 6.5 21.5 12 21.5 12 18 17.5 12 17.5 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="2.3" />
      {cerrado ? <path d="M4 4 20 20" /> : null}
    </Trazo>
  );
}

export function IconoPapelera({ size = 18 }: { size?: number }) {
  return (
    <Trazo size={size}>
      <path d="M5 8h14" />
      <path d="M9 8V5.5h6V8" />
      <path d="m7 8 .8 11h8.4L17 8" />
    </Trazo>
  );
}

export function IconoCandado({ size = 18, abierto = false }: { size?: number; abierto?: boolean }) {
  return (
    <Trazo size={size}>
      <rect x="5.5" y="10.5" width="13" height="9.5" rx="1.5" />
      <path d={abierto ? "M8.5 10.5V7.5a3.5 3.5 0 0 1 6.8-1.2" : "M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3"} />
    </Trazo>
  );
}

export function IconoCapas({ size = 18 }: { size?: number }) {
  return (
    <Trazo size={size}>
      <path d="M12 4 3.5 8.5 12 13l8.5-4.5Z" />
      <path d="m3.5 12.5 8.5 4.5 8.5-4.5" />
      <path d="m3.5 16 8.5 4.5 8.5-4.5" />
    </Trazo>
  );
}

export function IconoCopiar({ size = 18 }: { size?: number }) {
  return (
    <Trazo size={size}>
      <rect x="8.5" y="8.5" width="11" height="11" rx="1.5" />
      <path d="M15.5 8.5V6a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5" />
    </Trazo>
  );
}

export function IconoMover({ size = 18 }: { size?: number }) {
  return (
    <Trazo size={size}>
      <path d="M12 3v18M3 12h18" />
      <path d="m9 6 3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3" />
    </Trazo>
  );
}
