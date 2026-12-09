'use strict';
// WHAT'S NEW: the changelog (data/changelog.js) as a System window on the title screen. It opens by itself the first
// time a new version starts on a save that has played (G.settings.seenVer), and from the title's WHAT'S NEW. What
// came since he last looked is marked NEW. The wheel scrolls it.

const verNum = v => String(v || '0').split('.').map(Number);
const verNewer = (a, b) => { const A = verNum(a), B = verNum(b); for (let i = 0; i < 3; i++) if ((A[i] || 0) !== (B[i] || 0)) return (A[i] || 0) > (B[i] || 0); return false; };

const News = {
  scroll: 0, since: null, older: false,
  unseen() { return !G.settings.seenVer || verNewer(GAME_VERSION, G.settings.seenVer); },
  // marks it read; what was newer than the last version he saw stays marked NEW while it's open
  open() { this.since = G.settings.seenVer || null; this.scroll = 0; this.older = false; G.settings.seenVer = GAME_VERSION; writeSettings(); },
  // a save that has never played starts with nothing to catch up on
  quiet() { G.settings.seenVer = GAME_VERSION; writeSettings(); },
  // each version and the lines this save may see (none: left out)
  entries() {
    return CHANGES.map(c => ({ ...c, lines: c.lines.filter(l => typeof l === 'string' || l[1](G.save)).map(l => (typeof l === 'string' ? l : l[0])) })).filter(c => c.lines.length);
  },

  draw(x, y, w, h) {
    panel(x, y, w, h, "WHAT'S NEW");
    txt(`VERSION ${GAME_VERSION}  ·  ${BUILD_NAME.toUpperCase()}`, x + w / 2, y + 74, 11, '#a4bce4', 'center', 700, 2);
    const L = x + 30, T = y + 92, W = w - 74, H = h - 152, m = Input.mouse;
    // lay it out first, to know how far it scrolls
    const rows = [];
    let at = 0;
    // (plan 21: the newest three, and the rest behind SHOW OLDER, so an update is a short read)
    const all = this.entries(), shown = this.older ? all : all.slice(0, 3);
    for (const c of shown) {
      const fresh = !this.since || verNewer(c.v, this.since);
      rows.push({ kind: 'head', c, fresh, y: at }); at += 30;
      for (const l of c.lines) { const n = wrapLines(l, W - 22, 12).length; rows.push({ kind: 'line', l, y: at, n }); at += n * 18 + 6; }
      at += 14;
    }
    if (!this.older && all.length > 3) { rows.push({ kind: 'older', y: at }); at += 44; }
    const most = Math.max(0, at - H);
    if (m.x >= x && m.x <= x + w && m.y >= y && m.y <= y + h && m.wheel) this.scroll += m.wheel * 0.5;
    this.scroll = clamp(this.scroll, 0, most);
    ctx.save(); ctx.beginPath(); ctx.rect(L - 4, T - 4, W + 8, H + 8); ctx.clip();
    for (const r of rows) {
      const ry = T + r.y - Math.round(this.scroll / 2) * 2;
      if (ry > T + H + 20 || ry + 200 < T) continue;
      if (r.kind === 'head') {
        diamond(L + 6, ry + 10, 5, r.fresh ? '#ffd75a' : '#7fb0ff');
        const vw = txtWidth('v' + r.c.v, 14, 2);
        txt('v' + r.c.v, L + 20, ry + 16, 14, '#7fe0ff', 'left', 800, 2);
        txt(r.c.name.toUpperCase(), L + 34 + vw, ry + 16, 14, '#ffffff', 'left', 800, 2);
        if (r.fresh) txt('NEW', L + W, ry + 16, 11, '#ffd75a', 'right', 800, 2);
        box(L, ry + 24, W, 2, 'rgba(127,176,255,0.25)');
      } else if (r.kind === 'older') {
        if (ry >= T - 10 && ry + 34 <= T + H + 10 && btn(L + W / 2 - 100, ry, 200, 32, 'SHOW OLDER', { size: 11 })) { this.older = true; Sfx.play('ui', 0.5); }
      } else {
        diamond(L + 10, ry + 9, 2, '#a4bce4');
        txtWrap(r.l, L + 22, ry + 14, W - 22, 12, '#dbe8ff', 'left', 0, 18);
      }
    }
    ctx.restore();
    // how far down it is
    if (most > 0) {
      const bx = x + w - 30, k = H / (H + most), bh = Math.max(30, Math.round(H * k / 2) * 2), by = T + Math.round((H - bh) * (this.scroll / most) / 2) * 2;
      box(bx, T, 4, H, '#0a1230'); box(bx, by, 4, bh, '#5f88d8');
      txt(this.scroll < most ? 'SCROLL FOR MORE' : '', x + w / 2, y + h - 28, 10, '#66749c', 'center', 700, 2);
    }
  },
};

// The lines a text wraps into at a width (as txtWrap draws it)
function wrapLines(s, width, size, spacing = 0) {
  const lines = [];
  for (const word of s.split(' ')) {
    const last = lines.length - 1;
    if (last >= 0 && txtWidth(lines[last] + ' ' + word, size, spacing) <= width) lines[last] += ' ' + word;
    else lines.push(word);
  }
  return lines;
}
