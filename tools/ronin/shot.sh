#!/usr/bin/env bash
# bash tools/ronin/shot.sh out.png "do=dom&wait=3" [budget ms]   (the game on localhost:8123, tools/ronin/game-shot.html)
cd "$(dirname "$0")/../.." || exit 1
"/c/Program Files/Google/Chrome/Application/chrome.exe" --headless=new --user-data-dir="$(mktemp -d)" --autoplay-policy=no-user-gesture-required --window-size=1280,720 --hide-scrollbars --virtual-time-budget=${3:-25000} --screenshot="$(cygpath -w "$PWD/$1")" "http://localhost:8123/tools/ronin/game-shot.html?$2" >/dev/null 2>&1
