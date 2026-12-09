# python dragon-gif.py out.gif "query for dragon.html (film mode)" seconds every cw ch   (filmed in chunks of 12 frames)
import sys, os
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import snap
out, q, dur, ev, cw, ch = sys.argv[1], sys.argv[2], float(sys.argv[3]), float(sys.argv[4]), int(sys.argv[5]), int(sys.argv[6])
n = int(dur / ev) + 1; frames = []; C = 12
for s in range(0, n, C):
    m = min(C, n - s)
    for tr in range(4):
        p = snap.shot(f'dgif-{s}', m * cw, ch, f'dragon.html?{q}&film={m}&every={ev}&cw={cw}&ch={ch}&at={s * ev:.4f}', quiet=(s > 0), prof=f'dg{tr}')
        if os.path.exists(p): break
    im = Image.open(p).convert('RGB')
    frames += [im.crop((i * cw, 0, (i + 1) * cw, ch)) for i in range(m)]
pal = [f.quantize(colors=96, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE) for f in frames]
pal[0].save(out, save_all=True, append_images=pal[1:], duration=[int(ev * 1000)] * (len(pal) - 1) + [900], loop=0, optimize=True)
print(out, len(frames), round(os.path.getsize(out) / 1e6, 1), 'MB')
