import { almacen } from "@/lib/almacen";
import { NOMBRES_LISTAS } from "@/data/listas";
export type Pais =
  | "Estados Unidos"
  | "Canadá"
  | "España"
  | "Francia"
  | "Alemania"
  | "Italia"
  | "Reino Unido"
  | "Suiza"
  | "Europa"
  | "Países Bajos"
  | "Bélgica"
  | "Portugal"
  | "Irlanda"
  | "Austria"
  | "Suecia"
  | "Dinamarca"
  | "Finlandia"
  | "Noruega"
  | "Polonia"
  | "Turquía"
  | "Israel"
  | "Egipto"
  | "Sudáfrica"
  | "Japón"
  | "China"
  | "Hong Kong"
  | "India"
  | "Corea del Sur"
  | "Taiwán"
  | "Singapur"
  | "Malasia"
  | "Indonesia"
  | "Tailandia"
  | "Australia"
  | "Nueva Zelanda"
  | "Brasil"
  | "México"
  | "Argentina";

/** Clase de activo, como las pestañas del buscador de TradingView. */
export type TipoSimbolo = "accion" | "indice" | "etf" | "divisa" | "cripto" | "futuro";

export const TIPOS_SIMBOLO: { id: TipoSimbolo; nombre: string; singular: string }[] = [
  { id: "accion", nombre: "Acciones", singular: "Acción" },
  { id: "indice", nombre: "Índices", singular: "Índice" },
  { id: "etf", nombre: "ETF", singular: "ETF" },
  { id: "divisa", nombre: "Divisas", singular: "Divisa" },
  { id: "cripto", nombre: "Cripto", singular: "Cripto" },
  { id: "futuro", nombre: "Futuros", singular: "Futuro" },
];

export interface Simbolo {
  ticker: string;
  nombre: string;
  mercado: string;
  /** País o región; las divisas, criptomonedas y futuros no tienen. */
  pais?: Pais;
  /** Si falta, es una acción (así eran los símbolos guardados antes). */
  tipo?: TipoSimbolo;
  /** Otros nombres por los que se busca (antiguos o populares: «Red Eléctrica» → Redeia). */
  alias?: string[];
}

export function tipoDe(simbolo: Simbolo): TipoSimbolo {
  return simbolo.tipo ?? "accion";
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
  "Europa",
  "Países Bajos",
  "Bélgica",
  "Portugal",
  "Irlanda",
  "Austria",
  "Suecia",
  "Dinamarca",
  "Finlandia",
  "Noruega",
  "Polonia",
  "Turquía",
  "Israel",
  "Egipto",
  "Sudáfrica",
  "Japón",
  "China",
  "Hong Kong",
  "India",
  "Corea del Sur",
  "Taiwán",
  "Singapur",
  "Malasia",
  "Indonesia",
  "Tailandia",
  "Australia",
  "Nueva Zelanda",
  "Brasil",
  "México",
  "Argentina",
];

const indice = (ticker: string, nombre: string, pais: Pais, mercado: string = pais): Simbolo => ({
  ticker,
  nombre,
  mercado,
  pais,
  tipo: "indice",
});

