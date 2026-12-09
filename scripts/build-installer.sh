#!/usr/bin/env bash
# Baut den Installer unter Linux ohne Wine: erst die App packen, dann NSIS direkt aufrufen.
set -euo pipefail
cd "$(dirname "$0")/.."
VERSION=$(node -p "require('./package.json').version")
npx electron-builder --win dir --x64 -c.win.signAndEditExecutable=false
node scripts/set-exe-icon.mjs "dist/win-unpacked/Better Windows.exe" build/icon.ico "$VERSION"
makensis -V2 -DVERSION="$VERSION" build/nsis/installer.nsi
ls -la dist/*.exe
