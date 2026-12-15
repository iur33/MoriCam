#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
[ -f dist/MoriCam ] || { echo "Run ./build.sh first" >&2; exit 1; }
dest="${1:-dist/MoriCam.app}"
if [ -e "$dest" ]; then echo "Target already exists: $dest" >&2; exit 1; fi
# Finder metadata in synced folders can interfere with signing.
tmp=$(mktemp -d)
app="$tmp/MoriCam.app/Contents"
mkdir -p "$app/MacOS" "$app/Resources"
cp -X dist/MoriCam "$app/MacOS/"
cp -X scripts/macos/Info.plist "$app/"
cp -X scripts/macos/MoriCam.icns LICENSE "$app/Resources/"
cp -RX licenses "$app/Resources/"
codesign --force --sign - "$tmp/MoriCam.app"
codesign --verify --strict "$tmp/MoriCam.app"
mkdir -p "$(dirname "$dest")"
mv "$tmp/MoriCam.app" "$dest"
rmdir "$tmp"
