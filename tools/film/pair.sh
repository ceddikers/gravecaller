#!/usr/bin/env bash
# (CW=600 FH=450 before it: a wider frame)
# Films a pair skill (tools/pair-test.html) for all three looks from some facings, and makes a gif for each facing:
# tools/film/pair/<type>-<dir>.gif, the three looks side by side.   bash tools/film/pair.sh ashfang "0 2 6" [n] [extra query]
cd "$(dirname "$0")/../.." || exit 1
python -m http.server 8296 >/dev/null 2>&1 & S=$!; trap 'kill $S' EXIT; sleep 1
CH="/c/Program Files/Google/Chrome/Application/chrome.exe"; TY=${1:-ashfang}; DIRS=${2:-"0 2"}; N=${3:-80}; X=${4:-}; CW=${CW:-400}; FH=${FH:-300}; WR=$(( 4000 / CW ))
mkdir -p tools/film/pair
for d in $DIRS; do
  for job in base gloam mourn; do
    T=$(mktemp -d); O="$(cygpath -w "$PWD/tools/film/pair/$TY-$job-$d.png")"; H=$(( (N + WR - 1) / WR * FH + 18 ))
    timeout 280 "$CH" --headless=new --user-data-dir="$(cygpath -w $T)" --window-size=4000,$H --hide-scrollbars --virtual-time-budget=60000 --screenshot="$O" "http://localhost:8296/tools/pair-test.html?pair=$TY&job=$job&dir=$d&n=$N&wrap=$WR&cw=$CW&ch=$FH$X" >/dev/null 2>&1
    rm -rf "$T"; echo "$TY-$job-$d"
  done
  python tools/film/pairgif.py "$TY" "$d" "$N" "$CW" "$FH"
done
