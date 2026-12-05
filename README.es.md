<div align="center">

# 📈 VistaLocal

**Gráficos financieros profesionales que viven en tu ordenador.**
Tus líneas, figuras e indicadores se guardan en tu PC: abre mañana el gráfico de Apple y estará tal como lo dejaste.

![React](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178c6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white)
![Tauri](https://img.shields.io/badge/Tauri-2-24c8db?logo=tauri&logoColor=white)
![Sin cuentas](https://img.shields.io/badge/cuentas-ninguna-089981)
![Licencia GPL-3.0](https://img.shields.io/badge/licencia-GPL--3.0-blue)
![13 idiomas](https://img.shields.io/badge/idiomas-13-ff6fa5)

[English](README.md) · **Español**

🌍 **[Web](https://inversoribex.github.io/web-analisisLocal/es/)** ·
⬇️ **[Descargar](https://github.com/InversorIbex/analisislocal/releases/latest)** ·
[Instalación](#-instalación) ·
[Cómo se usa](#-cómo-se-usa) ·
[Atajos](#️-atajos-de-teclado) ·
[Problemas frecuentes](#-problemas-frecuentes)

</div>

---

## ✨ Qué tiene

| | |
|---|---|
| 🕯️ **7 tipos de gráfico** | Velas, velas huecas, Heikin Ashi, barras, línea, área y línea base |
| ⏱️ **10 temporalidades** | De 1 minuto a mensual |
| ✏️ **Más de 70 herramientas de dibujo** | Tendencias, canales, regresión, horquillas, Fibonacci (retroceso, extensión, abanico, círculos, arcos), caja y abanico de Gann, patrones armónicos, ondas de Elliott, **VWAP anclado**, **perfil de volumen de rango fijo**, pinceles, flechas, formas (rectángulo girado, polilínea, arco, curvas…), globos de texto, iconos, posiciones largas/cortas, medidores… Se puede dibujar también en la zona futura del gráfico |
| ⭐ **Lista de seguimiento** | A la derecha: tus acciones con precio y variación del día; un clic y abres su gráfico |
| 📊 **Más de 35 indicadores, configurables** | Medias (SMA, EMA, Hull, DEMA, TEMA, VWMA), Bollinger, Keltner, Donchian, RSI, RSI estocástico, MACD, Estocástico, ADX, Aroon, CCI, MFI, Chaikin MF, OBV, ATR, TTM Squeeze, Ichimoku, Supertrend, SAR, pivotes, VWAP, perfil de volumen… **Tú eliges los valores** y puedes repetir el mismo indicador con valores distintos |
| 🧭 **Indicadores avanzados** | **Otra temporalidad** (la SMA 200 diaria en un gráfico de 1 hora), **media de un oscilador** (media del RSI), **fuerza relativa** frente al índice (y RS de Mansfield), **patrones de velas** y **divergencias RSI** marcados en el gráfico |
| 🔎 **Escáner** | Busca en el S&P 500, Nasdaq, Dow Jones, IBEX 35, DAX, CAC 40, FTSE MIB, SMI, FTSE 100, Euro Stoxx 50, cripto o tu lista los valores que cumplen tus condiciones: sobreventa, cruce dorado, máximos de 52 semanas, volumen anómalo, patrones… |
| 🧪 **Probar estrategias (backtesting)** | Sin programar: «compra cuando…», «vende cuando…», stop y objetivo en % o ATR. Rentabilidad, acierto, caída máxima, curva de capital y operaciones marcadas en el gráfico |
| 🔔 **Alertas** | De precio, de **indicadores** (RSI, cruces de medias, patrones…) y sobre **líneas de tendencia**. Con alertas activas, al cerrar la ventana VistaLocal sigue vigilando desde la bandeja del sistema |
| 💰 **Dividendos** | Gráficos ajustados por dividendos por defecto (botón **ADJ** para ver los precios reales). Los dividendos y splits se pueden marcar bajo su vela |
| 🟢 **Precios en directo** | Se actualizan solos (cada 30 s en 1m/5m, 1 min en intradía, 2 min en diario) sin mover tu zoom ni tus dibujos. Se pausa con un clic |
| 🎨 **Estilo de cada línea** | Color, grosor, trazo y visibilidad de cada línea de cada indicador (bandas de Bollinger, MACD/señal/histograma, Ichimoku…) |
| 💾 **Todo se guarda solo** | Cada gráfico recuerda sus dibujos y tu zoom; tus indicadores (con valores y colores) te acompañan de un ticker a otro. Al abrir la app vuelves al último gráfico que tenías |
| 🔁 **Comparar símbolos** | Hasta 3 tickers superpuestos, como línea o velas, en escala porcentual o en su propio eje a la izquierda |
| 🌐 **13 idiomas** | Español, inglés, portugués, turco, alemán, francés, italiano, japonés, coreano, chino, indonesio, vietnamita e hindi. Botón 🌐 arriba a la derecha |
| 🌗 **Tema claro y oscuro** | Y fondos pastel si prefieres algo más suave |
| ↩️ **Deshacer / rehacer** | Hasta 100 pasos |
| 🔒 **Sin cuentas ni nube** | No hay registro ni servidor propio. Los precios se descargan de Yahoo Finance; si falla, de su segundo servidor, de Binance (cripto) o de Twelve Data, Alpha Vantage, Finnhub o Tiingo con tu clave gratuita (botón 🔑 Datos) |

---

## 📥 Instalación

### Opción 1 · Descargar el instalador (recomendada)

Sin terminal, sin Node.js y sin nada técnico: se instala como cualquier otro programa.

1. Entra en **[Releases](https://github.com/InversorIbex/analisislocal/releases/latest)**.
2. En *Assets*, descarga el archivo de tu sistema:

   | Sistema | Descarga |
   |---|---|
   | 🪟 **Windows 10 / 11** | `VistaLocal_x.y.z_x64-setup.exe` |
   | 🍎 **macOS** (Intel y Apple Silicon) | `VistaLocal_x.y.z_universal.dmg` |
   | 🐧 **Linux** | `.AppImage` (cualquier distribución) · `.deb` (Ubuntu/Debian) · `.rpm` (Fedora) |

3. Ábrelo y sigue el asistente. VistaLocal aparecerá en el menú Inicio o en Aplicaciones.

<details>
<summary><b>🪟 Windows dice «Windows protegió su PC»</b></summary>

Sale porque la app no tiene firma digital de pago, no porque tenga nada malo. Pulsa **Más información → Ejecutar de todas formas**. Solo pasa la primera vez.
</details>

<details>
<summary><b>🍎 macOS dice que no se puede abrir porque es de un desarrollador no identificado</b></summary>

Arrastra VistaLocal a *Aplicaciones* y después:

- **Clic derecho** sobre la app → **Abrir** → **Abrir**, o
- **Ajustes del Sistema → Privacidad y seguridad** → baja hasta el aviso de VistaLocal → **Abrir igualmente**.

Si macOS dice que la app «está dañada», ejecuta en la Terminal `xattr -cr /Applications/VistaLocal.app` y vuelve a abrirla.
</details>

<details>
<summary><b>🐧 Linux: el AppImage no arranca</b></summary>

Dale permiso de ejecución: `chmod +x VistaLocal_*.AppImage` y ábrelo con doble clic o desde la terminal.
</details>

### Opción 2 · Usarlo en el navegador desde el código

Útil si quieres la última versión del repositorio o modificar la app. Solo necesitas **Node.js**.

1. Instala **[Node.js](https://nodejs.org)** LTS (22 o superior). Para comprobarlo: `node -v`.
2. Descarga el código: **Code → Download ZIP** (y descomprímelo) o
   ```bash
   git clone https://github.com/InversorIbex/analisislocal.git
   ```
3. Ábrelo:

   | Sistema | Qué hacer |
   |---|---|
   | 🪟 Windows | Doble clic en **`iniciar.bat`** |
   | 🍎 macOS / 🐧 Linux | En una terminal dentro de la carpeta: `./iniciar.sh` |

La primera vez instala las dependencias (1 o 2 minutos). Después se abre **<http://localhost:1420>** en tu navegador.

> 💡 Deja abierta la ventana de la terminal mientras uses la app. Para salir, ciérrala.

### Opción 3 · Compilar la app de escritorio tú mismo

Para desarrolladores. Además de Node.js necesitas:

- [Rust](https://www.rust-lang.org/tools/install) (stable)
- **Windows:** [Microsoft C++ Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/) con *Desarrollo para el escritorio con C++* (WebView2 ya viene con Windows 10 y 11)
- **macOS:** `xcode-select --install`
- **Linux:** los [requisitos previos de Tauri](https://tauri.app/start/prerequisites/)

```bash
npm install
npm run tauri dev     # la app en modo desarrollo
npm run tauri build   # genera el instalador en src-tauri/target/release/bundle/
```

---

## 📖 Cómo se usa

### Cambiar de símbolo
Empieza a escribir en cualquier parte del gráfico (por ejemplo `MSFT`) y se abre el buscador. También puedes pulsar el ticker arriba a la izquierda.

### Idioma
Pulsa **🌐** arriba a la derecha y elige uno de los 13 idiomas. La primera vez la app usa el idioma de tu sistema.

### Indicadores con tus propios valores
1. Pulsa **Indicadores** en la barra superior.
2. Elige uno (por ejemplo *Media móvil simple*). Se abre un **formulario**:
   - **Parámetros:** longitud (20, 50, 200…), desviaciones, niveles de sobrecompra/sobreventa, fuente (cierre, apertura, HL2…).
   - **Estilo:** una fila por cada línea del indicador con **casilla de visible, color (40 tonos + personalizado), grosor (1–4 px) y trazo** (continuo, discontinuo, punteado), con vista previa. Por ejemplo, en Bollinger puedes poner la media en naranja gruesa y las bandas en azul punteado, o en el MACD cambiar los colores del histograma.
3. Pulsa **Añadir**.

¿Quieres cambiarlo después? **Pulsa su nombre en la leyenda** (arriba a la izquierda del gráfico). Al pasar el ratón por encima aparecen 👁 ocultar, ⚙ configuración y × eliminar. Los paneles de indicadores (RSI, MACD…) también tienen estos botones arriba a la derecha.

También puedes ir directamente a la línea: al pasar el ratón por encima de una media móvil (o cualquier línea de un indicador) el cursor cambia a flecha; **clic derecho** para cambiar su color, grosor y trazo, abrir la configuración, ocultarla o eliminarla, y **doble clic** para abrir la configuración.

Los indicadores son **los mismos para todos los tickers**: si pones una SMA 50 en AAPL, la sigues viendo al pasar a MSFT.

### Indicadores avanzados
En el formulario de cada indicador:
- **Temporalidad**: calcula el indicador con velas mayores que las del gráfico. Por ejemplo, una SMA 200 en **1D** sobre un gráfico de 1 hora (se dibuja en escalones).
- **Media de la línea**: en RSI, CCI, MFI, OBV, ATR, Momentum, ROC, %R, CMF y fuerza relativa, pon un periodo mayor que 0 para añadir la media de su línea.
- **Fuerza relativa / Mansfield**: «Comparar con» vacío usa el índice de su bolsa (IBEX para `.MC`, DAX para `.DE`, S&P 500 para EE. UU.…); escribe otro ticker si quieres.
- **Patrones de velas**, **Divergencias RSI** y **Cruce dorado / de la muerte** son indicadores normales: se añaden desde *Indicadores*.

### Escáner
Botón del embudo en la columna derecha. Elige una lista, la temporalidad y las condiciones (todas a la vez) y pulsa **Escanear**. Un clic en un resultado abre su gráfico; ☆ lo añade a tu lista de seguimiento. Sigue trabajando aunque cierres el panel.

### Probar una estrategia (backtesting)
Botón del matraz en la columna derecha. Define cuándo **comprar** (o vender en corto) y, si quieres, cuándo **cerrar**, con stop y objetivo en % o en veces el ATR. Pulsa **Probar**: se simula con todas las velas del gráfico activo. La señal se mira al cierre y la orden entra en la **apertura siguiente**; si en una vela se tocan stop y objetivo, se cuenta el stop. Pulsa una operación para verla en el gráfico. Guarda tus estrategias con un nombre para reutilizarlas (o borrarlas).

> Los resultados pasados no garantizan los futuros: sirve para descartar ideas, no para confirmarlas.

### Alertas
Botón de la campana. Además de las de precio, la pestaña **Indicador / patrón** crea alertas como «RSI(14) cruza al alza 30 en 1D» o «SMA 50 cruza SMA 200». Sobre una línea de tendencia o rayo: **clic derecho → Añadir alerta en esta línea** (si la mueves, la alerta la sigue). Con alertas activas, al cerrar la ventana la app se queda en la **bandeja del sistema** vigilando; para salir del todo: clic derecho en su icono → **Salir**.

### Lista de seguimiento
El panel de la derecha muestra las acciones que sigues con su **último precio, variación y variación %** (se actualiza cada minuto). Un clic abre su gráfico.
- **+** busca y añade un símbolo; la **⭐** junto al ticker (arriba) añade o quita el que estás viendo.
- Pasa el ratón por una fila y pulsa **×** para quitarla; **arrástrala** para cambiar el orden.
- El icono de la columna derecha muestra u oculta el panel.

> Truco: en los campos numéricos, las flechas <kbd>↑</kbd> <kbd>↓</kbd> suben y bajan el valor, e <kbd>Intro</kbd> guarda.

### Precios en directo
Mientras la app está abierta, los precios **se actualizan solos**. En la barra inferior verás:

> 🟢 **En directo** · actualizado hace 12 s · cada 1 min ⟳ ⏸

| Temporalidad | Se actualiza cada |
|---|---|
| 1m, 5m | 30 s |
| 15m, 30m, 1H, 2H, 4H | 1 min |
| 1D | 2 min |
| 1W, 1M | 5 min |

- La vela en curso se mueve y aparecen velas nuevas **sin que se mueva la pantalla**: se mantienen el zoom, la zona que estabas mirando, la altura de los paneles (RSI, MACD…) y los dibujos. Solo si estás viendo la última vela, el gráfico avanza para enseñarte la nueva (como en cualquier plataforma).
- ⟳ actualiza al momento y ⏸ pausa o reanuda la actualización (la app recuerda tu elección).
- Con la ventana minimizada no se hacen peticiones; al volver se pone al día.
- Yahoo Finance da datos gratuitos que, según el mercado, pueden llevar **unos 15 minutos de retraso**.

### Fuentes de datos
La barra inferior indica de dónde salen los datos del gráfico. Pulsa **🔑 Datos** (barra superior) para añadir claves gratuitas de Twelve Data, Alpha Vantage, Finnhub o Tiingo: se usan si falla Yahoo, o antes que Yahoo si marcas *Usarlo primero*. Las claves se guardan solo en tu equipo y solo se envían a su proveedor.

### Dibujar
Elige una herramienta en la barra izquierda (al pasar el ratón por cada icono se despliega su grupo) y haz clic en el gráfico para marcar los puntos.

| Grupo | Herramientas |
|---|---|
| Líneas | Tendencia, rayo, línea de información, extendida, ángulo de tendencia, horizontal, rayo horizontal, vertical, cruz · Canales: paralelo, regresión, techo/suelo plano, disjunto · Horquillas: Andrews, Schiff, Schiff modificada |
| Gann y Fibonacci | Retroceso, extensión, canal, zonas temporales, abanico, círculos y arcos de Fibonacci · Caja y abanico de Gann |
| Patrones | XABCD y Cypher (con ratios), hombro-cabeza-hombro, ABCD, triángulo, tres impulsos · Elliott: impulso 12345, correctiva ABC, triangular ABCDE, combinación WXY |
| Previsión y medición | Posición larga y corta · Volumen: VWAP anclado y perfil de volumen de rango fijo (con POC y zona de valor) · Rango de precio, de fechas y de fechas y precio |
| Formas geométricas | Pinceles: pincel y rotulador (a mano alzada) · Flechas: marcador, flecha, marcas arriba/abajo · Formas: rectángulo, rectángulo girado, trayecto, círculo, elipse, polilínea, triángulo, arco, curva, curva doble |
| Anotaciones | Texto, nota, globo de texto, etiqueta de precio, bandera |
| Iconos | Corazón, estrella, visto bueno, aspa, pulgares, fuego, cohete, campana, atención, dinero, diana |

- **Pincel y rotulador**: arrastra con el botón pulsado.
- **Trayecto y polilínea**: un clic por punto; termina con **doble clic**, <kbd>Intro</kbd> o clic derecho. La polilínea se cierra si pulsas sobre su primer punto.
- Puedes dibujar también en el **hueco de la derecha** (fechas futuras).

### Editar, copiar y mover un dibujo
- **Haz clic en una línea** y aparece una barra flotante con **color**, **grosor**, **Copiar**, **bloquear** y **Eliminar**.
- Al pasar el ratón por encima de un dibujo el cursor cambia a flecha (y a mano sobre sus puntos de agarre).
- Al pulsar **Copiar**, **la copia va pegada al ratón**: pulsa, **arrástrala con el botón pulsado y suéltala** donde quieras (o haz un clic simple). Así colocas líneas paralelas en un momento. <kbd>Esc</kbd> cancela.
- **<kbd>Ctrl</kbd> + arrastrar** un dibujo crea una copia y la mueve, dejando el original en su sitio.
- **Arrastra** la línea para moverla, o sus extremos para cambiar su forma.
- **Clic derecho** sobre un dibujo: paleta completa, grosor, trazo, opacidad, editar texto, copiar, traer al frente / enviar al fondo, ocultar, bloquear y eliminar.
- La paleta tiene **40 colores** y un selector de **color personalizado** para cualquier otro tono.

### Barra izquierda: abajo del todo

| Icono | Función |
|---|---|
| 📏 Medir | Mide precio, porcentaje, velas y tiempo entre dos puntos |
| 🔍 Ampliar | Arrastra sobre el gráfico para hacer zoom en ese tramo |
| 🧲 Imán | Pega los puntos al cierre (débil) o a apertura/máximo/mínimo/cierre (fuerte) |
| ✏️ Mantener herramienta | Sigue dibujando con la misma herramienta sin volver a elegirla |
| 🔒 Bloquear todos | Evita mover dibujos sin querer |
| 👁 Ocultar dibujos | Los esconde sin borrarlos |
| 🗑 Eliminar dibujos | Borra todos los del gráfico actual (<kbd>Ctrl</kbd>+<kbd>Z</kbd> los recupera) |
| 🗂 Árbol de objetos | Lista de indicadores y dibujos: oculta, bloquea, configura o elimina cada uno |

---

## ⌨️ Atajos de teclado

| Atajo | Acción |
|---|---|
| Escribir letras | Buscar símbolo |
| <kbd>Alt</kbd>+<kbd>T</kbd> | Línea de tendencia |
| <kbd>Alt</kbd>+<kbd>H</kbd> | Línea horizontal |
| <kbd>Alt</kbd>+<kbd>V</kbd> | Línea vertical |
| <kbd>Alt</kbd>+<kbd>F</kbd> | Retroceso de Fibonacci |
| <kbd>Ctrl</kbd>+<kbd>C</kbd> / <kbd>Ctrl</kbd>+<kbd>V</kbd> | Copiar / pegar el dibujo seleccionado (la copia sigue al ratón) |
| <kbd>Supr</kbd> o <kbd>Retroceso</kbd> | Borrar el dibujo seleccionado |
| <kbd>Ctrl</kbd>+<kbd>Z</kbd> | Deshacer |
| <kbd>Ctrl</kbd>+<kbd>Y</kbd> o <kbd>Ctrl</kbd>+<kbd>Mayús</kbd>+<kbd>Z</kbd> | Rehacer |
| <kbd>Esc</kbd> | Cancelar el dibujo o la copia en curso y volver a la cruz |
| Doble clic en un texto | Editarlo |
| Doble clic en una línea de indicador | Abrir su configuración |
| <kbd>Intro</kbd> / doble clic | Terminar un trayecto o una polilínea |
| <kbd>Ctrl</kbd> + arrastrar un dibujo | Clonarlo |

---

## 💾 Dónde se guardan tus datos

No se envía nada a ningún sitio: no hay cuentas ni servidor de VistaLocal.

- **App instalada:** cada ajuste es un archivo JSON en **`Documentos/VistaLocal/datos`** (en Windows, si tu carpeta Documentos está en OneDrive, estará ahí). Se escriben un momento después de cada cambio y siempre antes de cerrar. Se conservan al actualizar a una versión nueva.
- **Versión de navegador:** el almacenamiento local (`localStorage`) del navegador para `http://localhost:1420`.
- **Copias de seguridad:** ⚙ → *Tus datos y copias de seguridad…* exporta un único archivo con todos tus dibujos, indicadores, listas y ajustes, que puedes importar en otro ordenador.

| Qué | Clave | Se guarda por |
|---|---|---|
| Dibujos (puntos, color, grosor, trazo, opacidad, texto, bloqueo, visibilidad) | `vistalocal.dibujos.v1` | símbolo + temporalidad (`AAPL\|1D`) |
| Indicadores (parámetros, fuente, color/grosor/trazo de cada línea, visibilidad) | `vistalocal.indicadores.v2` | — (los mismos para todos los símbolos) |
| Lista de seguimiento y si el panel está abierto | `vistalocal.seguimiento.v1` · `vistalocal.seguimiento.abierto` | — |
| Zoom y posición del gráfico | `vistalocal.vistas.v1` | símbolo + temporalidad |
| Último gráfico abierto (símbolo, temporalidad, tipo, escala, cuadrícula, comparaciones) | `vistalocal.sesion.v1` | — |
| Idioma | `vistalocal.idioma` | — |
| Claves de proveedores de datos | `vistalocal.proveedores.v1` | — |

> ⚠️ **Ten en cuenta:**
> - La app instalada y la versión de navegador **no comparten datos**.
> - En la versión de navegador, si **borras los datos de navegación** de `localhost` se borran también tus dibujos. Usa siempre el mismo navegador y la misma dirección (`http://localhost:1420`).

---

## 🧰 Problemas frecuentes

<details>
<summary><b>Versión de navegador: «node» no se reconoce como un comando</b></summary>

Node.js no está instalado o la terminal se abrió antes de instalarlo. Instálalo desde <https://nodejs.org>, **cierra y vuelve a abrir** la terminal y prueba otra vez.
</details>

<details>
<summary><b>Versión de navegador: «Port 1420 is already in use»</b></summary>

Ya hay otra copia de VistaLocal abierta. Cierra la otra ventana de terminal o abre directamente <http://localhost:1420>.
</details>

<details>
<summary><b>No cargan los precios / sale un error en rojo</b></summary>

- Comprueba tu conexión a Internet.
- Yahoo Finance a veces limita las peticiones: espera un minuto y cambia de temporalidad.
- Añade una clave gratuita de otro proveedor (🔑 Datos) para que VistaLocal pueda usarlo si falla Yahoo.
- Los gráficos de 1 minuto solo tienen los últimos 5 días, y los de 5 minutos el último mes (límite de Yahoo).
</details>

<details>
<summary><b>He perdido mis dibujos</b></summary>

¿Has pasado de la versión de navegador a la app instalada (o al revés), cambiado de navegador o borrado los datos de navegación? Cada una guarda sus propios dibujos. Recuerda también que los dibujos se guardan **por temporalidad**: una línea hecha en diario no aparece en 1H.
</details>

---

## 🗂️ Estructura del proyecto

```text
analisislocal/
├── iniciar.bat / iniciar.sh   Lanzadores de un clic
├── notas/                     Notas de cada versión (un archivo por versión, en todos los idiomas)
├── scripts/                   Utilidades (p. ej. i18n-revisar.cjs: traducciones pendientes)
├── src/
│   ├── components/
│   │   ├── chart/             Gráfico y gestión del ratón sobre los dibujos
│   │   ├── drawings/          Menú contextual y barra flotante de dibujos
│   │   ├── escaner/           Escáner de mercado
│   │   ├── estrategia/        Panel de backtesting
│   │   ├── indicators/        Lista de indicadores y formulario de parámetros
│   │   ├── layout/            Barras superior, izquierda e inferior; árbol de objetos
│   │   └── ui/                Piezas comunes (paleta de colores, editor de condiciones)
│   ├── data/                  Catálogos: indicadores, herramientas, símbolos, listas de índices
│   ├── i18n/                  Idiomas: tr() y locales/<idioma>.json
│   ├── lib/
│   │   ├── chart/             Cálculo y pintado de indicadores, temas, series
│   │   ├── drawings/          Geometría, pintado en canvas y guardado local
│   │   └── market/            Datos de mercado (Yahoo, Binance y proveedores con clave)
│   ├── state/                 Estado del gráfico (deshacer/rehacer, tema, alertas…)
│   └── types/
├── src-tauri/                 App de escritorio (Rust + Tauri 2) y descarga de precios
└── .github/workflows/         Compilación automática de los instaladores
```

### Scripts

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo en <http://localhost:1420> |
| `npm run build` | Comprueba tipos y genera `dist/` |
| `npm run preview` | Sirve la versión compilada (con el mismo proxy de datos) |
| `npm run tauri dev` | App de escritorio en modo desarrollo |
| `npm run tauri build` | Genera el instalador de tu sistema en `src-tauri/target/release/bundle/` |
| `node scripts/i18n-revisar.cjs` | Muestra cuántos textos tiene traducidos cada idioma |

### Traducciones

El código está en español: los textos visibles van dentro de `tr("…")` y cada `src/i18n/locales/<idioma>.json` traduce *texto en español → traducción* (`{0}`, `{1}` son huecos para valores). Si falta una traducción se muestra el texto en español. Si hablas uno de los idiomas, mejora las traducciones con un pull request. 💗

### Publicar una versión nueva

Los instaladores de Windows, macOS y Linux se compilan solos en GitHub Actions (`.github/workflows/release.yml`):

1. Sube el número de versión en `package.json`, `src-tauri/tauri.conf.json` y `src-tauri/Cargo.toml`.
2. Escribe las notas en `notas/vX.Y.Z.md` (un apartado desplegable por idioma).
3. Crea y sube la etiqueta:
   ```bash
   git tag v0.6.0
   git push origin v0.6.0
   ```
4. En unos 15 minutos la release queda **publicada** con los instaladores y las notas.

### Cómo llegan los precios

| Modo | Camino |
|---|---|
| App instalada / `tauri dev` | La app pide los datos desde Rust (`src-tauri/src/lib.rs`, comando `yahoo`), solo a una lista de proveedores permitidos |
| Navegador (`npm run dev`) | Proxy del servidor de Vite (`/api/mercado`, `/api/buscar`…), porque esos servicios no admiten llamadas directas desde una web (CORS) |

---

## ⚖️ Licencia y avisos

VistaLocal es **software libre** con licencia **[GNU GPL v3.0 o posterior](LICENSE)**: puedes usarlo, estudiarlo, modificarlo y compartirlo gratis. Si distribuyes una versión modificada, debe seguir siendo libre y con el código publicado bajo la misma licencia.

VistaLocal es una herramienta personal de análisis técnico. **No es asesoramiento financiero.** Los datos provienen de Yahoo Finance (y de los proveedores que configures), pueden llegar con retraso o contener errores, y su uso está sujeto a las condiciones de cada proveedor.

<div align="center">

Hecho con ☕ y muchas velas japonesas.

</div>
