#!/bin/sh
set -eu
cd "$(dirname "$0")"
export CGO_ENABLED=0
go run ./cmd/assets
go test ./...
mkdir -p dist
GOOS=darwin GOARCH=arm64 go build -buildvcs=false -trimpath -ldflags="-s -w" -o dist/MoriCam .
GOOS=windows GOARCH=amd64 go build -buildvcs=false -trimpath -ldflags="-s -w -H=windowsgui" -o dist/MoriCam.exe .
cp -R licenses docs dist/
cp LICENSE THIRD_PARTY.md SECURITY.md CONTRIBUTING.md README.md README.en.md README.zh-CN.md dist/
