# Headless pictures of a page in the game's folder, loaded straight from disk (Chrome, its own throwaway profile).
#   python snap.py page name W H "sheet.html?..."
#   python snap.py film name zoom cols rows cw ch "act=...&..."
import subprocess, os, sys, random, tempfile, urllib.parse
from PIL import Image
here = os.path.join(tempfile.gettempdir(), 'demon-shots'); os.makedirs(here, exist_ok=True); CH = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
ROOT = 'file:///' + urllib.parse.quote('C:/Users/Cedef/OneDrive/Documents/games im making/solo leveling type game/tools/demon/', safe=':/')
def shot(name, W, H, q, wait=90000, prof='proff', quiet=False):
    p = os.path.join(here, name + '.png')
    if os.path.exists(p): os.remove(p)
    for attempt in range(3):
        r = subprocess.run([CH, '--headless=new', '--hide-scrollbars', '--no-first-run', '--force-device-scale-factor=1', '--enable-logging=stderr', '--allow-file-access-from-files',
            '--user-data-dir=' + os.path.join(here, prof), f'--window-size={W},{H + 100}', f'--timeout={wait}', '--screenshot=' + p,
            f"{ROOT}{q}{'&' if '?' in q else '?'}fresh={random.random()}"], capture_output=True, timeout=300, text=True, errors='replace')
        if any(k in r.stderr for k in ('SHOWN', 'FILMED', 'CHECK')): break
    if not quiet:
        for l in r.stderr.splitlines():
            if 'CONSOLE' in l: print(l.split('CONSOLE')[1].split('", source')[0][:600])
    if os.path.exists(p):
        im = Image.open(p).convert('RGB').crop((0, 0, W, H)); im.save(p)
    else: print('NO PICTURE', name)
    return p
def film(name, z, cols, rows, cw, ch, q, **k):
    p = shot(name, cols * cw, rows * ch, f'film.html?{q}&n={cols * rows}&cols={cols}&cw={cw}&ch={ch}', **k)
    if z > 1: im = Image.open(p); im.resize((im.size[0] * z, im.size[1] * z), 0).save(p)
    return p
if __name__ == '__main__':
    a = sys.argv
    if a[1] == 'film': film(a[2], *map(int, a[3:8]), a[8])
    else: shot(a[2], int(a[3]), int(a[4]), a[5])
