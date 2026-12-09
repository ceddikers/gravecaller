#!/usr/bin/env bash
# bash tools/ronin/tshot.sh out.png "floor=1&drip" [width] [height]: a picture of tools/ronin/temple-test.html (headless Chrome)
cd "$(dirname "$0")/../.." || exit 1
"/c/Program Files/Google/Chrome/Application/chrome.exe" --headless=new --user-data-dir="$(mktemp -d)" --window-size=${3:-1280},${4:-720} --hide-scrollbars --virtual-time-budget=120000 --screenshot="$(cygpath -w "$PWD/$1")" "http://localhost:${PORT:-8123}/tools/ronin/temple-test.html?$2" >/dev/null 2>&1
