export type Pais =
  | "Estados Unidos"
  | "Canadá"
  | "España"
  | "Francia"
  | "Alemania"
  | "Italia"
  | "Reino Unido"
  | "Suiza";

export interface Simbolo {
  ticker: string;
  nombre: string;
  mercado: string;
  pais: Pais;
}

export const PAISES: Pais[] = [
  "Estados Unidos",
  "Canadá",
  "España",
  "Francia",
  "Alemania",
  "Italia",
  "Reino Unido",
  "Suiza",
];

export const SIMBOLOS: Simbolo[] = [
  { ticker: "AAPL", nombre: "Apple", mercado: "NASDAQ", pais: "Estados Unidos" },
  { ticker: "MSFT", nombre: "Microsoft", mercado: "NASDAQ", pais: "Estados Unidos" },
  { ticker: "NVDA", nombre: "NVIDIA", mercado: "NASDAQ", pais: "Estados Unidos" },
  { ticker: "AMZN", nombre: "Amazon", mercado: "NASDAQ", pais: "Estados Unidos" },
  { ticker: "GOOGL", nombre: "Alphabet", mercado: "NASDAQ", pais: "Estados Unidos" },
  { ticker: "META", nombre: "Meta Platforms", mercado: "NASDAQ", pais: "Estados Unidos" },
  { ticker: "TSLA", nombre: "Tesla", mercado: "NASDAQ", pais: "Estados Unidos" },
  { ticker: "AVGO", nombre: "Broadcom", mercado: "NASDAQ", pais: "Estados Unidos" },
  { ticker: "NFLX", nombre: "Netflix", mercado: "NASDAQ", pais: "Estados Unidos" },
  { ticker: "AMD", nombre: "Advanced Micro Devices", mercado: "NASDAQ", pais: "Estados Unidos" },
  { ticker: "JPM", nombre: "JPMorgan Chase", mercado: "NYSE", pais: "Estados Unidos" },
  { ticker: "V", nombre: "Visa", mercado: "NYSE", pais: "Estados Unidos" },
  { ticker: "JNJ", nombre: "Johnson & Johnson", mercado: "NYSE", pais: "Estados Unidos" },
  { ticker: "XOM", nombre: "Exxon Mobil", mercado: "NYSE", pais: "Estados Unidos" },
  { ticker: "UNH", nombre: "UnitedHealth", mercado: "NYSE", pais: "Estados Unidos" },
  { ticker: "COST", nombre: "Costco", mercado: "NASDAQ", pais: "Estados Unidos" },

  { ticker: "RY.TO", nombre: "Royal Bank of Canada", mercado: "TSX", pais: "Canadá" },
  { ticker: "TD.TO", nombre: "Toronto-Dominion Bank", mercado: "TSX", pais: "Canadá" },
  { ticker: "SHOP.TO", nombre: "Shopify", mercado: "TSX", pais: "Canadá" },
  { ticker: "ENB.TO", nombre: "Enbridge", mercado: "TSX", pais: "Canadá" },
  { ticker: "CNQ.TO", nombre: "Canadian Natural Resources", mercado: "TSX", pais: "Canadá" },
  { ticker: "BNS.TO", nombre: "Bank of Nova Scotia", mercado: "TSX", pais: "Canadá" },
  { ticker: "BCE.TO", nombre: "BCE", mercado: "TSX", pais: "Canadá" },
  { ticker: "TRI.TO", nombre: "Thomson Reuters", mercado: "TSX", pais: "Canadá" },

  { ticker: "SAN.MC", nombre: "Banco Santander", mercado: "BME", pais: "España" },
  { ticker: "BBVA.MC", nombre: "BBVA", mercado: "BME", pais: "España" },
  { ticker: "ITX.MC", nombre: "Inditex", mercado: "BME", pais: "España" },
  { ticker: "TEF.MC", nombre: "Telefónica", mercado: "BME", pais: "España" },
  { ticker: "IBE.MC", nombre: "Iberdrola", mercado: "BME", pais: "España" },
  { ticker: "REP.MC", nombre: "Repsol", mercado: "BME", pais: "España" },
  { ticker: "AMS.MC", nombre: "Amadeus", mercado: "BME", pais: "España" },
  { ticker: "CABK.MC", nombre: "CaixaBank", mercado: "BME", pais: "España" },
  { ticker: "FER.MC", nombre: "Ferrovial", mercado: "BME", pais: "España" },

  { ticker: "MC.PA", nombre: "LVMH", mercado: "Euronext", pais: "Francia" },
  { ticker: "OR.PA", nombre: "L'Oréal", mercado: "Euronext", pais: "Francia" },
  { ticker: "TTE.PA", nombre: "TotalEnergies", mercado: "Euronext", pais: "Francia" },
  { ticker: "SAN.PA", nombre: "Sanofi", mercado: "Euronext", pais: "Francia" },
  { ticker: "AIR.PA", nombre: "Airbus", mercado: "Euronext", pais: "Francia" },
  { ticker: "BNP.PA", nombre: "BNP Paribas", mercado: "Euronext", pais: "Francia" },
  { ticker: "AI.PA", nombre: "Air Liquide", mercado: "Euronext", pais: "Francia" },
  { ticker: "RMS.PA", nombre: "Hermès", mercado: "Euronext", pais: "Francia" },

  { ticker: "SAP.DE", nombre: "SAP", mercado: "Xetra", pais: "Alemania" },
  { ticker: "SIE.DE", nombre: "Siemens", mercado: "Xetra", pais: "Alemania" },
  { ticker: "ALV.DE", nombre: "Allianz", mercado: "Xetra", pais: "Alemania" },
  { ticker: "BMW.DE", nombre: "BMW", mercado: "Xetra", pais: "Alemania" },
  { ticker: "MBG.DE", nombre: "Mercedes-Benz", mercado: "Xetra", pais: "Alemania" },
  { ticker: "DTE.DE", nombre: "Deutsche Telekom", mercado: "Xetra", pais: "Alemania" },
  { ticker: "VOW3.DE", nombre: "Volkswagen", mercado: "Xetra", pais: "Alemania" },
  { ticker: "BAS.DE", nombre: "BASF", mercado: "Xetra", pais: "Alemania" },

  { ticker: "ENI.MI", nombre: "Eni", mercado: "Borsa Italiana", pais: "Italia" },
  { ticker: "ISP.MI", nombre: "Intesa Sanpaolo", mercado: "Borsa Italiana", pais: "Italia" },
  { ticker: "UCG.MI", nombre: "UniCredit", mercado: "Borsa Italiana", pais: "Italia" },
  { ticker: "ENEL.MI", nombre: "Enel", mercado: "Borsa Italiana", pais: "Italia" },
  { ticker: "RACE.MI", nombre: "Ferrari", mercado: "Borsa Italiana", pais: "Italia" },
  { ticker: "STM.MI", nombre: "STMicroelectronics", mercado: "Borsa Italiana", pais: "Italia" },

  { ticker: "SHEL.L", nombre: "Shell", mercado: "LSE", pais: "Reino Unido" },
  { ticker: "AZN.L", nombre: "AstraZeneca", mercado: "LSE", pais: "Reino Unido" },
  { ticker: "HSBA.L", nombre: "HSBC", mercado: "LSE", pais: "Reino Unido" },
  { ticker: "ULVR.L", nombre: "Unilever", mercado: "LSE", pais: "Reino Unido" },
  { ticker: "BP.L", nombre: "BP", mercado: "LSE", pais: "Reino Unido" },
  { ticker: "GSK.L", nombre: "GSK", mercado: "LSE", pais: "Reino Unido" },
  { ticker: "DGE.L", nombre: "Diageo", mercado: "LSE", pais: "Reino Unido" },
  { ticker: "RIO.L", nombre: "Rio Tinto", mercado: "LSE", pais: "Reino Unido" },

  { ticker: "NESN.SW", nombre: "Nestlé", mercado: "SIX", pais: "Suiza" },
  { ticker: "NOVN.SW", nombre: "Novartis", mercado: "SIX", pais: "Suiza" },
  { ticker: "ROG.SW", nombre: "Roche", mercado: "SIX", pais: "Suiza" },
  { ticker: "UBSG.SW", nombre: "UBS", mercado: "SIX", pais: "Suiza" },
  { ticker: "ABBN.SW", nombre: "ABB", mercado: "SIX", pais: "Suiza" },
  { ticker: "CFR.SW", nombre: "Richemont", mercado: "SIX", pais: "Suiza" },
];

