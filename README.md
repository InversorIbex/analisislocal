<div align="center">

# 📈 VistaLocal

**Gráficos financieros profesionales que viven en tu ordenador.**
Tus líneas, figuras e indicadores se guardan en tu PC: abre mañana el gráfico de Apple y estará tal como lo dejaste.

![React](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178c6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white)
![Tauri](https://img.shields.io/badge/Tauri-2-24c8db?logo=tauri&logoColor=white)
![Lightweight Charts](https://img.shields.io/badge/Lightweight%20Charts-5-131722)
![Sin cuentas](https://img.shields.io/badge/cuentas-ninguna-089981)

[Instalación en 3 pasos](#-instalación-en-3-pasos) ·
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
| ✏️ **Más de 35 herramientas de dibujo** | Tendencias, canales, Fibonacci, abanico de Gann, patrones armónicos XABCD/ABCD, hombro-cabeza-hombro, ondas de Elliott, posiciones largas/cortas, medidores, textos, notas, banderas… |
| 📊 **14 indicadores, configurables** | SMA, EMA, Bollinger, RSI, MACD, Estocástico, Ichimoku, Supertrend, VWAP, ATR, CCI, OBV, VWMA y volumen. **Tú eliges los valores**: una media de 50 o de 200 sesiones, un RSI de 9… y puedes repetir el mismo indicador con valores distintos |
| 🟢 **Precios en directo** | Se actualizan solos (cada 30 s en 1m/5m, 1 min en intradía, 2 min en diario) sin mover tu zoom ni tus dibujos. Se pausa con un clic |
| 🎨 **Estilo de cada línea** | Color, grosor, trazo y visibilidad de cada línea de cada indicador (bandas de Bollinger, MACD/señal/histograma, Ichimoku…) |
| 💾 **Todo se guarda solo** | Dibujos por símbolo y temporalidad; indicadores por símbolo |
| 🔁 **Comparar símbolos** | Hasta 3 tickers superpuestos en escala porcentual |
| 🌗 **Tema claro y oscuro** | Y fondos pastel si prefieres algo más suave |
| ↩️ **Deshacer / rehacer** | Hasta 100 pasos |
| 🔒 **Sin cuentas ni nube** | No hay registro ni servidor propio. Los precios se descargan de Yahoo Finance |

---

## 🚀 Instalación en 3 pasos

> Solo necesitas **Node.js**. Nada más.

### 1. Instala Node.js

Descarga la versión **LTS** (22 o superior) de **<https://nodejs.org>** e instálala con las opciones por defecto.

Para comprobarlo, abre una terminal (en Windows: tecla <kbd>Win</kbd>, escribe `cmd`, <kbd>Intro</kbd>) y escribe:

```bash
node -v
```

Si ves algo como `v22.x.x`, ya está.

### 2. Descarga VistaLocal

**Opción fácil:** en la página del repositorio pulsa **Code → Download ZIP** y descomprímelo donde quieras (por ejemplo, en `Documentos`).

**Opción con Git:**

```bash
git clone https://github.com/InversorIbex/analisislocal.git
cd analisislocal
```

### 3. Ábrelo

| Sistema | Qué hacer |
|---|---|
| 🪟 **Windows** | Doble clic en **`iniciar.bat`** |
| 🍎 **macOS** / 🐧 **Linux** | En una terminal dentro de la carpeta: `./iniciar.sh` |

La primera vez instala las dependencias (1 o 2 minutos). Después se abre el navegador en **<http://localhost:1420>** y ya puedes usarlo.

> 💡 Deja abierta la ventana negra de la terminal mientras uses la app. Para salir, ciérrala.

<details>
<summary><b>Prefiero hacerlo a mano</b></summary>

```bash
npm install      # solo la primera vez
npm run dev      # arranca en http://localhost:1420
```

</details>

---

## 🖥️ Versión de escritorio (opcional, para desarrolladores)

VistaLocal también funciona como app de escritorio con [Tauri](https://tauri.app), en su propia ventana y sin navegador.

**Requisitos extra:**

- [Rust](https://www.rust-lang.org/tools/install) (stable)
- **Windows:** [Microsoft C++ Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/) con la carga de trabajo *Desarrollo para el escritorio con C++*. WebView2 ya viene con Windows 10 y 11.
- **macOS:** `xcode-select --install`
- **Linux:** consulta los [requisitos previos de Tauri](https://tauri.app/start/prerequisites/)

```bash
npm install
npm run tauri dev
```

> ⚠️ **Estado actual:** los datos de mercado pasan por el proxy del servidor de desarrollo de Vite. Funcionan en `npm run dev` y en `npm run tauri dev`, pero **un instalador generado con `npm run tauri build` todavía no puede descargar precios**. Hasta que eso se resuelva, usa los modos anteriores.

---

## 📖 Cómo se usa

### Cambiar de símbolo
Empieza a escribir en cualquier parte del gráfico (por ejemplo `MSFT`) y se abre el buscador. También puedes pulsar el ticker arriba a la izquierda.

### Indicadores con tus propios valores
1. Pulsa **Indicadores** en la barra superior.
2. Elige uno (por ejemplo *Media móvil simple*). Se abre un **formulario**:
   - **Parámetros:** longitud (20, 50, 200…), desviaciones, niveles de sobrecompra/sobreventa, fuente (cierre, apertura, HL2…).
   - **Estilo:** una fila por cada línea del indicador con **casilla de visible, color (40 tonos + personalizado), grosor (1–4 px) y trazo** (continuo, discontinuo, punteado), con vista previa. Por ejemplo, en Bollinger puedes poner la media en naranja gruesa y las bandas en azul punteado, o en el MACD cambiar los colores del histograma.
3. Pulsa **Añadir**.

¿Quieres cambiarlo después? **Pulsa su nombre en la leyenda** (arriba a la izquierda del gráfico). Al pasar el ratón por encima aparecen 👁 ocultar, ⚙ configuración y × eliminar.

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

- La vela en curso se mueve y aparecen velas nuevas. Si estás viendo la última vela, el gráfico avanza solo; si estás mirando el pasado, **no te mueve de sitio**.
- ⟳ actualiza al momento y ⏸ pausa o reanuda la actualización (la app recuerda tu elección).
- Con la ventana minimizada no se hacen peticiones; al volver se pone al día.
- Yahoo Finance da datos gratuitos que, según el mercado, pueden llevar **unos 15 minutos de retraso**.

### Dibujar
Elige una herramienta en la barra izquierda (al pasar el ratón por cada icono se despliega su grupo) y haz clic en el gráfico para marcar los puntos.

| Grupo | Herramientas |
|---|---|
| Líneas | Tendencia, extendida, rayo, línea de información, horizontal, rayo horizontal, vertical, cruz, canal paralelo, horquilla de Andrews |
| Gann y Fibonacci | Retroceso, extensión, canal y zonas temporales de Fibonacci, abanico de Gann |
| Patrones | XABCD (con ratios), ABCD, hombro-cabeza-hombro (con línea de cuello), onda de impulso de Elliott |
| Formas | Rectángulo, triángulo, elipse, círculo, flecha |
| Anotaciones | Texto, nota, etiqueta de precio, flechas arriba/abajo, bandera |
| Posiciones | Larga y corta (con zona de objetivo y stop) |
| Medición | Precio y tiempo, rango de precio, rango de fechas, rango de fechas y precio |

### Editar, copiar y mover un dibujo
- **Haz clic en una línea** y aparece una barra flotante con **color**, **grosor**, **Copiar**, **bloquear** y **Eliminar**.
- Al pulsar **Copiar**, el cursor cambia a una flecha de mover ✥ y **la copia va pegada al ratón**. Llévala donde quieras y **haz clic para soltarla**. <kbd>Esc</kbd> cancela.
- **Arrastra** la línea para moverla, o sus extremos para cambiar su forma.
- **Clic derecho** sobre un dibujo: más opciones (paleta completa, trazo continuo/discontinuo/punteado, opacidad).
- La paleta tiene **40 colores** y un selector de **color personalizado** para cualquier otro tono.

### Barra izquierda: abajo del todo

| Icono | Función |
|---|---|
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

---

## 💾 Dónde se guardan tus datos

Todo queda en el almacenamiento local (`localStorage`) del navegador o de la ventana de la app. No se envía a ningún sitio.

| Qué | Clave | Se guarda por |
|---|---|---|
| Dibujos | `vistalocal.dibujos.v1` | símbolo + temporalidad (`AAPL\|1D`) |
| Indicadores | `vistalocal.indicadores.v1` | símbolo (`AAPL`) |
| Indicadores favoritos | `vistalocal.indicadores.favoritos` | — |
| Actualización automática activada | `vistalocal.autoactualizar` | — |

> ⚠️ **Ten en cuenta:**
> - Si **borras los datos de navegación** de `localhost`, se borran también tus dibujos.
> - El navegador y la app de escritorio **no comparten datos**: cada uno tiene su propio almacenamiento.
> - Usa siempre el mismo navegador y la misma dirección (`http://localhost:1420`).

---

## 🧰 Problemas frecuentes

<details>
<summary><b>«node» no se reconoce como un comando</b></summary>

Node.js no está instalado o la terminal se abrió antes de instalarlo. Instálalo desde <https://nodejs.org>, **cierra y vuelve a abrir** la terminal y prueba otra vez.
</details>

<details>
<summary><b>Port 1420 is already in use</b></summary>

Ya hay otra copia de VistaLocal abierta. Cierra la otra ventana de terminal o abre directamente <http://localhost:1420>.
</details>

<details>
<summary><b>No cargan los precios / sale un error en rojo</b></summary>

- Comprueba tu conexión a Internet.
- Yahoo Finance a veces limita las peticiones: espera un minuto y cambia de temporalidad.
- Los gráficos de 1 minuto solo tienen los últimos 5 días, y los de 5 minutos el último mes (límite de Yahoo).
</details>

<details>
<summary><b>He perdido mis dibujos</b></summary>

¿Has cambiado de navegador, de puerto o has borrado los datos de navegación? Los dibujos están en el almacenamiento de `http://localhost:1420` de ese navegador concreto. Recuerda también que los dibujos se guardan **por temporalidad**: una línea hecha en diario no aparece en 1H.
</details>

---

## 🗂️ Estructura del proyecto

```text
analisislocal/
├── iniciar.bat / iniciar.sh   Lanzadores de un clic
├── src/
│   ├── components/
│   │   ├── chart/             Gráfico y gestión del ratón sobre los dibujos
│   │   ├── drawings/          Menú contextual y barra flotante de dibujos
│   │   ├── indicators/        Lista de indicadores y formulario de parámetros
│   │   ├── layout/            Barras superior, izquierda e inferior; árbol de objetos
│   │   └── ui/                Piezas comunes (paleta de colores)
│   ├── data/                  Catálogos: indicadores, herramientas, símbolos
│   ├── lib/
│   │   ├── chart/             Cálculo y pintado de indicadores, temas, series
│   │   ├── drawings/          Geometría, pintado en canvas y guardado local
│   │   └── market/            Descarga de datos de Yahoo Finance
│   ├── state/                 Estado del gráfico (deshacer/rehacer, tema…)
│   └── types/
└── src-tauri/                 Envoltorio de escritorio (Rust + Tauri 2)
```

### Scripts

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo en <http://localhost:1420> |
| `npm run build` | Comprueba tipos y genera `dist/` |
| `npm run preview` | Sirve la versión compilada (con el mismo proxy de datos) |
| `npm run tauri dev` | App de escritorio en modo desarrollo |

---

## ⚖️ Aviso

VistaLocal es una herramienta personal de análisis técnico. **No es asesoramiento financiero.** Los datos provienen de Yahoo Finance, pueden llegar con retraso o contener errores, y su uso está sujeto a las condiciones de Yahoo.

<div align="center">

Hecho con ☕ y muchas velas japonesas.

</div>
