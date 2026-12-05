#!/usr/bin/env bash
# Runs the quick check (tools/check.html) in headless Chrome and prints what failed. About a minute.
#   bash tools/check.sh            the game as it is in the folder
#   bash tools/check.sh built      the one-file page the live site gets (tools/build-site.js)
# Run it before every push.
cd "$(dirname "$0")/.." || exit 1
PORT=8299
CHROME="/c/Program Files/Google/Chrome/Application/chrome.exe"
[ -x "$CHROME" ] || CHROME="$(command -v google-chrome || command -v chromium || command -v chrome)"
python -m http.server $PORT >/dev/null 2>&1 &
SERVER=$!
trap 'kill $SERVER 2>/dev/null; rm -f _play.html game.*.js' EXIT
sleep 1
Q=""
if [ "$1" = "built" ]; then node tools/build-site.js . _play.html || exit 1; Q="?page=_play.html"; fi
TMP="$(mktemp -d)"
DIR="$TMP"; command -v cygpath >/dev/null && DIR="$(cygpath -w "$TMP")"
START=$(date +%s)
"$CHROME" --headless=new --dump-dom --virtual-time-budget=400000 --user-data-dir="$DIR" "http://localhost:$PORT/tools/check.html$Q" 2>/dev/null > "$TMP/out.html"
# (only the results, from the <pre> at the top; its own time is the browser's fast-forwarded clock, so ours is printed)
sed -n '/<pre id="out">/,/<\/pre>/p' "$TMP/out.html" | sed -e 's/<[^>]*>//g' -e 's/&amp;/\&/g' -e "s/&#39;/'/g" > "$TMP/res.txt"
grep -E "^FAIL" "$TMP/res.txt"
grep -qE "^ALL OK" "$TMP/res.txt" && echo "ALL OK ($(grep -cE '^ok' "$TMP/res.txt") checks)" || { grep -E "FAILED" "$TMP/res.txt" | sed 's/ in [0-9.]* s//'; echo "(every line: open tools/check.html in a browser)"; }
echo "took $(( $(date +%s) - START )) s"
rm -rf "$TMP"
