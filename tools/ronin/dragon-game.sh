#!/usr/bin/env bash
# bash tools/ronin/dragon-game.sh out.png "do=dot&sim=30.3&follow=1" [budget ms]   (tools/ronin/dragon-game.html on localhost:8123)
cd "$(dirname "$0")/../.." || exit 1
"/c/Program Files/Google/Chrome/Application/chrome.exe" --headless=new --user-data-dir="$(mktemp -d)" --autoplay-policy=no-user-gesture-required --window-size=1280,720 --hide-scrollbars --enable-logging=stderr --virtual-time-budget=${3:-30000} --screenshot="$(cygpath -w "$PWD/$1")" "http://localhost:8123/tools/ronin/dragon-game.html?$2" 2>&1 | grep -a "DRAGON\|ERR" | sed 's/.*CONSOLE//' | cut -c1-200
