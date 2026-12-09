#!/usr/bin/env bash
# bash tools/ronin/shadow-test.sh [only]   runs tools/ronin/shadow.html headless (localhost:8123) and prints the results
cd "$(dirname "$0")/../.." || exit 1
"/c/Program Files/Google/Chrome/Application/chrome.exe" --headless=new --dump-dom --virtual-time-budget=400000 --user-data-dir="$(mktemp -d)" "http://localhost:8123/tools/ronin/shadow.html?only=$1" 2>/dev/null | sed -n '/<pre id="out"/,/<\/pre>/p' | sed -e 's/<[^>]*>//g' -e 's/&amp;/\&/g' -e "s/&#39;/'/g"
