#!/bin/bash
set -eu
cd -- "$(dirname -- "$0")"
port="${RHG_PORT:-8765}"
if ! command -v python3 >/dev/null || ! python3 --version >/dev/null 2>&1; then
  printf '需要 Python 3。请使用已安装的 Python 3，或运行 xcode-select --install。\n'
  exit 1
fi
ip=''
if [[ "$(uname -s)" == Darwin ]]; then
  wifi="$(/usr/sbin/networksetup -listallhardwareports | awk '/^Hardware Port: (Wi-Fi|AirPort)$/ { getline; print $2; exit }')"
  if [[ -n "$wifi" ]]; then ip="$(/usr/sbin/ipconfig getifaddr "$wifi" 2>/dev/null || true)"; fi
fi
printf 'Mac 游戏：http://127.0.0.1:%s/heritage-games/herd.html\n' "$port"
printf 'Mac 专项：http://127.0.0.1:%s/heritage-games/herd.html#push-a2\n' "$port"
if [[ -n "$ip" ]]; then
  printf 'iPhone 游戏：http://%s:%s/heritage-games/herd.html\n' "$ip" "$port"
  printf 'iPhone 专项：http://%s:%s/heritage-games/herd.html#push-a2\n' "$ip" "$port"
else
  printf '未检测到 Wi-Fi IPv4。连接 Wi-Fi 后重启，或在系统设置查看 Mac 的 Wi-Fi IP 并替换 127.0.0.1。\n'
fi
printf '保持此窗口打开。按 Control+C 停止。\n'
exec python3 -u -m http.server "$port" --bind 0.0.0.0 --directory site
