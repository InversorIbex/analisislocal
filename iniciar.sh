#!/usr/bin/env bash
# VistaLocal - lanzador de un clic para macOS y Linux.
set -e
cd "$(dirname "$0")"
if ! command -v node >/dev/null 2>&1; then
  echo "[!] No se ha encontrado Node.js. Descárgalo de https://nodejs.org (versión LTS)."
  exit 1
fi
if [ ! -d node_modules ]; then
  echo "Instalando dependencias (solo la primera vez)..."
  npm install
fi
echo
echo "  VistaLocal arrancando en http://localhost:1420"
echo "  Deja esta terminal abierta mientras uses la app. Ctrl+C para salir."
echo
npm run dev -- --open
