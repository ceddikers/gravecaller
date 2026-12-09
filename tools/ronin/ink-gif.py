# python ink-gif.py section seconds every cw ch scale [at] -> %TEMP%/ronin-shots/ink-<section>.gif (from ink.html?film=)
import sys, os, tempfile
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import snap
sec, dur, ev, cw, ch, k = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]), int(sys.argv[4]), int(sys.argv[5]), int(sys.argv[6])
at = float(sys.argv[7]) if len(sys.argv) > 7 else 0
n = int(dur / ev) + 1
p = snap.shot(f'ink-{sec}-strip', n * cw, ch, f'ink.html?film={sec}&n={n}&every={ev}&at={at}', quiet=True)
im = Image.open(p).convert('RGB')
fr = [im.crop((i * cw, 0, (i + 1) * cw, ch)).resize((cw * k, ch * k), 0) for i in range(n)]
out = os.path.join(tempfile.gettempdir(), 'ronin-shots', f'ink-{sec}.gif')
fr[0].save(out, save_all=True, append_images=fr[1:], duration=[int(ev * 1000)] * (n - 1) + [800], loop=0)
os.remove(p); print(out, n, round(os.path.getsize(out) / 1e6, 1), 'MB')
