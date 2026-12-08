#!/bin/bash
set -eu
cd -- "$(dirname -- "$0")"
dir="$(pwd -P)"
stopped=0
# Only signal an exact listener from this package, owned by this Mac user.
while IFS= read -r pid; do
    [[ "$pid" =~ ^[0-9]+$ ]] || continue
    owner="$(/bin/ps -o uid= -p "$pid" | /usr/bin/tr -d '[:space:]')"
    [[ "$owner" == "$(/usr/bin/id -u)" ]] || continue
    cmd="$(/bin/ps -ww -o command= -p "$pid")"
    if [[ "$cmd" == "/usr/bin/perl $dir/preview-server.pl "*" 8765 $dir/index.html" ]]; then
        kill "$pid"
        stopped=1
    fi
done < <(/usr/sbin/lsof -nP -tiTCP:8765 -sTCP:LISTEN 2>/dev/null || true)
if (( stopped )); then
    printf 'Demo preview stopped.\n'
else
    printf 'No preview from this package is running.\n'
fi
