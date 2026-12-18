#!/usr/bin/env bash
# Gera site/vendor/firebase-mesa.js (Firebase empacotado, sem depender de CDN). Uso: scripts/firebase/gerar-sdk.sh
set -e
cd "$(dirname "$0")"
[ -d node_modules ] || npm install --no-audit --no-fund
npx esbuild entrada.js --bundle --format=esm --minify --legal-comments=eof --target=es2020 --outfile=../../site/vendor/firebase-mesa.js
