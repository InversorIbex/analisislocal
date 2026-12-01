import type { Vela } from "@/types/market";

export function sma(valores: number[], periodo: number): (number | null)[] {
  const salida: (number | null)[] = valores.map(() => null);
  let suma = 0;
  for (let indice = 0; indice < valores.length; indice += 1) {
    suma += valores[indice] ?? 0;
    if (indice >= periodo) suma -= valores[indice - periodo] ?? 0;
    if (indice >= periodo - 1) salida[indice] = suma / periodo;
  }
  return salida;
}

export function ema(valores: number[], periodo: number): (number | null)[] {
  const salida: (number | null)[] = valores.map(() => null);
  if (valores.length < periodo || periodo < 1) return salida;
  const peso = 2 / (periodo + 1);
  let media = 0;
  for (let indice = 0; indice < periodo; indice += 1) media += valores[indice] ?? 0;
  media /= periodo;
  salida[periodo - 1] = media;
  for (let indice = periodo; indice < valores.length; indice += 1) {
    media = (valores[indice] ?? 0) * peso + media * (1 - peso);
    salida[indice] = media;
  }
  return salida;
}

export function rsi(cierres: number[], periodo: number): (number | null)[] {
  const salida: (number | null)[] = cierres.map(() => null);
  if (cierres.length <= periodo) return salida;
  let ganancia = 0;
  let perdida = 0;
  for (let indice = 1; indice <= periodo; indice += 1) {
    const diff = (cierres[indice] ?? 0) - (cierres[indice - 1] ?? 0);
    if (diff >= 0) ganancia += diff;
    else perdida -= diff;
  }
  ganancia /= periodo;
  perdida /= periodo;
  const valor = (g: number, p: number) => (p === 0 ? 100 : 100 - 100 / (1 + g / p));
  salida[periodo] = valor(ganancia, perdida);
  for (let indice = periodo + 1; indice < cierres.length; indice += 1) {
    const diff = (cierres[indice] ?? 0) - (cierres[indice - 1] ?? 0);
    ganancia = (ganancia * (periodo - 1) + Math.max(diff, 0)) / periodo;
    perdida = (perdida * (periodo - 1) + Math.max(-diff, 0)) / periodo;
    salida[indice] = valor(ganancia, perdida);
  }
  return salida;
}

export function atr(velas: Vela[], periodo: number): (number | null)[] {
  const salida: (number | null)[] = velas.map(() => null);
  if (velas.length <= periodo) return salida;
  const rangos: number[] = [velas[0] ? velas[0].high - velas[0].low : 0];
  for (let indice = 1; indice < velas.length; indice += 1) {
    const vela = velas[indice];
    const previa = velas[indice - 1];
    if (!vela || !previa) continue;
    rangos.push(
      Math.max(vela.high - vela.low, Math.abs(vela.high - previa.close), Math.abs(vela.low - previa.close)),
    );
  }
  let media = 0;
  for (let indice = 1; indice <= periodo; indice += 1) media += rangos[indice] ?? 0;
  media /= periodo;
  salida[periodo] = media;
  for (let indice = periodo + 1; indice < velas.length; indice += 1) {
    media = (media * (periodo - 1) + (rangos[indice] ?? 0)) / periodo;
    salida[indice] = media;
  }
  return salida;
}

export function bandasBollinger(cierres: number[], periodo: number, desvios = 2) {
  const media = sma(cierres, periodo);
  const superior: (number | null)[] = cierres.map(() => null);
  const inferior: (number | null)[] = cierres.map(() => null);
  for (let indice = periodo - 1; indice < cierres.length; indice += 1) {
    const centro = media[indice];
    if (centro == null) continue;
    let suma = 0;
    for (let cursor = indice - periodo + 1; cursor <= indice; cursor += 1) {
      const diff = (cierres[cursor] ?? 0) - centro;
      suma += diff * diff;
    }
    const desviacion = Math.sqrt(suma / periodo);
    superior[indice] = centro + desvios * desviacion;
    inferior[indice] = centro - desvios * desviacion;
  }
  return { media, superior, inferior };
}

