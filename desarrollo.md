# Hoja de ruta de VistaLocal

> Objetivo: que VistaLocal sea **la mejor herramienta gratuita de análisis técnico**.
> Mensaje principal: **«lo que TradingView cobra, aquí gratis, local y privado»**.

Documento vivo. Se marca con `[x]` lo que ya está hecho.

---

## 1. Dónde estamos (v0.4.0)

VistaLocal ya ofrece gratis cosas que el plan gratuito de TradingView limita o cobra:

- Varios gráficos a la vez (1, 2, 3 o 4) con sincronización de símbolo, temporalidad y cruz.
- Indicadores sin límite por gráfico (25+), configurables y repetibles.
- Más de 70 herramientas de dibujo, propiedades, favoritas y plantillas.
- Modo repetición (bar replay) en cualquier temporalidad.
- Alertas de precio con notificación del sistema.
- Datos guardados en archivos del usuario (`Documentos/VistaLocal`), copias de seguridad, sin cuentas.
- Caché local de velas para ver gráficos sin conexión.

Lo que falta es pasar de **mirar** gráficos a **encontrar y validar** oportunidades.

---

## 2. Comparativa rápida

| Función | TradingView (gratis) | TrendSpider | StockCharts | VistaLocal hoy |
|---|---|---|---|---|
| Gráficos por pantalla | 1 | varios | 1 | **4** |
| Indicadores por gráfico | 2 | sin límite | limitado | **sin límite** |
| Alertas | pocas, solo precio/indicador | avanzadas | de pago | solo precio |
| Escáner / screener | sí (limitado) | sí | sí | **no** |
| Backtesting | Pine Script | sin código | no | **no** |
| Líneas/patrones automáticos | no | sí | no | **no** |
| VWAP anclado / perfil rango fijo | sí | sí | no | **no** |
| Estacionalidad | de pago | sí | sí | **no** |
| RRG (rotación relativa) | no | no | sí | **no** |
| Datos en local / privacidad | no | no | no | **sí** |

---

## 3. Ideas por nivel de impacto

### Nivel 1 — lo que más se nota (v0.5)

1. **Alertas avanzadas**
   - Sobre **dibujos**: línea de tendencia, rayo, línea horizontal, canal (precio cruza la línea, calculada en el momento actual).
   - Sobre **indicadores**: RSI por encima/debajo de un nivel, cruce de dos medias, precio cruza una media.
   - Que sigan funcionando con la **app minimizada en la bandeja del sistema** (cerrar ventana = ocultar).
2. **Escáner local**
   - Filtra la lista de seguimiento o listas predefinidas (IBEX 35, Dow Jones, Nasdaq 100, DAX 40, Euro Stoxx 50…).
   - Condiciones técnicas combinables: RSI < 30 / > 70, precio sobre/bajo SMA N, cruce dorado / de la muerte, máximo/mínimo de 52 semanas, volumen superior a la media, patrones de velas, variación %.
   - Resultados ordenables; un clic abre el gráfico; añadir a la lista de seguimiento.
3. **VWAP anclado** y **perfil de volumen de rango fijo** como herramientas de dibujo.
4. **Eventos en el gráfico**: dividendos y *splits* (Yahoo `events=div,split`); resultados más adelante.
5. **Caché que va guardando historial**: Yahoo solo da 5 días de velas de 1 min y 60 días de 15 min. Fusionando cada descarga con lo guardado, el historial crece sin límite. Ninguna herramienta gratuita lo hace.

### Nivel 2 — análisis que ninguna herramienta gratuita tiene junto

6. **Backtesting sin código** (estilo TrendSpider): reglas de entrada/salida con menús, stop/objetivo por ATR o %, informe (curva de capital, drawdown, % acierto, factor de beneficio) y operaciones marcadas en el gráfico. Integrado con el modo repetición.
7. **Detección automática** (activable): patrones de velas, divergencias RSI/MACD, Fibonacci automático, soportes/resistencias, ZigZag, líneas de tendencia automáticas.
8. **Indicadores multi-temporalidad** (SMA 200 del diario en un gráfico de 1 h) e **indicador sobre indicador** (media del RSI).
9. **Símbolos con fórmula**: `SAN.MC/^IBEX`, oro/plata, spreads → **línea de fuerza relativa** y RS de Mansfield.
10. **Paneles nuevos**: estacionalidad (rentabilidad media por mes, años superpuestos), **RRG** de sectores, mapa de calor del IBEX / sectores.
11. **Más tipos de gráfico**: Renko, Kagi, Line Break, Punto y Figura, barras de rango.
12. **Más indicadores**: Hull, TEMA/DEMA, ALMA, Stoch RSI, Aroon, Chaikin Money Flow, TTM Squeeze, canal de regresión lineal, Envelopes, Choppiness.

### Nivel 3 — más usuarios y menos riesgo

