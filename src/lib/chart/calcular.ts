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

/** Media suavizada de Wilder (la que usan ADX y ATR). */
function wilder(valores: number[], periodo: number): (number | null)[] {
  const salida: (number | null)[] = valores.map(() => null);
  if (valores.length <= periodo) return salida;
  let media = 0;
  for (let i = 1; i <= periodo; i += 1) media += valores[i] ?? 0;
  media /= periodo;
  salida[periodo] = media;
  for (let i = periodo + 1; i < valores.length; i += 1) {
    media = (media * (periodo - 1) + (valores[i] ?? 0)) / periodo;
    salida[i] = media;
  }
  return salida;
}

/** ADX con +DI y −DI (índice de movimiento direccional de Wilder). */
export function adx(velas: Vela[], periodo = 14) {
  const tr: number[] = [0];
  const masDM: number[] = [0];
  const menosDM: number[] = [0];
  for (let i = 1; i < velas.length; i += 1) {
    const v = velas[i];
    const p = velas[i - 1];
    if (!v || !p) continue;
    const sube = v.high - p.high;
    const baja = p.low - v.low;
    masDM.push(sube > baja && sube > 0 ? sube : 0);
    menosDM.push(baja > sube && baja > 0 ? baja : 0);
    tr.push(Math.max(v.high - v.low, Math.abs(v.high - p.close), Math.abs(v.low - p.close)));
  }
  const trS = wilder(tr, periodo);
  const masS = wilder(masDM, periodo);
  const menosS = wilder(menosDM, periodo);
  const pdi = velas.map((_, i) => {
    const t = trS[i];
    const m = masS[i];
    return t && m !== null && m !== undefined ? (100 * m) / t : null;
  });
  const mdi = velas.map((_, i) => {
    const t = trS[i];
    const m = menosS[i];
    return t && m !== null && m !== undefined ? (100 * m) / t : null;
  });
  const dx = velas.map((_, i) => {
    const a = pdi[i];
    const b = mdi[i];
    return a === null || a === undefined || b === null || b === undefined || a + b === 0 ? null : (100 * Math.abs(a - b)) / (a + b);
  });
  const salida: (number | null)[] = velas.map(() => null);
  const inicio = dx.findIndex((valor) => valor !== null);
  if (inicio >= 0 && dx.length > inicio + periodo) {
    let media = 0;
    for (let i = inicio; i < inicio + periodo; i += 1) media += dx[i] ?? 0;
    media /= periodo;
    salida[inicio + periodo - 1] = media;
    for (let i = inicio + periodo; i < dx.length; i += 1) {
      media = (media * (periodo - 1) + (dx[i] ?? 0)) / periodo;
      salida[i] = media;
    }
  }
  return { adx: salida, pdi, mdi };
}

/** Parabolic SAR. Devuelve el valor y si la tendencia es alcista en cada vela. */
export function psar(velas: Vela[], inicio = 0.02, incremento = 0.02, maximo = 0.2) {
  const salida: { valor: number; alcista: boolean }[] = [];
  const primera = velas[0];
  if (!primera) return salida;
  let alcista = (velas[1]?.close ?? primera.close) >= primera.close;
  let sar = alcista ? primera.low : primera.high;
  let extremo = alcista ? primera.high : primera.low;
  let factor = inicio;
  salida.push({ valor: sar, alcista });
  for (let i = 1; i < velas.length; i += 1) {
    const v = velas[i];
    const p = velas[i - 1];
    if (!v || !p) continue;
    sar = sar + factor * (extremo - sar);
    if (alcista) {
      sar = Math.min(sar, p.low, velas[i - 2]?.low ?? p.low);
      if (v.low < sar) {
        alcista = false;
        sar = extremo;
        extremo = v.low;
        factor = inicio;
      } else if (v.high > extremo) {
        extremo = v.high;
        factor = Math.min(maximo, factor + incremento);
      }
    } else {
      sar = Math.max(sar, p.high, velas[i - 2]?.high ?? p.high);
      if (v.high > sar) {
        alcista = true;
        sar = extremo;
        extremo = v.high;
        factor = inicio;
      } else if (v.low < extremo) {
        extremo = v.low;
        factor = Math.min(maximo, factor + incremento);
      }
    }
    salida.push({ valor: sar, alcista });
  }
  return salida;
}

/** Máximo y mínimo de las últimas `periodo` velas (incluida la actual). */
function extremos(velas: Vela[], periodo: number) {
  return velas.map((_, i) => {
    if (i < periodo - 1) return null;
    let alto = Number.NEGATIVE_INFINITY;
    let bajo = Number.POSITIVE_INFINITY;
    for (let j = i - periodo + 1; j <= i; j += 1) {
      alto = Math.max(alto, velas[j]?.high ?? alto);
      bajo = Math.min(bajo, velas[j]?.low ?? bajo);
    }
    return { alto, bajo };
  });
}