export function macd(cierres: number[], rapida = 12, lenta = 26, señal = 9) {
  const emaRapida = ema(cierres, rapida);
  const emaLenta = ema(cierres, lenta);
  const linea: (number | null)[] = cierres.map((_, indice) => {
    const a = emaRapida[indice];
    const b = emaLenta[indice];
    return a == null || b == null ? null : a - b;
  });
  const validos = linea.map((valor) => valor ?? 0);
  const desde = linea.findIndex((valor) => valor != null);
  const senalCruda = ema(validos.slice(Math.max(desde, 0)), señal);
  const senal: (number | null)[] = cierres.map(() => null);
  const histograma: (number | null)[] = cierres.map(() => null);
  if (desde >= 0) {
    for (let indice = 0; indice < senalCruda.length; indice += 1) {
      const valor = senalCruda[indice];
      const destino = desde + indice;
      if (valor == null || linea[destino] == null) continue;
      senal[destino] = valor;
      histograma[destino] = (linea[destino] ?? 0) - valor;
    }
  }
  return { linea, senal, histograma };
}

export function estocastico(velas: Vela[], periodo = 14, suave = 3) {
  const k: (number | null)[] = velas.map(() => null);
  for (let indice = periodo - 1; indice < velas.length; indice += 1) {
    let maximo = -Infinity;
    let minimo = Infinity;
    for (let cursor = indice - periodo + 1; cursor <= indice; cursor += 1) {
      const vela = velas[cursor];
      if (!vela) continue;
      maximo = Math.max(maximo, vela.high);
      minimo = Math.min(minimo, vela.low);
    }
    const cierre = velas[indice]?.close ?? 0;
    k[indice] = maximo === minimo ? 50 : (100 * (cierre - minimo)) / (maximo - minimo);
  }
  const numeros = k.map((valor) => valor ?? 0);
  const media = sma(numeros, suave);
  const d = media.map((valor, indice) => (k[indice] == null || indice < periodo + suave - 2 ? null : valor));
  return { k, d };
}

export function cci(velas: Vela[], periodo: number): (number | null)[] {
  const tipico = velas.map((vela) => (vela.high + vela.low + vela.close) / 3);
  const media = sma(tipico, periodo);
  const salida: (number | null)[] = velas.map(() => null);
  for (let indice = periodo - 1; indice < velas.length; indice += 1) {
    const centro = media[indice];
    if (centro == null) continue;
    let desviacion = 0;
    for (let cursor = indice - periodo + 1; cursor <= indice; cursor += 1) {
      desviacion += Math.abs((tipico[cursor] ?? 0) - centro);
    }
    desviacion /= periodo;
    salida[indice] = desviacion === 0 ? 0 : ((tipico[indice] ?? 0) - centro) / (0.015 * desviacion);
  }
  return salida;
}

export function obv(velas: Vela[]): number[] {
  const salida: number[] = [];
  let acumulado = 0;
  velas.forEach((vela, indice) => {
    const previa = velas[indice - 1];
    if (previa) {
      if (vela.close > previa.close) acumulado += vela.volume;
      else if (vela.close < previa.close) acumulado -= vela.volume;
    }
    salida.push(acumulado);
  });
  return salida;
}

export function vwma(velas: Vela[], periodo: number): (number | null)[] {
  const salida: (number | null)[] = velas.map(() => null);
  for (let indice = periodo - 1; indice < velas.length; indice += 1) {
    let precio = 0;
    let volumen = 0;
    for (let cursor = indice - periodo + 1; cursor <= indice; cursor += 1) {
      const vela = velas[cursor];
      if (!vela) continue;
      precio += vela.close * vela.volume;
      volumen += vela.volume;
    }
    salida[indice] = volumen === 0 ? null : precio / volumen;
  }
  return salida;
}

