#!/usr/bin/env bash
# Builds the two site fonts from the Google Fonts sources.
# Needs curl and uv. Run: apps/web/fonts/build.sh
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

base="https://raw.githubusercontent.com/google/fonts/main/ofl"
fetch() { curl -fsSL --retry 5 --max-time 60 "$base/$1" -o "$2"; }
fetch "aneklatin/AnekLatin%5Bwdth%2Cwght%5D.ttf" "$tmp/anek.ttf"
fetch "schibstedgrotesk/SchibstedGrotesk%5Bwght%5D.ttf" "$tmp/schibsted.ttf"
fetch "aneklatin/OFL.txt" "$here/OFL-AnekLatin.txt"
fetch "schibstedgrotesk/OFL.txt" "$here/OFL-SchibstedGrotesk.txt"

run() { uvx --quiet --from 'fonttools[woff]==4.60.1' "$@"; }
subset() {
  run pyftsubset "$1" --output-file="$here/$2" --flavor=woff2 \
    --unicodes='U+0020-007E,U+00A0-00FF,U+2018,U+2019,U+201C,U+201D,U+2013,U+2014,U+2026,U+2212,U+20B9' \
    --layout-features='kern,liga,tnum,mark,ccmp,locl,calt'
}

run fonttools varLib.instancer "$tmp/anek.ttf" wdth=90 wght=800 -o "$tmp/display.ttf"
run fonttools varLib.instancer "$tmp/schibsted.ttf" wght=400:700 -o "$tmp/body.ttf"
subset "$tmp/display.ttf" display.woff2
subset "$tmp/body.ttf" body.woff2

wc -c "$here"/*.woff2
