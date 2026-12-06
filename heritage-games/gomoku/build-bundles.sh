#!/bin/sh
set -eu
cd "$(dirname "$0")"
esbuild=${ESBUILD:-esbuild}
if [ "${1:-}" = --check ]; then
  scratch=$(mktemp -d)
  trap 'rm -rf "$scratch"' EXIT
else
  scratch=.
fi
"$esbuild" gui.mjs --bundle --format=iife --target=safari13 --outfile="$scratch/game.js"
"$esbuild" ai-worker.mjs --bundle --format=iife --target=safari13 --outfile="$scratch/ai.js"
if [ "$scratch" != . ]; then
  cmp game.js "$scratch/game.js"
  cmp ai.js "$scratch/ai.js"
fi
node build.mjs "$@"
