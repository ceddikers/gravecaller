#!/usr/bin/env bash
# bash tools/ronin/shadow-shot.sh outdir "batch=01-rest:shot=dirs|02-wing:shot=dirs,act=wing,at=0.8"   (or "shot=arise-won&at=5")
# Runs tools/ronin/shadow.html headless (the game on localhost:8123); the page logs each frame as a data URL and this
# saves each as outdir/<name>.png, and prints the page's other lines (errors, state).
cd "$(dirname "$0")/../.." || exit 1
mkdir -p "$1"; T="$(mktemp)"
"/c/Program Files/Google/Chrome/Application/chrome.exe" --headless=new --dump-dom --virtual-time-budget=${3:-400000} --user-data-dir="$(mktemp -d)" "http://localhost:8123/tools/ronin/shadow.html?$2" 2>/dev/null > "$T"
python -c "
import sys, re, base64, os
s = open(sys.argv[1], encoding='utf-8', errors='replace').read()
for l in re.findall(r'^(?:ERROR|STATE|SHOTERR)[^\n<]*', s, re.M): print(l)
m = re.findall(r'SHOT (\S+) data:image/png;base64,([A-Za-z0-9+/=]+)', s)
for n, d in m: open(os.path.join(sys.argv[2], n + '.png'), 'wb').write(base64.b64decode(d)); print('saved', n)
if not m: print('no picture')
" "$T" "$1"
rm -f "$T"
