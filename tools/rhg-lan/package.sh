#!/bin/bash
set -euo pipefail
cd -- "$(dirname -- "$0")/../.."
out="${1:?provide an absolute output directory}"
mkdir -p "$out/site"
cp tools/rhg-lan/{README.md,启动赶牛蛋.command} "$out/"
git archive HEAD heritage-games runlu-language.js | tar -x -C "$out/site"
cp tools/rhg-lan/index.html.template "$out/site/index.html"
