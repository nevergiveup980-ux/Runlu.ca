#!/bin/bash
set -eu
cd -- "$(dirname -- "$0")"
dir="$(pwd -P)"
if [[ ! -x /usr/bin/perl ]]; then
    printf 'This Mac needs the built-in /usr/bin/perl to start the preview.\n' >&2
    exit 1
fi

wifi_device="$(/usr/sbin/networksetup -listallhardwareports |
    /usr/bin/awk '/^Hardware Port: (Wi-Fi|AirPort)$/ {getline; print $2; exit}')"
if [[ -z "$wifi_device" ]]; then
    printf 'Connect this Mac to Wi-Fi, then open Start Preview again.\n' >&2
    exit 1
fi
wifi_ip="$(/usr/sbin/ipconfig getifaddr "$wifi_device" || true)"
# Serve only on a private Wi-Fi interface.
case "$wifi_ip" in
    10.*|192.168.*|172.1[6-9].*|172.2[0-9].*|172.3[01].*) ;;
    *) printf 'No private Wi-Fi IPv4 address. Join the same trusted Wi-Fi as your iPhone.\n' >&2; exit 1 ;;
esac

printf 'V1.0 Demo Candidate\nOpen the address below in iPhone Safari.\n'
printf 'Keep this window open. To stop, double-click Stop Preview.command or press Control-C.\n\n'
exec /usr/bin/perl "$dir/preview-server.pl" "$wifi_ip" 8765 "$dir/index.html"