export function williamsR(velas: Vela[], periodo = 14): (number | null)[] {
  return extremos(velas, periodo).map((rango, i) => {
    const cierre = velas[i]?.close;
    if (!rango || cierre === undefined || rango.alto === rango.bajo) return null;
    return (-100 * (rango.alto - cierre)) / (rango.alto - rango.bajo);
  });
}

/** Money Flow Index: un RSI ponderado por volumen. */
export function mfi(velas: Vela[], periodo = 14): (number | null)[] {
  const tipico = velas.map((v) => (v.high + v.low + v.close) / 3);
  return velas.map((_, i) => {
    if (i < periodo) return null;
    let positivo = 0;
    let negativo = 0;
    for (let j = i - periodo + 1; j <= i; j += 1) {
      const flujo = (tipico[j] ?? 0) * (velas[j]?.volume ?? 0);
      if ((tipico[j] ?? 0) > (tipico[j - 1] ?? 0)) positivo += flujo;
      else if ((tipico[j] ?? 0) < (tipico[j - 1] ?? 0)) negativo += flujo;
    }
    if (negativo === 0) return 100;
    return 100 - 100 / (1 + positivo / negativo);
  });
}

export function momentum(valores: number[], periodo = 10): (number | null)[] {
  return valores.map((valor, i) => (i < periodo ? null : valor - (valores[i - periodo] ?? valor)));
}

export function roc(valores: number[], periodo = 9): (number | null)[] {
  return valores.map((valor, i) => {
    const previo = valores[i - periodo];
    return i < periodo || !previo ? null : ((valor - previo) / previo) * 100;
  });
}

/** Canal de Keltner: EMA ± multiplicador × ATR. */
export function keltner(velas: Vela[], periodo = 20, multiplicador = 2, periodoAtr = 10) {
  const media = ema(velas.map((v) => v.close), periodo);
  const rango = atr(velas, periodoAtr);
  const banda = (signo: number) =>
    media.map((m, i) => {
      const r = rango[i];
      return m === null || r === null || r === undefined ? null : m + signo * multiplicador * r;
    });
  return { media, superior: banda(1), inferior: banda(-1) };
}

/** Canal de Donchian: máximo y mínimo de las últimas N velas y su punto medio. */
export function donchian(velas: Vela[], periodo = 20) {
  const rangos = extremos(velas, periodo);
  return {
    superior: rangos.map((r) => r?.alto ?? null),
    inferior: rangos.map((r) => r?.bajo ?? null),
    media: rangos.map((r) => (r ? (r.alto + r.bajo) / 2 : null)),
  };
}

/**
 * Pivotes clásicos (P, R1–R3, S1–S3) calculados con el periodo anterior:
 * el día anterior en intradía, la semana anterior en diario y el mes anterior en semanal o mensual.
 */
export function pivotes(velas: Vela[]) {
  const segundo = velas[1];
  const primero = velas[0];
  const paso = segundo && primero ? Number(segundo.time) - Number(primero.time) : 86400;
  const periodoDe = (tiempo: number) => {
    const fecha = new Date(tiempo * 1000);
    if (paso < 86400) return fecha.toISOString().slice(0, 10);
    if (paso < 7 * 86400) {
      const lunes = new Date(fecha);
      lunes.setUTCDate(fecha.getUTCDate() - ((fecha.getUTCDay() + 6) % 7));
      return lunes.toISOString().slice(0, 10);
    }
    if (paso < 28 * 86400) return fecha.toISOString().slice(0, 7);
    return fecha.toISOString().slice(0, 4);
  };
  const niveles = ["p", "r1", "r2", "r3", "s1", "s2", "s3"] as const;
  const salida: Record<(typeof niveles)[number], (number | null)[]> = {
    p: [], r1: [], r2: [], r3: [], s1: [], s2: [], s3: [],
  };
  let actual = "";
  let alto = 0;
  let bajo = 0;
  let cierre = 0;
  let previo: { alto: number; bajo: number; cierre: number } | null = null;
  for (const vela of velas) {
    const clave = periodoDe(Number(vela.time));
    if (clave !== actual) {
      if (actual) previo = { alto, bajo, cierre };
      actual = clave;
      alto = vela.high;
      bajo = vela.low;
    }
    alto = Math.max(alto, vela.high);
    bajo = Math.min(bajo, vela.low);
    cierre = vela.close;
    if (!previo) {
      for (const n of niveles) salida[n].push(null);
      continue;
    }
    const p = (previo.alto + previo.bajo + previo.cierre) / 3;
    const r = previo.alto - previo.bajo;
    salida.p.push(p);
    salida.r1.push(2 * p - previo.bajo);
    salida.s1.push(2 * p - previo.alto);
    salida.r2.push(p + r);
    salida.s2.push(p - r);
    salida.r3.push(previo.alto + 2 * (p - previo.bajo));
    salida.s3.push(previo.bajo - 2 * (previo.alto - p));
  }
  return salida;
}
