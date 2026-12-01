# VistaLocal

Aplicación de escritorio para gráficos financieros locales. La interfaz sigue el aspecto y el uso de TradingView, con los datos y los dibujos guardados en el equipo.

## Requisitos

- Node.js 22+
- Rust stable y las herramientas de compilación de Visual Studio (C++)
- WebView2 (incluido en Windows 11)

## Desarrollo

```bash
npm install
npm run tauri dev
```

El frontend también puede abrirse solo en el navegador:

```bash
npm run dev
```

La fase 1 muestra un gráfico de velas con datos de ejemplo. Los datos de mercado reales llegan en fases posteriores.
