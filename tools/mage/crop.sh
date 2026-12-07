# crop.sh name "query" frames every x y w h k -> mage-shots/name-crop.png (a close look at part of the frame, k times bigger)
cd "$(dirname "$0")"
python snap.py page $1 $(( $3 * 600 )) 340 "sheet.html?$2&film=$3&every=$4&cw=600&ch=340" 2>&1 | grep -v AudioContext | grep -v "^$" | tail -1
python - "$1" $3 $5 $6 $7 $8 $9 <<'PY'
import sys
from PIL import Image
n, x, y, w, h, k = map(int, sys.argv[2:8]); p = 'C:/Users/Cedef/AppData/Local/Temp/mage-shots/' + sys.argv[1]
im = Image.open(p + '.png'); out = Image.new('RGB', (w * k * min(n, 4), h * k * ((n + 3) // 4)))
for i in range(n): out.paste(im.crop((i * 600 + x, y, i * 600 + x + w, y + h)).resize((w * k, h * k), 0), ((i % 4) * w * k, (i // 4) * h * k))
out.save(p + '-crop.png')
PY