/** Índices de todo el mundo (todos comprobados en Yahoo Finance). */
const INDICES: Simbolo[] = [
  indice("^GSPC", "S&P 500", "Estados Unidos", "S&P"),
  indice("^DJI", "Dow Jones Industrial", "Estados Unidos", "Dow Jones"),
  indice("^IXIC", "Nasdaq Composite", "Estados Unidos", "NASDAQ"),
  indice("^NDX", "Nasdaq 100", "Estados Unidos", "NASDAQ"),
  indice("^RUT", "Russell 2000", "Estados Unidos", "Russell"),
  indice("^RUI", "Russell 1000", "Estados Unidos", "Russell"),
  indice("^RUA", "Russell 3000", "Estados Unidos", "Russell"),
  indice("^SP400", "S&P MidCap 400", "Estados Unidos", "S&P"),
  indice("^SP600", "S&P SmallCap 600", "Estados Unidos", "S&P"),
  indice("^SPXEW", "S&P 500 Equal Weight", "Estados Unidos", "S&P"),
  indice("^NYA", "NYSE Composite", "Estados Unidos", "NYSE"),
  indice("^DJT", "Dow Jones Transportes", "Estados Unidos", "Dow Jones"),
  indice("^DJU", "Dow Jones Utilities", "Estados Unidos", "Dow Jones"),
  indice("^SOX", "PHLX Semiconductores", "Estados Unidos", "NASDAQ"),
  indice("^VIX", "VIX (volatilidad S&P 500)", "Estados Unidos", "Cboe"),
  indice("^VXN", "VXN (volatilidad Nasdaq 100)", "Estados Unidos", "Cboe"),
  indice("^TNX", "Bono EE. UU. 10 años (rentabilidad)", "Estados Unidos", "Cboe"),
  indice("^FVX", "Bono EE. UU. 5 años (rentabilidad)", "Estados Unidos", "Cboe"),
  indice("^TYX", "Bono EE. UU. 30 años (rentabilidad)", "Estados Unidos", "Cboe"),
  indice("^IRX", "Letra EE. UU. 13 semanas (rentabilidad)", "Estados Unidos", "Cboe"),
  indice("DX-Y.NYB", "Índice dólar (DXY)", "Estados Unidos", "ICE"),
  indice("^GSPTSE", "S&P/TSX Composite", "Canadá", "TSX"),
  indice("^IBEX", "IBEX 35", "España", "BME"),
  indice("^FCHI", "CAC 40", "Francia", "Euronext"),
  indice("^GDAXI", "DAX 40", "Alemania", "Xetra"),
  indice("^MDAXI", "MDAX", "Alemania", "Xetra"),
  indice("FTSEMIB.MI", "FTSE MIB", "Italia", "Borsa"),
  indice("^FTSE", "FTSE 100", "Reino Unido", "LSE"),
  indice("^FTMC", "FTSE 250", "Reino Unido", "LSE"),
  indice("^SSMI", "SMI", "Suiza", "SIX"),
  indice("^STOXX50E", "Euro Stoxx 50", "Europa", "STOXX"),
  indice("^STOXX", "Stoxx Europe 600", "Europa", "STOXX"),
  indice("^AEX", "AEX", "Países Bajos", "Euronext"),
  indice("^BFX", "BEL 20", "Bélgica", "Euronext"),
  indice("PSI20.LS", "PSI 20", "Portugal", "Euronext"),
  indice("^ISEQ", "ISEQ All Share", "Irlanda", "Euronext"),
  indice("^ATX", "ATX", "Austria", "Viena"),
  indice("^OMX", "OMX Stockholm 30", "Suecia", "Nasdaq Nordic"),
  indice("^OMXC25", "OMX Copenhague 25", "Dinamarca", "Nasdaq Nordic"),
  indice("^OMXH25", "OMX Helsinki 25", "Finlandia", "Nasdaq Nordic"),
  indice("OBX.OL", "OBX", "Noruega", "Oslo"),
  indice("WIG20.WA", "WIG20", "Polonia", "Varsovia"),
  indice("XU100.IS", "BIST 100", "Turquía", "Estambul"),
  indice("^TA125.TA", "TA-125", "Israel", "Tel Aviv"),
  indice("^CASE30", "EGX 30", "Egipto", "El Cairo"),
  indice("^J203.JO", "JSE All Share", "Sudáfrica", "Johannesburgo"),
  indice("^N225", "Nikkei 225", "Japón", "Tokio"),
  indice("^N300", "Nikkei 300", "Japón", "Tokio"),
  indice("000001.SS", "SSE Composite (Shanghái)", "China", "Shanghái"),
  indice("399001.SZ", "SZSE Component (Shenzhen)", "China", "Shenzhen"),
  indice("000300.SS", "CSI 300", "China", "Shanghái"),
  indice("^HSI", "Hang Seng", "Hong Kong", "HKEX"),
  indice("^HSCE", "Hang Seng China Enterprises", "Hong Kong", "HKEX"),
  indice("^BSESN", "Sensex", "India", "BSE"),
  indice("^NSEI", "Nifty 50", "India", "NSE"),
  indice("^NSEBANK", "Nifty Bank", "India", "NSE"),
  indice("^KS11", "KOSPI", "Corea del Sur", "KRX"),
  indice("^TWII", "TAIEX", "Taiwán", "TWSE"),
  indice("^STI", "Straits Times", "Singapur", "SGX"),
  indice("^KLSE", "FTSE Bursa Malaysia KLCI", "Malasia", "Bursa"),
  indice("^JKSE", "IDX Composite", "Indonesia", "IDX"),
  indice("^SET.BK", "SET", "Tailandia", "SET"),
  indice("^AXJO", "S&P/ASX 200", "Australia", "ASX"),
  indice("^NZ50", "S&P/NZX 50", "Nueva Zelanda", "NZX"),
  indice("^BVSP", "Ibovespa", "Brasil", "B3"),
  indice("^MXX", "S&P/BMV IPC", "México", "BMV"),
  indice("^MERV", "Merval", "Argentina", "BYMA"),
];

