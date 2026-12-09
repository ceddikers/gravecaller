#!/usr/bin/env bash
# bash tools/ronin/dom.sh "page.html?query" [budget ms]: the page's text after it has run (headless Chrome, localhost:8123)
cd "$(dirname "$0")/../.." || exit 1
"/c/Program Files/Google/Chrome/Application/chrome.exe" --headless=new --user-data-dir="$(mktemp -d)" --window-size=1280,720 --virtual-time-budget=${2:-60000} --dump-dom "http://localhost:${PORT:-8123}/tools/ronin/$1" 2>/dev/null | python -c "import sys,re,html; t=sys.stdin.read(); m=re.search(r'<pre id=\"out\">(.*?)</pre>', t, re.S); print(html.unescape(m.group(1)) if m else t[:3000])"
