# python gifc.py name "query" seconds every cw ch scale -> mage-shots/name.gif, filmed in chunks of 18 frames
import sys, subprocess, os, tempfile
from PIL import Image
name, q, dur, ev, cw, ch, k = sys.argv[1], sys.argv[2], float(sys.argv[3]), float(sys.argv[4]), int(sys.argv[5]), int(sys.argv[6]), int(sys.argv[7])
here = os.path.join(tempfile.gettempdir(), 'mage-shots'); n = int(dur / ev) + 1; frames = []; C = 18
import snap
for s in range(0, n, C):
    m = min(C, n - s)
    for tr in range(5):   # (headless Chrome now and then gives no picture: try again on a fresh profile)
        p = snap.shot(f'{name}-c{s}', m * cw, ch, f'sheet.html?{q}&film={m}&every={ev}&cw={cw}&ch={ch}&at={s * ev:.4f}', quiet=True, prof=f'pg{tr}')
        if os.path.exists(p): break
    im = Image.open(p).convert('RGB')
    frames += [im.crop((i * cw, 0, (i + 1) * cw, ch)).resize((cw * k, ch * k), 0) for i in range(m)]
    os.remove(p)
d = os.path.join(here, name + '-frames'); os.makedirs(d, exist_ok=True)
for i, f in enumerate(frames): f.save(os.path.join(d, f'{i:04d}.png'))
for i in range(int(0.5 / ev)): frames[-1].save(os.path.join(d, f'{len(frames) + i:04d}.png'))   # (a short hold at the end)
out = os.path.join(here, name + '.mp4')
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', str(round(1 / ev, 3)), '-i', os.path.join(d, '%04d.png'), '-c:v', 'libx264', '-crf', '16', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-r', '30', out], check=True)
for f in os.listdir(d): os.remove(os.path.join(d, f))
print(name, len(frames), round(os.path.getsize(out) / 1e6, 1), 'MB')