/** Otros activos populares; el resto se encuentra buscando en Yahoo. */
const OTROS: Simbolo[] = [
  { ticker: "SPY", nombre: "SPDR S&P 500 ETF", mercado: "NYSE Arca", pais: "Estados Unidos", tipo: "etf" },
  { ticker: "VOO", nombre: "Vanguard S&P 500 ETF", mercado: "NYSE Arca", pais: "Estados Unidos", tipo: "etf" },
  { ticker: "QQQ", nombre: "Invesco QQQ (Nasdaq 100)", mercado: "NASDAQ", pais: "Estados Unidos", tipo: "etf" },
  { ticker: "DIA", nombre: "SPDR Dow Jones ETF", mercado: "NYSE Arca", pais: "Estados Unidos", tipo: "etf" },
  { ticker: "IWM", nombre: "iShares Russell 2000 ETF", mercado: "NYSE Arca", pais: "Estados Unidos", tipo: "etf" },
  { ticker: "VGK", nombre: "Vanguard FTSE Europe ETF", mercado: "NYSE Arca", pais: "Estados Unidos", tipo: "etf" },
  { ticker: "EWP", nombre: "iShares MSCI Spain ETF", mercado: "NYSE Arca", pais: "Estados Unidos", tipo: "etf" },
  { ticker: "GLD", nombre: "SPDR Gold Shares (oro)", mercado: "NYSE Arca", pais: "Estados Unidos", tipo: "etf" },
  { ticker: "TLT", nombre: "iShares bonos EE. UU. 20+ años", mercado: "NASDAQ", pais: "Estados Unidos", tipo: "etf" },
  { ticker: "EURUSD=X", nombre: "EUR/USD · Euro / Dólar", mercado: "Divisas", tipo: "divisa" },
  { ticker: "GBPUSD=X", nombre: "GBP/USD · Libra / Dólar", mercado: "Divisas", tipo: "divisa" },
  { ticker: "USDJPY=X", nombre: "USD/JPY · Dólar / Yen", mercado: "Divisas", tipo: "divisa" },
  { ticker: "EURGBP=X", nombre: "EUR/GBP · Euro / Libra", mercado: "Divisas", tipo: "divisa" },
  { ticker: "EURCHF=X", nombre: "EUR/CHF · Euro / Franco suizo", mercado: "Divisas", tipo: "divisa" },
  { ticker: "BTC-USD", nombre: "Bitcoin", mercado: "Cripto", tipo: "cripto" },
  { ticker: "ETH-USD", nombre: "Ethereum", mercado: "Cripto", tipo: "cripto" },
  { ticker: "SOL-USD", nombre: "Solana", mercado: "Cripto", tipo: "cripto" },
  { ticker: "XRP-USD", nombre: "XRP", mercado: "Cripto", tipo: "cripto" },
  { ticker: "GC=F", nombre: "Oro (futuro)", mercado: "COMEX", tipo: "futuro" },
  { ticker: "SI=F", nombre: "Plata (futuro)", mercado: "COMEX", tipo: "futuro" },
  { ticker: "HG=F", nombre: "Cobre (futuro)", mercado: "COMEX", tipo: "futuro" },
  { ticker: "CL=F", nombre: "Petróleo WTI (futuro)", mercado: "NYMEX", tipo: "futuro" },
  { ticker: "BZ=F", nombre: "Petróleo Brent (futuro)", mercado: "NYMEX", tipo: "futuro" },
  { ticker: "NG=F", nombre: "Gas natural (futuro)", mercado: "NYMEX", tipo: "futuro" },
  { ticker: "ES=F", nombre: "E-mini S&P 500 (futuro)", mercado: "CME", tipo: "futuro" },
  { ticker: "NQ=F", nombre: "E-mini Nasdaq 100 (futuro)", mercado: "CME", tipo: "futuro" },
];

const BASE: Simbolo[] = [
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
  ...INDICES,
  ...OTROS,
];

const PALETA = ["#5b3cc4", "#089981", "#f23645", "#ff9800", "#2962ff", "#e040fb", "#00897b", "#8d6e63"];

