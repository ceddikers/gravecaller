# grid.sh name "query" frames every cw ch cols -> mage-shots/name-grid.png (moments of one move, labelled in ms)
cd "/c/Users/Cedef/OneDrive/Documents/games im making/solo leveling type game/tools/mage"
python snap.py page $1 $(( $3 * $5 )) $6 "sheet.html?$2&film=$3&every=$4&cw=$5&ch=$6" 2>&1 | grep -v AudioContext | grep -v "^$" | tail -1
python - "$1" "$3" "$4" "$5" "$6" "${7:-4}" <<'PY'
import sys
from PIL import Image, ImageDraw
n, ev, cw, ch, cols = int(sys.argv[2]), float(sys.argv[3]), int(sys.argv[4]), int(sys.argv[5]), int(sys.argv[6])
p = 'C:/Users/Cedef/AppData/Local/Temp/mage-shots/' + sys.argv[1]
im = Image.open(p + '.png').convert('RGB'); rows = (n + cols - 1) // cols
out = Image.new('RGB', (cols * cw, rows * ch)); d = ImageDraw.Draw(out)
for i in range(n):
    out.paste(im.crop((i * cw, 0, (i + 1) * cw, ch)), ((i % cols) * cw, (i // cols) * ch)); d.text(((i % cols) * cw + 3, (i // cols) * ch + 2), str(int(i * ev * 1000)), fill=(255, 255, 0))
out.save(p + '-grid.png')
PY
