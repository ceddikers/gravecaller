#!/usr/bin/env bash
# bash tools/ronin/ink-film.sh out.gif "job=gloam&seq=LLLL&dur=3" [budget ms]   films the real game (film-game.html) into a GIF
cd "$(dirname "$0")/../.." || exit 1
out="$1"; q="$2"; get() { echo "$q" | tr '&' '\n' | grep "^$1=" | cut -d= -f2; }
dur=$(get dur); dur=${dur:-4}; ev=$(get every); ev=${ev:-2}; cw=$(get cw); cw=${cw:-720}; ch=$(get ch); ch=${ch:-450}; cols=$(get cols); cols=${cols:-4}; k=$(get k); k=${k:-1}
n=$(python -c "print(round($dur*60/$ev))"); rows=$(( (n + cols - 1) / cols ))
png="${out%.gif}.sheet.png"
"/c/Program Files/Google/Chrome/Application/chrome.exe" --headless=new --user-data-dir="$(mktemp -d)" --window-size=$(python -c "print(round($cw*$k)*$cols)"),$(python -c "print(round($ch*$k)*$rows)") --hide-scrollbars --virtual-time-budget=${3:-120000} --screenshot="$(cygpath -w "$PWD/$png")" "http://localhost:8123/tools/ronin/ink-film.html?$q" >/dev/null 2>&1
python - "$png" "$out" $n $cols $(python -c "print(round($cw*$k))") $(python -c "print(round($ch*$k))") $ev 1 <<'PY'
import sys
from PIL import Image
png, out = sys.argv[1], sys.argv[2]; n, cols, cw, ch, ev = map(int, sys.argv[3:8]); k = float(sys.argv[8])
S = Image.open(png).convert('RGB')
fr = [S.crop(((i % cols) * cw, (i // cols) * ch, (i % cols + 1) * cw, (i // cols + 1) * ch)) for i in range(n)]
if k != 1: fr = [f.resize((round(cw * k), round(ch * k)), Image.LANCZOS) for f in fr]
fr = [f.quantize(colors=255, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE) for f in fr]
fr[0].save(out, save_all=True, append_images=fr[1:], duration=round(ev * 1000 / 60), loop=0, optimize=True)
import os; print(out, n, 'frames', round(os.path.getsize(out) / 1e6, 1), 'MB')
PY
[ -n "$KEEP" ] || rm -f "$png"
