#!/usr/bin/env bash
# Builds the three site fonts from the Google Fonts sources.
# Needs curl and uv. Run: apps/web/fonts/build.sh
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

base="https://raw.githubusercontent.com/google/fonts/main/ofl"
curl -fsSL --retry 5 --max-time 60 "$base/bricolagegrotesque/BricolageGrotesque%5Bopsz%2Cwdth%2Cwght%5D.ttf" -o "$tmp/bricolage.ttf"
curl -fsSL --retry 5 --max-time 60 "$base/instrumentsans/InstrumentSans%5Bwdth%2Cwght%5D.ttf" -o "$tmp/instrument.ttf"
curl -fsSL --retry 5 --max-time 60 "$base/bricolagegrotesque/OFL.txt" -o "$here/OFL-BricolageGrotesque.txt"
curl -fsSL --retry 5 --max-time 60 "$base/instrumentsans/OFL.txt" -o "$here/OFL-InstrumentSans.txt"

characters='U+0020-007E,U+00A0-00FF,U+2018,U+2019,U+201C,U+201D,U+2013,U+2014,U+2026,U+2212,U+20B9'

run() { uvx --quiet --from 'fonttools[woff]==4.60.1' "$@"; }
subset() {
  run pyftsubset "$1" --output-file="$here/$2" --flavor=woff2 \
    --unicodes="${3:-$characters}" \
    --layout-features='kern,liga,tnum,mark,ccmp,locl,calt'
}

run fonttools varLib.instancer "$tmp/bricolage.ttf" opsz=96 wdth=82 wght=700 -o "$tmp/display.ttf"
run fonttools varLib.instancer "$tmp/bricolage.ttf" opsz=24 wdth=100 wght=600 -o "$tmp/heading.ttf"
run fonttools varLib.instancer "$tmp/instrument.ttf" wdth=100 wght=400:700 -o "$tmp/body.ttf"

subset "$tmp/display.ttf" display.woff2
subset "$tmp/heading.ttf" heading.woff2
subset "$tmp/body.ttf" body.woff2
# Instrument Sans has no rupee sign, so body text borrows this one glyph.
subset "$tmp/heading.ttf" rupee.woff2 U+20B9

wc -c "$here"/*.woff2