/** Nombres antiguos o populares, para encontrar empresas que han cambiado de nombre. */
const ALIAS: Record<string, string[]> = {
  "RED.MC": ["Red Eléctrica", "Red Electrica de España", "REE"],
  "NTGY.MC": ["Gas Natural", "Gas Natural Fenosa"],
  "ELE.MC": ["Endesa"],
  "IAG.MC": ["Iberia", "British Airways", "Vueling"],
  "ANE.MC": ["Acciona Energía"],
  "MRL.MC": ["Merlin Properties"],
  "COL.MC": ["Inmobiliaria Colonial"],
  "SAB.MC": ["Banco Sabadell"],
  "BKT.MC": ["Bankinter"],
  "MTS.MC": ["ArcelorMittal", "Arcelor"],
  "ITX.MC": ["Zara"],
  "CABK.MC": ["La Caixa", "Bankia"],
  "FER.MC": ["Ferrovial"],
  "AENA.MC": ["Aeropuertos"],
  "META": ["Facebook", "Instagram", "WhatsApp"],
  "GOOGL": ["Google", "YouTube"],
  "GOOG": ["Google"],
  "BRK-B": ["Berkshire Hathaway", "Warren Buffett"],
  "MBG.DE": ["Daimler", "Mercedes-Benz", "Mercedes"],
  "DHL.DE": ["Deutsche Post"],
  "STLAM.MI": ["Fiat", "Peugeot", "Stellantis"],
  "RACE.MI": ["Ferrari"],
  "ROG.SW": ["Roche"],
  "CFR.SW": ["Cartier"],
  "MC.PA": ["Louis Vuitton", "LVMH"],
  "OR.PA": ["L'Oréal", "Loreal"],
  "TTE.PA": ["Total"],
};

/** Mercado y país según el sufijo del ticker de Yahoo. */
const SUFIJOS: [string, string, Pais][] = [
  [".MC", "BME", "España"],
  [".DE", "XETRA", "Alemania"],
  [".PA", "Euronext París", "Francia"],
  [".MI", "Borsa Italiana", "Italia"],
  [".SW", "SIX", "Suiza"],
  [".AS", "Euronext Ámsterdam", "Países Bajos"],
  [".LS", "Euronext Lisboa", "Portugal"],
  [".L", "LSE", "Reino Unido"],
  [".BR", "Euronext Bruselas", "Bélgica"],
  [".HE", "Nasdaq Helsinki", "Finlandia"],
];

/** Catálogo local: los símbolos destacados más todas las empresas de las listas del escáner (≈ 800). */
export const SIMBOLOS: Simbolo[] = (() => {
  const lista = [...BASE];
  const conocidos = new Set(lista.map((simbolo) => simbolo.ticker));
  for (const [ticker, nombre] of Object.entries(NOMBRES_LISTAS)) {
    if (conocidos.has(ticker) || ticker.endsWith("-USD")) continue;
    const sufijo = SUFIJOS.find(([fin]) => ticker.endsWith(fin));
    lista.push({ ticker, nombre, mercado: sufijo?.[1] ?? "EE. UU.", pais: sufijo?.[2] ?? "Estados Unidos" });
    conocidos.add(ticker);
  }
  return lista.map((simbolo) => (ALIAS[simbolo.ticker] ? { ...simbolo, alias: ALIAS[simbolo.ticker] } : simbolo));
})();

export function colorDeTicker(ticker: string): string {
  let indice = 0;
  for (const caracter of ticker) indice = (indice + caracter.charCodeAt(0)) % PALETA.length;
  return PALETA[indice] ?? PALETA[0];
}

const CLAVE_VISTOS = "vistalocal.simbolos.vistos";
const vistos = new Map<string, Simbolo>();

function cargarVistos() {
  try {
    const lista = JSON.parse(almacen.getItem(CLAVE_VISTOS) || "[]") as Simbolo[];
    if (!Array.isArray(lista)) return;
    for (const simbolo of lista) {
      if (simbolo?.ticker && simbolo.nombre) vistos.set(simbolo.ticker, simbolo);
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
    almacen.setItem(CLAVE_VISTOS, JSON.stringify(lista));
  } catch {
    // La memoria de esta sesión conserva el nombre.
  }
}

export function obtenerSimbolo(ticker: string): Simbolo | undefined {
  return SIMBOLOS.find((simbolo) => simbolo.ticker === ticker) ?? vistos.get(ticker);
}

/** Minúsculas, sin acentos ni signos: «IBEX35», «ibex 35» y «^IBEX» se parecen. */
export function normalizar(texto: string): string {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");
}

export function filtrarSimbolos(consulta: string, pais?: Pais, tipo?: TipoSimbolo): Simbolo[] {
  const texto = normalizar(consulta);
  return SIMBOLOS.filter((simbolo) => {
    if (pais && simbolo.pais !== pais) return false;
    if (tipo && tipoDe(simbolo) !== tipo) return false;
    if (!texto) return true;
    return [simbolo.ticker, simbolo.nombre, simbolo.mercado, simbolo.pais ?? "", ...(simbolo.alias ?? [])].some((campo) =>
      normalizar(campo).includes(texto),
    );
  });
}
