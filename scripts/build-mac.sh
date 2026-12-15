#!/bin/sh
# Build locally on an Apple silicon Mac. Never overwrite an installed app.
set -eu
cd "$(dirname "$0")/.."
if [ "$(uname -s)" != Darwin ] || [ "$(sysctl -n hw.optional.arm64 2>/dev/null || true)" != 1 ]; then
  echo '此脚本适用于 Apple 芯片 Mac。' >&2
  exit 1
fi
if ! xcode-select -p >/dev/null 2>&1 || ! xcrun --find clang >/dev/null 2>&1; then
  echo '请运行 xcode-select --install，安装完成后重试。' >&2
  exit 1
fi
if ! command -v go >/dev/null 2>&1; then
  echo '请先安装 Go 1.23 或更高版本，并重新打开终端。https://go.dev/dl/' >&2
  exit 1
fi
go run ./cmd/assets
go test ./...
mkdir -p dist
CGO_ENABLED=0 GOOS=darwin GOARCH=arm64 go build -trimpath -buildvcs=false -ldflags="-s -w" -o dist/MoriCam .
if [ "$#" -eq 0 ]; then
  target="$(mktemp -d)/MoriCam.app"
else
  target=$1
fi
sh scripts/package-mac.sh "$target"
printf '构建和签名校验完成。请将 %s 移到「应用程序」。\n' "$target"
if [ "$#" -eq 0 ]; then
  open -R "$target"
fi
