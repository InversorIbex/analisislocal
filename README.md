<div align="center">

# 📈 VistaLocal

**Free, open-source trading charts that live on your computer.**
Your lines, shapes and indicators are saved on your PC: open the Apple chart tomorrow and it will be exactly as you left it.

![React](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178c6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white)
![Tauri](https://img.shields.io/badge/Tauri-2-24c8db?logo=tauri&logoColor=white)
![No accounts](https://img.shields.io/badge/accounts-none-089981)
![License GPL-3.0](https://img.shields.io/badge/license-GPL--3.0-blue)
![13 languages](https://img.shields.io/badge/languages-13-ff6fa5)

**English** · [Español](README.es.md)

🌍 **[Website](https://inversoribex.github.io/web-analisisLocal/)** ·
⬇️ **[Download](https://github.com/InversorIbex/analisislocal/releases/latest)** ·
[Install](#-installation) ·
[How to use](#-how-to-use) ·
[Shortcuts](#️-keyboard-shortcuts) ·
[Troubleshooting](#-troubleshooting)

</div>

---

## ✨ Features

| | |
|---|---|
| 🕯️ **7 chart types** | Candles, hollow candles, Heikin Ashi, bars, line, area and baseline |
| ⏱️ **10 timeframes** | From 1 minute to monthly |
| ✏️ **70+ drawing tools** | Trend lines, channels, regression, pitchforks, Fibonacci (retracement, extension, fan, circles, arcs), Gann box and fan, harmonic patterns, Elliott waves, **anchored VWAP**, **fixed-range volume profile**, brushes, arrows, shapes (rotated rectangle, polyline, arc, curves…), callouts, icons, long/short positions, measuring tools… You can also draw in the future area of the chart |
| ⭐ **Watchlist** | On the right: your stocks with last price and daily change; one click opens their chart |
| 📊 **35+ configurable indicators** | Moving averages (SMA, EMA, Hull, DEMA, TEMA, VWMA), Bollinger, Keltner, Donchian, RSI, Stochastic RSI, MACD, Stochastic, ADX, Aroon, CCI, MFI, Chaikin MF, OBV, ATR, TTM Squeeze, Ichimoku, Supertrend, SAR, pivots, VWAP, volume profile, golden/death cross… **You choose the values** and can add the same indicator several times with different values |
| 🧭 **Advanced indicators** | **Another timeframe** (the daily SMA 200 on a 1-hour chart), **average of an oscillator** (RSI moving average), **relative strength** against the index (and Mansfield RS), **candlestick patterns** and **RSI divergences** marked on the chart |
| 🔎 **Market scanner** | Search the S&P 500, Nasdaq, Dow Jones, IBEX 35, DAX, CAC 40, FTSE MIB, SMI, FTSE 100, Euro Stoxx 50, crypto or your watchlist for symbols that meet your conditions: oversold, golden cross, 52-week highs, unusual volume, patterns… |
| 🧪 **No-code backtesting** | "Buy when…", "sell when…", stop and target in % or ATR. Returns, win rate, max drawdown, equity curve and trades marked on the chart. Save your strategies |
| 🔔 **Alerts** | On price, on **indicators** (RSI, moving-average crosses, patterns…) and on **trend lines**. With active alerts, VistaLocal keeps watching from the system tray when you close the window |
| 💰 **Dividends** | Charts are dividend-adjusted by default (**ADJ** button to see real prices). Dividends and splits can be marked under their candle |
| 🟢 **Live prices** | Auto-refresh (every 30 s on 1m/5m, 1 min intraday, 2 min daily) without moving your zoom or drawings. Pause with one click |
| 🎨 **Per-line styling** | Colour, thickness, stroke and visibility of every line of every indicator (Bollinger bands, MACD/signal/histogram, Ichimoku…) |
| 💾 **Everything saves itself** | Each chart remembers its drawings and zoom; your indicators follow you from one ticker to another. When you open the app you're back on your last chart |
| 🔁 **Compare symbols** | Up to 3 tickers overlaid, as a line or candles, on a percentage scale or on their own left axis |
| 🌐 **13 languages** | English, Spanish, Portuguese, Turkish, German, French, Italian, Japanese, Korean, Chinese, Indonesian, Vietnamese and Hindi. 🌐 button at the top right |
| 🌗 **Light and dark themes** | Plus pastel backgrounds if you prefer something softer |
| ↩️ **Undo / redo** | Up to 100 steps |
| 🔒 **No accounts, no cloud** | No sign-up and no server of our own. Prices come from Yahoo Finance; if it fails, from its second server, Binance (crypto) or Twelve Data, Alpha Vantage, Finnhub or Tiingo with your free key (🔑 Data button) |

---

## 📥 Installation

### Option 1 · Download the installer (recommended)

No terminal, no Node.js, nothing technical: it installs like any other program.

1. Go to **[Releases](https://github.com/InversorIbex/analisislocal/releases/latest)**.
2. Under *Assets*, download the file for your system:

   | System | Download |
   |---|---|
   | 🪟 **Windows 10 / 11** | `VistaLocal_x.y.z_x64-setup.exe` |
   | 🍎 **macOS** (Intel and Apple Silicon) | `VistaLocal_x.y.z_universal.dmg` |
   | 🐧 **Linux** | `.AppImage` (any distro) · `.deb` (Ubuntu/Debian) · `.rpm` (Fedora) |

3. Open it and follow the wizard. VistaLocal will appear in the Start menu or in Applications.

<details>
<summary><b>🪟 Windows says "Windows protected your PC"</b></summary>

It appears because the app doesn't have a paid digital signature, not because anything is wrong with it. Click **More info → Run anyway**. It only happens the first time.
</details>

<details>
<summary><b>🍎 macOS says it can't be opened because it's from an unidentified developer</b></summary>

Drag VistaLocal to *Applications* and then:

- **Right-click** the app → **Open** → **Open**, or
- **System Settings → Privacy & Security** → scroll down to the VistaLocal notice → **Open Anyway**.

If macOS says the app "is damaged", run `xattr -cr /Applications/VistaLocal.app` in Terminal and open it again.
</details>

<details>
<summary><b>🐧 Linux: the AppImage doesn't start</b></summary>

Make it executable: `chmod +x VistaLocal_*.AppImage` and open it with a double click or from the terminal.
</details>

### Option 2 · Run it in the browser from the source code

Useful if you want the latest version of the repository or to modify the app. You only need **Node.js**.

1. Install **[Node.js](https://nodejs.org)** LTS (22 or later). To check: `node -v`.
2. Get the code: **Code → Download ZIP** (and unzip it) or
   ```bash
   git clone https://github.com/InversorIbex/analisislocal.git
   ```
3. Open it:

   | System | What to do |
   |---|---|
   | 🪟 Windows | Double-click **`iniciar.bat`** |
   | 🍎 macOS / 🐧 Linux | In a terminal inside the folder: `./iniciar.sh` |

The first time it installs the dependencies (1 or 2 minutes). Then **<http://localhost:1420>** opens in your browser.

> 💡 Keep the terminal window open while you use the app. To quit, close it.

### Option 3 · Build the desktop app yourself

For developers. Besides Node.js you need:

- [Rust](https://www.rust-lang.org/tools/install) (stable)
- **Windows:** [Microsoft C++ Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/) with *Desktop development with C++* (WebView2 already ships with Windows 10 and 11)
- **macOS:** `xcode-select --install`
- **Linux:** the [Tauri prerequisites](https://tauri.app/start/prerequisites/)

```bash
npm install
npm run tauri dev     # the app in development mode
npm run tauri build   # builds the installer in src-tauri/target/release/bundle/
```

---

## 📖 How to use

### Change symbol
Start typing anywhere on the chart (for example `MSFT`) and the search opens. You can also click the ticker at the top left.

### Language
Click **🌐** at the top right and choose one of the 13 languages. The first time, the app uses your system language.

### Indicators with your own values
1. Click **Indicators** in the top bar.
2. Pick one (for example *Simple moving average*). A **form** opens:
   - **Parameters:** length (20, 50, 200…), deviations, overbought/oversold levels, source (close, open, HL2…).
   - **Style:** one row per indicator line with **visibility, colour (40 shades + custom), thickness (1–4 px) and stroke** (solid, dashed, dotted), with a preview. For example, in Bollinger you can make the average thick orange and the bands dotted blue, or change the MACD histogram colours.
3. Click **Add**.

Want to change it later? **Click its name in the legend** (top left of the chart). On hover you'll see 👁 hide, ⚙ settings and × remove. Indicator panes (RSI, MACD…) also have these buttons at their top right.

You can also go straight to the line: hovering over a moving average (or any indicator line) turns the cursor into an arrow; **right-click** to change its colour, thickness and stroke, open the settings, hide or remove it, and **double-click** to open the settings.

Indicators are **the same for every ticker**: if you add an SMA 50 on AAPL, you'll still see it when you switch to MSFT.

### Advanced indicators
In each indicator's form:
- **Timeframe**: calculates the indicator with bigger candles than the chart's. For example, a **1D** SMA 200 on a 1-hour chart (drawn as steps).
- **Line average**: on RSI, CCI, MFI, OBV, ATR, Momentum, ROC, %R, CMF and relative strength, set a period above 0 to add the average of its line.
- **Relative strength / Mansfield**: leaving "Compare with" empty uses the index of its exchange (IBEX for `.MC`, DAX for `.DE`, S&P 500 for the US…); type another ticker if you like.
- **Candlestick patterns**, **RSI divergences** and **Golden/death cross** are regular indicators: add them from *Indicators*.

### Scanner
Funnel button in the right column. Choose a list, the timeframe and the conditions (all must be met) and click **Scan**. Clicking a result opens its chart; ☆ adds it to your watchlist. It keeps working even if you close the panel.

### Test a strategy (backtesting)
Flask button in the right column. Define when to **buy** (or sell short) and, optionally, when to **exit**, with stop and target in % or in multiples of the ATR. Click **Test**: it's simulated with all the candles of the active chart. The signal is checked at the close and the order enters at the **next open**; if stop and target are both touched in one candle, the stop counts. Click a trade to see it on the chart. Save your strategies by name to reuse them (or delete them).

> Past results don't guarantee future ones: use it to discard ideas, not to confirm them.

### Alerts
Bell button. Besides price alerts, the **Indicator / pattern** tab creates alerts like "RSI(14) crosses above 30 on 1D" or "SMA 50 crosses SMA 200". On a trend line or ray: **right-click → Add alert on this line** (if you move the line, the alert follows it). With active alerts, closing the window keeps the app in the **system tray** watching; to quit completely: right-click its icon → **Quit**.

### Watchlist
The right panel shows the stocks you follow with their **last price, change and change %** (updated every minute). One click opens their chart.
- **+** searches and adds a symbol; the **⭐** next to the ticker (top) adds or removes the one you're viewing.
- Hover over a row and click **×** to remove it; **drag it** to reorder.
- The icon in the right column shows or hides the panel.

> Tip: in number fields, the <kbd>↑</kbd> <kbd>↓</kbd> arrows raise and lower the value, and <kbd>Enter</kbd> saves.

### Live prices
While the app is open, prices **update automatically**. In the bottom bar you'll see:

> 🟢 **Live** · updated 12 s ago · every 1 min ⟳ ⏸

| Timeframe | Updates every |
|---|---|
| 1m, 5m | 30 s |
| 15m, 30m, 1H, 2H, 4H | 1 min |
| 1D | 2 min |
| 1W, 1M | 5 min |

- The current candle moves and new candles appear **without moving the screen**: your zoom, the area you were looking at, the height of the panes (RSI, MACD…) and your drawings stay put. Only if you're looking at the last candle does the chart scroll to show the new one (like any platform).
- ⟳ refreshes right away and ⏸ pauses or resumes auto-refresh (the app remembers your choice).
- While the window is minimised no requests are made; it catches up when you come back.
- Yahoo Finance provides free data which, depending on the market, may be **about 15 minutes delayed**.

### Data sources
The bottom bar shows where the current chart's data comes from. Click **🔑 Data** (top bar) to add free keys for Twelve Data, Alpha Vantage, Finnhub or Tiingo; they're used if Yahoo fails, or first if you tick *Use it first*. Keys are stored only on your computer and only sent to their provider.

### Drawing
Pick a tool in the left bar (hovering each icon opens its group) and click on the chart to place the points.

| Group | Tools |
|---|---|
| Lines | Trend line, ray, info line, extended line, trend angle, horizontal line, horizontal ray, vertical line, cross · Channels: parallel, regression, flat top/bottom, disjoint · Pitchforks: Andrews, Schiff, modified Schiff |
| Gann and Fibonacci | Fibonacci retracement, extension, channel, time zones, fan, circles and arcs · Gann box and fan |
| Patterns | XABCD and Cypher (with ratios), head and shoulders, ABCD, triangle, three drives · Elliott: impulse 12345, corrective ABC, triangle ABCDE, double combination WXY |
| Forecasting and measurement | Long and short position · Volume: anchored VWAP and fixed-range volume profile (with POC and value area) · Price range, date range and date & price range |
| Geometric shapes | Brushes: brush and highlighter (freehand) · Arrows: marker, arrow, up/down marks · Shapes: rectangle, rotated rectangle, path, circle, ellipse, polyline, triangle, arc, curve, double curve |
| Annotations | Text, note, callout, price label, flag |
| Icons | Heart, star, check mark, cross mark, thumbs, fire, rocket, bell, warning, money, target |

- **Brush and highlighter**: drag with the button held down.
- **Path and polyline**: one click per point; finish with a **double click**, <kbd>Enter</kbd> or right-click. The polyline closes if you click its first point.
- You can also draw in the **empty area on the right** (future dates).

### Edit, copy and move a drawing
- **Click a line** and a floating bar appears with **colour**, **thickness**, **Copy**, **lock** and **Delete**.
- Hovering a drawing turns the cursor into an arrow (and into a hand over its handles).
- When you click **Copy**, **the copy sticks to the mouse**: press, **drag it with the button held and release** where you want (or just click). That's how you place parallel lines in a second. <kbd>Esc</kbd> cancels.
- **<kbd>Ctrl</kbd> + drag** a drawing to create a copy and move it, leaving the original in place.
- **Drag** the line to move it, or its ends to reshape it.
- **Right-click** a drawing: full palette, thickness, stroke, opacity, edit text, copy, bring to front / send to back, hide, lock and delete.
- The palette has **40 colours** and a **custom colour** picker for any other shade.

### Left bar: at the bottom

| Icon | What it does |
|---|---|
| 📏 Measure | Measures price, percentage, candles and time between two points |
| 🔍 Zoom | Drag over the chart to zoom into that range |
| 🧲 Magnet | Snaps points to the close (weak) or to open/high/low/close (strong) |
| ✏️ Keep tool | Keep drawing with the same tool without picking it again |
| 🔒 Lock all | Prevents moving drawings by accident |
| 👁 Hide drawings | Hides them without deleting them |
| 🗑 Remove drawings | Deletes all drawings on the current chart (<kbd>Ctrl</kbd>+<kbd>Z</kbd> brings them back) |
| 🗂 Object tree | List of indicators and drawings: hide, lock, configure or remove each one |

---

## ⌨️ Keyboard shortcuts

| Shortcut | Action |
|---|---|
| Type letters | Search symbol |
| <kbd>Alt</kbd>+<kbd>T</kbd> | Trend line |
| <kbd>Alt</kbd>+<kbd>H</kbd> | Horizontal line |
| <kbd>Alt</kbd>+<kbd>V</kbd> | Vertical line |
| <kbd>Alt</kbd>+<kbd>F</kbd> | Fibonacci retracement |
| <kbd>Ctrl</kbd>+<kbd>C</kbd> / <kbd>Ctrl</kbd>+<kbd>V</kbd> | Copy / paste the selected drawing (the copy follows the mouse) |
| <kbd>Del</kbd> or <kbd>Backspace</kbd> | Delete the selected drawing |
| <kbd>Ctrl</kbd>+<kbd>Z</kbd> | Undo |
| <kbd>Ctrl</kbd>+<kbd>Y</kbd> or <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>Z</kbd> | Redo |
| <kbd>Esc</kbd> | Cancel the drawing or copy in progress and go back to the crosshair |
| Double-click a text | Edit it |
| Double-click an indicator line | Open its settings |
| <kbd>Enter</kbd> / double-click | Finish a path or polyline |
| <kbd>Ctrl</kbd> + drag a drawing | Clone it |

---

## 💾 Where your data is stored

Nothing is sent anywhere: there are no accounts and no VistaLocal server.

- **Installed app:** each setting is a JSON file in **`Documents/VistaLocal/datos`** (on Windows, if your Documents folder is in OneDrive, it will be there). They're written a moment after each change and always before closing. Updating to a new version keeps them.
- **Browser version:** the browser's local storage (`localStorage`) for `http://localhost:1420`.
- **Backups:** ⚙ → *Your data and backups…* exports a single file with all your drawings, indicators, lists and settings, which you can import on another computer.

| What | Key | Saved per |
|---|---|---|
| Drawings (points, colour, thickness, stroke, opacity, text, lock, visibility) | `vistalocal.dibujos.v1` | symbol + timeframe (`AAPL\|1D`) |
| Indicators (parameters, source, colour/thickness/stroke of each line, visibility) | `vistalocal.indicadores.v2` | — (the same for every symbol) |
| Watchlist and whether the panel is open | `vistalocal.seguimiento.v1` · `vistalocal.seguimiento.abierto` | — |
| Chart zoom and position | `vistalocal.vistas.v1` | symbol + timeframe |
| Last open chart (symbol, timeframe, type, scale, grid, comparisons) | `vistalocal.sesion.v1` | — |
| Language | `vistalocal.idioma` | — |
| Data provider keys | `vistalocal.proveedores.v1` | — |

> ⚠️ **Keep in mind:**
> - The installed app and the browser version **don't share data**.
> - In the browser version, if you **clear your browsing data** for `localhost` your drawings are deleted too. Always use the same browser and address (`http://localhost:1420`).

---

## 🧰 Troubleshooting

<details>
<summary><b>Browser version: "node" is not recognized as a command</b></summary>

Node.js isn't installed, or the terminal was opened before installing it. Install it from <https://nodejs.org>, **close and reopen** the terminal and try again.
</details>

<details>
<summary><b>Browser version: "Port 1420 is already in use"</b></summary>

Another copy of VistaLocal is already running. Close the other terminal window or open <http://localhost:1420> directly.
</details>

<details>
<summary><b>Prices don't load / a red error appears</b></summary>

- Check your Internet connection.
- Yahoo Finance sometimes rate-limits requests: wait a minute and switch timeframe.
- Add a free key for another provider (🔑 Data) so VistaLocal can fall back to it.
- 1-minute charts only have the last 5 days, and 5-minute charts the last month (Yahoo limit).
</details>

<details>
<summary><b>I lost my drawings</b></summary>

Did you switch from the browser version to the installed app (or the other way round), change browser or clear your browsing data? Each one keeps its own drawings. Also remember drawings are saved **per timeframe**: a line drawn on daily doesn't appear on 1H.
</details>

---

## 🗂️ Project structure

```text
analisislocal/
├── iniciar.bat / iniciar.sh   One-click launchers
├── notas/                     Release notes (one file per version, all languages)
├── scripts/                   Helpers (e.g. i18n-revisar.cjs: missing translations)
├── src/
│   ├── components/
│   │   ├── chart/             Chart and mouse handling for drawings
│   │   ├── drawings/          Drawing context menu and floating bar
│   │   ├── escaner/           Market scanner
│   │   ├── estrategia/        Backtesting panel
│   │   ├── indicators/        Indicator list and parameter form
│   │   ├── layout/            Top, left and bottom bars; object tree
│   │   └── ui/                Shared pieces (colour palette, condition editor)
│   ├── data/                  Catalogues: indicators, tools, symbols, index lists
│   ├── i18n/                  Languages: tr() and locales/<lang>.json
│   ├── lib/
│   │   ├── chart/             Indicator maths and painting, themes, series
│   │   ├── drawings/          Geometry, canvas painting and local saving
│   │   └── market/            Market data (Yahoo, Binance and key-based providers)
│   ├── state/                 Chart state (undo/redo, theme, alerts…)
│   └── types/
├── src-tauri/                 Desktop app (Rust + Tauri 2) and price downloads
└── .github/workflows/         Automatic installer builds
```

### Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Dev server at <http://localhost:1420> |
| `npm run build` | Type-checks and builds `dist/` |
| `npm run preview` | Serves the built version (with the same data proxy) |
| `npm run tauri dev` | Desktop app in development mode |
| `npm run tauri build` | Builds the installer for your system in `src-tauri/target/release/bundle/` |
| `node scripts/i18n-revisar.cjs` | Shows how many texts each language has translated |

### Translations

The code is written in Spanish: visible texts go inside `tr("…")` and each `src/i18n/locales/<lang>.json` maps *Spanish text → translation* (`{0}`, `{1}` are placeholders). If a translation is missing, the Spanish text is shown. Native speakers are very welcome to improve them with a pull request. 💗

### Releasing a new version

Windows, macOS and Linux installers are built automatically by GitHub Actions (`.github/workflows/release.yml`):

1. Bump the version in `package.json`, `src-tauri/tauri.conf.json` and `src-tauri/Cargo.toml`.
2. Write the release notes in `notas/vX.Y.Z.md` (one collapsible section per language).
3. Create and push the tag:
   ```bash
   git tag v0.6.0
   git push origin v0.6.0
   ```
4. In about 15 minutes the release is **published** with the installers and the notes.

### How prices arrive

| Mode | Path |
|---|---|
| Installed app / `tauri dev` | The app requests data from Rust (`src-tauri/src/lib.rs`, `yahoo` command), only to an allowed list of providers |
| Browser (`npm run dev`) | Vite dev-server proxy (`/api/mercado`, `/api/buscar`…), because those services don't accept direct calls from a web page (CORS) |

---

## ⚖️ License and notices

VistaLocal is **free software** under the **[GNU GPL v3.0 or later](LICENSE)**: you can use, study, modify and share it for free. If you distribute a modified version, it must remain free, with its source code published under the same license.

VistaLocal is a personal technical analysis tool. **It is not financial advice.** Data comes from Yahoo Finance (and the providers you configure), may be delayed or contain errors, and its use is subject to each provider's terms.

<div align="center">

Made with ☕ and lots of candlesticks.

</div>
