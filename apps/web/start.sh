#!/bin/sh
# Builds with the content the API has now, then serves it. A failed API call fails the build.
set -e
rm -rf .next
npx next build
exec node node_modules/next/dist/bin/next start
