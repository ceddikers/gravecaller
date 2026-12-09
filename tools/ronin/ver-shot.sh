#!/usr/bin/env bash
# bash tools/ronin/ver-shot.sh out.png "job=gloam&seal=A&mobs=4&setup=...&sim=0.6"   a screenshot (ver-shot.html)
# bash tools/ronin/ver-shot.sh - "...&after=<js>"                                     prints what after= gave instead
cd "$(dirname "$0")/../.." || exit 1
C="/c/Program Files/Google/Chrome/Application/chrome.exe"
if [ "$1" = "-" ]; then
  "$C" --headless=new --user-data-dir="$(mktemp -d)" --window-size=1280,720 --virtual-time-budget=${3:-25000} --dump-dom "http://localhost:8123/tools/ronin/ver-shot.html?$2" 2>/dev/null | grep -o '##R#.*##R#' | sed -e 's/##R#//g' -e 's/&amp;/\&/g' -e 's/&gt;/>/g' -e 's/&lt;/</g'
else
  "$C" --headless=new --user-data-dir="$(mktemp -d)" --autoplay-policy=no-user-gesture-required --window-size=1280,720 --hide-scrollbars --virtual-time-budget=${3:-25000} --screenshot="$(cygpath -w "$PWD/$1")" "http://localhost:8123/tools/ronin/ver-shot.html?$2" >/dev/null 2>&1
fi
