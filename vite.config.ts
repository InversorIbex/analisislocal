import { fileURLToPath, URL } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const host = process.env.TAURI_DEV_HOST;

export default defineConfig(() => ({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  clearScreen: false,
  server: {
    port: 1420,
    strictPort: true,
    host: host || false,
    hmr: host
      ? {
          protocol: "ws",
          host,
          port: 1421,
        }
      : undefined,
    watch: {
      ignored: ["**/src-tauri/**"],
    },
    proxy: {
      "/api/mercado": {
        target: "https://query1.finance.yahoo.com",
        changeOrigin: true,
        rewrite: (ruta) => ruta.replace(/^\/api\/mercado/, ""),
        headers: { "User-Agent": "Mozilla/5.0" },
      },
      "/api/mercado2": {
        target: "https://query2.finance.yahoo.com",
        changeOrigin: true,
        rewrite: (ruta) => ruta.replace(/^\/api\/mercado2/, ""),
        headers: { "User-Agent": "Mozilla/5.0" },
      },
      "/api/binance": {
        target: "https://api.binance.com",
        changeOrigin: true,
        rewrite: (ruta) => ruta.replace(/^\/api\/binance/, ""),
      },
      "/api/twelvedata": { target: "https://api.twelvedata.com", changeOrigin: true, rewrite: (ruta) => ruta.replace(/^\/api\/twelvedata/, "") },
      "/api/alphavantage": { target: "https://www.alphavantage.co", changeOrigin: true, rewrite: (ruta) => ruta.replace(/^\/api\/alphavantage/, "") },
      "/api/finnhub": { target: "https://finnhub.io", changeOrigin: true, rewrite: (ruta) => ruta.replace(/^\/api\/finnhub/, "") },
      "/api/tiingo": { target: "https://api.tiingo.com", changeOrigin: true, rewrite: (ruta) => ruta.replace(/^\/api\/tiingo/, "") },
      "/api/buscar": {
        target: "https://query2.finance.yahoo.com",
        changeOrigin: true,
        rewrite: (ruta) => ruta.replace(/^\/api\/buscar/, ""),
        headers: { "User-Agent": "Mozilla/5.0" },
      },
    },
  },
}));
