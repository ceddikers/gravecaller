# grid.py name cw ch cols  -> mage-shots/name-grid.png (the film strip laid out in rows)
import sys; from PIL import Image
p='C:/Users/Cedef/AppData/Local/Temp/mage-shots/'; n=sys.argv[1]; cw,ch,cols=map(int,sys.argv[2:5])
im=Image.open(p+n+'.png'); k=im.width//cw; rows=(k+cols-1)//cols
out=Image.new('RGB',(cols*cw,rows*ch))
for i in range(k): out.paste(im.crop((i*cw,0,i*cw+cw,ch)),((i%cols)*cw,(i//cols)*ch))
out.save(p+n+'-grid.png')
