# gif.sh name "query" frames every cw ch scale -> C:/Users/Cedef/AppData/Local/Temp/mage-shots/name.gif and name-strip.png
cd "/c/Users/Cedef/OneDrive/Documents/games im making/solo leveling type game/tools/mage"
python snap.py page $1 $(( $3 * $5 )) $6 "sheet.html?$2&film=$3&every=$4&cw=$5&ch=$6" 2>&1 | grep -v AudioContext | grep -v "^$" | tail -2
python - "$1" "$3" "$4" "$5" "$6" "${7:-3}" <<'EOF'
import sys
from PIL import Image
n, cw, ch, k = int(sys.argv[2]), int(sys.argv[4]), int(sys.argv[5]), int(sys.argv[6])
p = 'C:/Users/Cedef/AppData/Local/Temp/mage-shots/' + sys.argv[1]
im = Image.open(p + '.png').convert('RGB')
fr = [im.crop((i * cw, 0, (i + 1) * cw, ch)).resize((cw * k, ch * k), 0) for i in range(n)]
fr[0].save(p + '.gif', save_all=True, append_images=fr[1:], duration=int(float(sys.argv[3]) * 1000), loop=0)
im.resize((im.width * 2, im.height * 2), 0).save(p + '-strip.png')
print('gif', len(fr))
EOF