13. **Varias fuentes de datos** (Yahoo es extraoficial y puede romperse): capa de proveedores, Binance (cripto en tiempo real por websocket), Stooq como respaldo, **importar CSV** propio.
14. **Indicador con fórmula propia**: `(close - sma(close,50)) / atr(14)`. Paso intermedio antes de un lenguaje tipo Pine.
15. **Diario de operaciones / cartera simulada**: operaciones dibujadas en el gráfico, P&L.
16. **IA opcional** con clave propia o local (Ollama): «explícame este gráfico». Privado, a diferencia del AI Copilot de TradingView (oct. 2026).
17. **Calidad de vida**: horario extendido, separadores de sesión, ventana de datos, temporalidades propias (3m, 3H, 2D), cuenta atrás de vela, paleta de comandos (Ctrl+K), exportar CSV/Excel, compartir distribución como archivo.
18. **Distribución**: actualizador automático (plugin *updater* de Tauri), firma del instalador (SignPath gratis para código abierto) para quitar el aviso de SmartScreen, **versión en inglés**.

---

## 4. Plan por versiones

### v0.5 — «Encontrar y vigilar»

- [x] **Caché acumulativa de velas** (intradía, app instalada): cada descarga se fusiona con la copia en disco; tope de 100 000 velas por archivo; reescala lo antiguo si detecta un *split*. 1H/2H/4H comparten archivo.
- [x] **Alertas sobre dibujos** (tendencia, rayo, extendida, línea de información): clic derecho → «Añadir alerta en esta línea». La alerta sigue a la línea si la mueves y se desactiva si la borras.
- [x] **Alertas sobre indicadores y patrones**: panel de alertas → «Indicador / patrón», hasta 4 condiciones combinadas y temporalidad propia. Se evalúan en la última vela.
- [x] **Bandeja del sistema**: con alertas activas, cerrar la ventana la oculta y siguen vigilando; menú «Abrir VistaLocal / Salir».
- [x] **Escáner**: panel derecho nuevo; IBEX 35, Dow 30, Nasdaq (50), DAX 40, Euro Stoxx 50, cripto y tu lista; 24 filtros rápidos + condiciones personalizadas; resultados ordenables; ☆ añade a seguimiento.
- [x] **VWAP anclado** (Previsión y medición → Volumen).
- [x] **Perfil de volumen de rango fijo** con POC y zona de valor del 70 %.
- [x] Dividendos (D) y *splits* (S) marcados bajo su vela.

Adelantado de la v0.6 / v0.7 a la v0.5:

- [x] **Backtesting sin código**: panel «Probar estrategia» (matraz); entrada/salida por condiciones, largo o corto, stop/objetivo en % o ATR, salida por tiempo, comisión; estadísticas, curva de capital frente a comprar y mantener, operaciones en el gráfico y clic para encuadrarlas. 4 estrategias de ejemplo.
- [x] **Indicadores multi-temporalidad** (25 indicadores) e **indicador sobre indicador** (media de la línea en 11 osciladores).
- [x] **Indicadores nuevos**: Hull, DEMA, TEMA, RSI estocástico, Aroon, Chaikin Money Flow, TTM Squeeze.
- [x] **Fuerza relativa** y **RS de Mansfield** frente al índice de su bolsa (o el que elijas).
- [x] **Patrones de velas** y **divergencias RSI** dibujados en el gráfico (en el RSI y sobre el precio).
- [x] Dividendos/splits desactivados por defecto; se activan en el menú de escala.
- [x] Indicador «Cruce dorado / cruce de la muerte», categorías nuevas (Señales y patrones, Fuerza relativa, Todos A–Z) y etiqueta «Nuevo». Versión 0.5.0 y README.

Pendiente de la v0.5:

- [ ] Probarlo todo en la app instalada (bandeja en Windows, macOS y Linux).
- [ ] Revisar la composición de las listas del escáner (cambian cada trimestre).
- [ ] Backtesting dentro del modo repetición (ver las operaciones aparecer vela a vela).

### v0.6 — «Comprobar»

- [x] Backtesting sin código (adelantado a la v0.5).
- [ ] Capa de proveedores de datos (Yahoo, Binance, Stooq, CSV).
- [x] Indicadores multi-temporalidad e indicador sobre indicador (adelantado a la v0.5).
- [x] Patrones de velas y divergencias automáticos (adelantado a la v0.5).
- [ ] Optimizador de estrategias (probar rangos de parámetros) y backtest sobre una lista completa (escáner + estrategia).
- [ ] Fibonacci automático, soportes/resistencias y líneas de tendencia automáticas.

### v0.7 — «Comparar»

- [ ] Símbolos con fórmula (`SAN.MC/^IBEX`). La fuerza relativa ya está (v0.5).
- [ ] Estacionalidad, RRG y mapa de calor.
- [ ] Renko, Kagi, Line Break, P&F.
- [ ] Más indicadores: ALMA, Chaikin oscilador, Choppiness, canal de regresión lineal, Envelopes (Hull, TEMA/DEMA, Stoch RSI, Aroon, CMF y TTM Squeeze ya están).

