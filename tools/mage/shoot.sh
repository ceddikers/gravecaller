# shoot.sh name "query" scale  -> C:/Users/Cedef/AppData/Local/Temp/mage-shots/name-x.png (enlarged)
cd "/c/Users/Cedef/OneDrive/Documents/games im making/solo leveling type game/tools/mage"
python snap.py page $1 ${W:-1280} ${H:-240} "sheet.html?$2" 2>&1 | grep -v AudioContext | grep -v "^$" | tail -3
python -c "
from PIL import Image; import sys; p='C:/Users/Cedef/AppData/Local/Temp/mage-shots/'+sys.argv[1]; im=Image.open(p+'.png'); k=int(sys.argv[2]); im.resize((im.width*k,im.height*k),0).save(p+'-x.png')" $1 ${3:-2}
