#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
[ -f dist/MoriCam ] || { echo "Run ./build.sh first" >&2; exit 1; }
dest="${1:-dist/MoriCam.app}"
if [ -e "$dest" ]; then echo "Target already exists: $dest" >&2; exit 1; fi
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
app="$tmp/MoriCam.app/Contents"
mkdir -p "$app/MacOS" "$app/Resources/idle"
cp -X dist/MoriCam "$app/MacOS/"
cp -X scripts/macos/Info.plist "$app/"
cp -X scripts/macos/MoriCam.icns LICENSE "$app/Resources/"
cp -RX licenses "$app/Resources/"
xcrun clang -fobjc-arc -O2 -Wall -framework Foundation -framework CoreGraphics -framework ImageIO \
  native/macos/standby.m -o "$tmp/standby"
"$tmp/standby" public/idle "$app/Resources/idle"
xcrun clang -arch arm64 -mmacosx-version-min=13.0 -fobjc-arc -O2 -Wall \
  -framework Foundation -framework CoreMedia -framework CoreVideo -framework CoreMediaIO \
  -framework CoreGraphics -framework ImageIO native/macos/send.m -o "$app/MacOS/MoriCamOutput"
codesign --force --sign - "$app/MacOS/MoriCamOutput"
codesign --force --sign - "$tmp/MoriCam.app"
codesign --verify --deep --strict "$tmp/MoriCam.app"
mkdir -p "$(dirname "$dest")"
cp -RX "$tmp/MoriCam.app" "$dest"
codesign --verify --deep --strict "$dest"