export function vwap(velas: Vela[]): (number | null)[] {
  const salida: (number | null)[] = [];
  let precio = 0;
  let volumen = 0;
  let dia = "";
  for (const vela of velas) {
    const clave = new Date(Number(vela.time) * 1000).toISOString().slice(0, 10);
    if (clave !== dia) {
      dia = clave;
      precio = 0;
      volumen = 0;
    }
    const tipico = (vela.high + vela.low + vela.close) / 3;
    precio += tipico * vela.volume;
    volumen += vela.volume;
    salida.push(volumen === 0 ? null : precio / volumen);
  }
  return salida;
}

export function supertrend(velas: Vela[], periodo = 10, multiplicador = 3) {
  const rangos = atr(velas, periodo);
  const salida: { valor: number | null; alcista: boolean }[] = velas.map(() => ({ valor: null, alcista: true }));
  let superior = 0;
  let inferior = 0;
  let alcista = true;
  for (let indice = 0; indice < velas.length; indice += 1) {
    const rango = rangos[indice];
    const vela = velas[indice];
    if (rango == null || !vela) continue;
    const medio = (vela.high + vela.low) / 2;
    let arriba = medio + multiplicador * rango;
    let abajo = medio - multiplicador * rango;
    const cierrePrevio = velas[indice - 1]?.close ?? vela.close;
    if (indice > 0 && rangos[indice - 1] != null) {
      arriba = arriba < superior || cierrePrevio > superior ? arriba : superior;
      abajo = abajo > inferior || cierrePrevio < inferior ? abajo : inferior;
    }
    superior = arriba;
    inferior = abajo;
    if (indice > 0 && salida[indice - 1]?.valor != null) {
      if (alcista && vela.close < inferior) alcista = false;
      else if (!alcista && vela.close > superior) alcista = true;
    }
    salida[indice] = { valor: alcista ? inferior : superior, alcista };
  }
  return salida;
}

export function ichimoku(velas: Vela[], periodoTenkan = 9, periodoKijun = 26, periodoSenkou = 52, desplazamiento = 26) {
  const donchian = (periodo: number, desplazamiento: number) => {
    const salida: (number | null)[] = velas.map(() => null);
    for (let indice = periodo - 1; indice < velas.length; indice += 1) {
      let maximo = -Infinity;
      let minimo = Infinity;
      for (let cursor = indice - periodo + 1; cursor <= indice; cursor += 1) {
        const vela = velas[cursor];
        if (!vela) continue;
        maximo = Math.max(maximo, vela.high);
        minimo = Math.min(minimo, vela.low);
      }
      const destino = indice + desplazamiento;
      if (destino >= 0 && destino < velas.length) salida[destino] = (maximo + minimo) / 2;
    }
    return salida;
  };
  const tenkan = donchian(periodoTenkan, 0);
  const kijun = donchian(periodoKijun, 0);
  const spanA: (number | null)[] = velas.map(() => null);
  const spanB = donchian(periodoSenkou, desplazamiento);
  for (let indice = 0; indice < velas.length; indice += 1) {
    const a = tenkan[indice];
    const b = kijun[indice];
    if (a == null || b == null) continue;
    const destino = indice + desplazamiento;
    if (destino < velas.length) spanA[destino] = (a + b) / 2;
  }
  const chikou: (number | null)[] = velas.map((_, indice) => velas[indice + desplazamiento]?.close ?? null);
  return { tenkan, kijun, spanA, spanB, chikou };
}

export function aPuntos(velas: Vela[], valores: readonly (number | null)[]) {
  const puntos: { time: Vela["time"]; value: number }[] = [];
  velas.forEach((vela, indice) => {
    const valor = valores[indice];
    if (valor == null || !Number.isFinite(valor)) return;
    puntos.push({ time: vela.time, value: valor });
  });
  return puntos;
}