### v0.8 — «Crecer»

- [ ] Actualizador automático y firma del instalador.
- [ ] Inglés.
- [ ] Indicador con fórmula propia.
- [ ] Diario / cartera simulada.
- [ ] IA opcional local o con clave propia.

---

## 5. Notas técnicas

- **Datos**: `src/lib/market/yahoo.ts` (descarga y caché en memoria) + `cache_leer`/`cache_guardar` en `src-tauri/src/datos.rs` (caché en disco).
- **Cálculo de indicadores**: `src/lib/chart/calcular.ts` — reutilizable por alertas, escáner y backtesting (funciones puras sobre `Vela[]`).
- **Dibujos**: tipos en `src/types/drawing.ts`, geometría en `src/lib/drawings/geometry.ts`, pintado en `src/lib/drawings/primitive.ts`. Los puntos se guardan como `{ time, price }`, así que una línea se puede evaluar fuera del gráfico.
- **Alertas**: `src/state/alertas.ts` + `src/components/alertas/VigilanteAlertas.tsx` (comprobación cada 30 s). Las avanzadas guardan `avanzada: { temporalidad, condiciones, dibujo? }`.
- **Motor de condiciones**: `src/lib/condiciones.ts` (operandos, comparadores, patrones de velas, `Evaluador`). Lo usan alertas y escáner; servirá para el backtesting de la v0.6.
- **Escáner**: `src/state/escaner.ts` (sigue escaneando con el panel cerrado) + `src/components/escaner/PanelEscaner.tsx`; listas en `src/data/listas.ts`.
- **Bandeja**: `crear_bandeja` en `src-tauri/src/lib.rs` + `src/lib/tauri/bandeja.ts`.
- **Backtesting**: motor en `src/lib/backtest.ts` (sin React, reutiliza `Evaluador`); estado en `src/state/estrategia.ts`; panel en `src/components/estrategia/`.
- **Velas externas** (otra temporalidad u otro símbolo): `src/lib/chart/velasExternas.ts`. El pintado es síncrono: si faltan, se piden y al llegar se repintan solo los gráficos que las usan.
- Yahoo limita peticiones: el escáner debe ir en serie con pequeñas pausas y reutilizar la caché.

## 6. Fuentes de la investigación

- [Novedades TradingView T1 2026](https://chartwisehub.com/tradingview-updates-q1-2026/) · [abril–agosto 2026](https://chartwisehub.com/tradingview-updates-april-august-2026/) · [T3 2026](https://chartwisehub.com/tradingview-q3-2026-updates/)
- [TradingView AI Copilot](https://www.fxstreet.com/press-releases/tradingview-launches-ai-copilot-an-ai-assistant-that-works-directly-on-your-charts-202610201208) · [Blog de TradingView](https://www.tradingview.com/blog)
- [TrendSpider vs TradingView (StockBrokers)](https://www.stockbrokers.com/review/tools/trendspider-vs-tradingview) · [TradersPost](https://blog.traderspost.io/article/trendspider-vs-tradingview)
- [Alternativas de código abierto (AlternativeTo)](https://alternativeto.net/software/tradingview/?license=opensource)

## Sesión de pruebas (5-dic-2026)

- [x] Dibujos en la zona futura: se quedan en su fecha (calendario de la última semana, meses reales). Antes se desplazaban tras cada fin de semana y con la vela semanal «en curso» de Yahoo.
- [x] Estrategias: «Mis estrategias» (guardar con nombre, cargar, borrar), botón «Nueva» y «Quitar del gráfico».
- [x] Escáner: S&P 500 completo, CAC 40, FTSE MIB, SMI, AEX, PSI, FTSE 100 y «Europa: todos» (≈ 320); composición sacada de Wikipedia; 4 peticiones a la vez.
- [x] Catálogo local de ≈ 800 empresas y nombres antiguos (Red Eléctrica → Redeia, Gas Natural → Naturgy, Facebook → Meta…).
- [x] Comparar: velas o línea, eje izquierdo con precio real y × en la leyenda.
- [x] Ajuste por dividendos activado por defecto, con botón «ADJ» junto a la escala para quitarlo.
- [x] Reserva de datos: segundo servidor de Yahoo y Binance para criptomonedas.

Fuentes de datos de reserva estudiadas:

| Fuente | Gratis | Clave | Resultado |
|---|---|---|---|
| Yahoo `query2` | Sí | No | Usada como segundo servidor |
| Binance | Sí | No | Usada para cripto (hasta 1000 velas) |
| Stooq | Sí | No | Ahora exige verificación del navegador: no se puede usar desde la app |
| Nasdaq (api.nasdaq.com) | Sí | No | Solo EE. UU., API no documentada: posible reserva diaria |
| Alpha Vantage, Twelve Data, Finnhub, Tiingo | Plan gratis | Sí (registro) | Hecho: Configuración → «Fuentes de datos y claves» (probar, guardar, usar primero) |
