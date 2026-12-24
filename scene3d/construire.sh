#!/bin/sh
# Régénère src/assets/js/mur3d.js
P=$(cd "$(dirname "$0")/.." && pwd -W); cd /c/Users/HP/MonProjetIA/AM_DIGITAL_STUDIO/_outils/studio-code
npx --no-install esbuild "$P/scene3d/scene.js" --bundle --minify --format=iife --target=es2020 --alias:three=./node_modules/three --outfile="$P/src/assets/js/mur3d.js" --log-level=warning