const PALETA = ["#5b3cc4", "#089981", "#f23645", "#ff9800", "#2962ff", "#e040fb", "#00897b", "#8d6e63"];

export function colorDeTicker(ticker: string): string {
  let indice = 0;
  for (const caracter of ticker) indice = (indice + caracter.charCodeAt(0)) % PALETA.length;
  return PALETA[indice] ?? PALETA[0];
}

const CLAVE_VISTOS = "vistalocal.simbolos.vistos";
const vistos = new Map<string, Simbolo>();

function cargarVistos() {
  try {
    const lista = JSON.parse(localStorage.getItem(CLAVE_VISTOS) || "[]") as Simbolo[];
    if (!Array.isArray(lista)) return;
    for (const simbolo of lista) {
      if (simbolo?.ticker && simbolo.nombre && simbolo.pais) vistos.set(simbolo.ticker, simbolo);
    }
  } catch {
    // El catálogo fijo sigue disponible.
  }
}

cargarVistos();

export function recordarSimbolo(simbolo: Simbolo) {
  vistos.set(simbolo.ticker, simbolo);
  try {
    const lista = [...vistos.values()].slice(-300);
    localStorage.setItem(CLAVE_VISTOS, JSON.stringify(lista));
  } catch {
    // La memoria de esta sesión conserva el nombre.
  }
}

export function obtenerSimbolo(ticker: string): Simbolo | undefined {
  return SIMBOLOS.find((simbolo) => simbolo.ticker === ticker) ?? vistos.get(ticker);
}

export function filtrarSimbolos(consulta: string, pais?: Pais): Simbolo[] {
  const texto = consulta.trim().toLowerCase();
  return SIMBOLOS.filter((simbolo) => {
    if (pais && simbolo.pais !== pais) return false;
    if (!texto) return true;
    return (
      simbolo.ticker.toLowerCase().includes(texto) ||
      simbolo.nombre.toLowerCase().includes(texto) ||
      simbolo.mercado.toLowerCase().includes(texto) ||
      simbolo.pais.toLowerCase().includes(texto)
    );
  });
}
