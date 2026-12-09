# python gif.py name "query" seconds every cw ch scale -> %TEMP%/ronin-shots/name.gif (filmed in chunks of 16 frames)
import sys, os, tempfile
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import snap
name, q, dur, ev, cw, ch, k = sys.argv[1], sys.argv[2], float(sys.argv[3]), float(sys.argv[4]), int(sys.argv[5]), int(sys.argv[6]), int(sys.argv[7])
here = os.path.join(tempfile.gettempdir(), 'ronin-shots'); n = int(dur / ev) + 1; frames = []; C = 16
for s in range(0, n, C):
    m = min(C, n - s)
    for tr in range(4):
        p = snap.shot(f'{name}-c{s}', m * cw, ch, f'sheet.html?{q}&film={m}&every={ev}&cw={cw}&ch={ch}&at={s * ev:.4f}', quiet=(s > 0), prof=f'pg{tr}')
        if os.path.exists(p): break
    im = Image.open(p).convert('RGB')
    frames += [im.crop((i * cw, 0, (i + 1) * cw, ch)).resize((cw * k, ch * k), 0) for i in range(m)]
    os.remove(p)
out = os.path.join(here, name + '.gif')
frames[0].save(out, save_all=True, append_images=frames[1:], duration=[int(ev * 1000)] * (len(frames) - 1) + [700], loop=0)
print(name, len(frames), round(os.path.getsize(out) / 1e6, 1), 'MB')
