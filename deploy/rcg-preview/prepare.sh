#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
test "$(git branch --show-current)" = "rcg-001-chat-garden"
target=deploy/rcg-preview
mkdir -p "$target/assets"
for f in chat.html chat.css chat-i18n.js chat-history.js chat-api.js chat-rooms.js chat-controller.js chat.js chat-runtime.js chat-refresh.js chat-preview-bootstrap.js; do
  test -f "$f"
  cp "$f" "$target/assets/$f"
done
python3 - <<'PY'
from pathlib import Path
import json
p=Path("deploy/rcg-preview")
raw=p.joinpath("wrangler.template.jsonc").read_text()
config=json.loads("\n".join(line for line in raw.splitlines() if not line.lstrip().startswith("//")))
assert config["name"]=="runlu-chat-garden"
assert config["vars"]["RCG_ENABLE_WRITES"]=="false"
assert config["vars"]["RCG_PREVIEW_ACTIVE"]=="false"
assert config["vars"]["RCG_WRITE_FROM_UTC"]==""
assert config["vars"]["RCG_WRITE_UNTIL_UTC"]==""
assert config["vars"]["RCG_WRITE_GRANT_ID"]==""
assert config["vars"]["RCG_WRITE_RELEASE_ID"]==""
assert "triggers" not in config
assert config["assets"]["run_worker_first"] is True
assert config["preview_urls"] is False
config.pop("d1_databases")
p.joinpath("wrangler.readonly.json").write_text(json.dumps(config,indent=2)+"\n")
PY
echo "Read-only candidate prepared. No deployment, database binding or cloud mutation performed."
