#!/bin/sh
# Usage: package-windows.sh PAYLOAD_DIR ABSOLUTE_OUTPUT_EXE [additional NSIS options]
set -eu
cd "$(dirname "$0")/.."
payload=$(cd "$1" && pwd)
output=$2
shift 2
test "$(find "$payload/idle" -name '*.jpg' | wc -l)" -eq 192
cp docs/Guide.txt LICENSE "$payload/"
mkdir -p "$payload/licenses"
cp licenses/*.txt licenses/THIRD_PARTY.md native/windows/*.txt "$payload/licenses/"
cp "${NSIS_COPYING:?Set NSIS_COPYING to the NSIS COPYING file}" "$payload/licenses/NSIS-COPYING.txt"
id=$(shasum -a 256 "$payload/MoriCamSource.dll" | cut -c1-10 | tr a-f A-F)
(
  cd "$payload"
  for file in idle/*.jpg licenses/*.txt licenses/THIRD_PARTY.md; do
    case "$file" in
      idle/*) file="Resources/$file" ;;
    esac
    printf 'Delete "$INSTDIR\\%s"\n' "$(echo "$file" | tr '/' '\\\\')"
  done
) > "$payload/remove-files.nsh"
makensis -V2 "-DPAYLOAD=$payload" "-DDLL_ID=$id" "-DOUT=$output" "$@" native/windows/setup.nsi
