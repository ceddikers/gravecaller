'use strict';
// The Throne: the talent screen, opened from the hub. A seal with five arms, a ring of shadow sockets
// round it, and a card for whichever talent is picked. Rules and numbers are in data/talents.js.

// Small pictures, 9 pixels square. w: bright, c: the branch's colour, d: dark.
const GLYPHS = {
  whet: ['.......ww', '......wwc', '.....wwc.', '....wwc..', '...wwc...', 'c.wwc....', '.cwc.....', 'c.cc.....', '.c..c....'],
  moving: ['..w......', '..ww.....', 'c.wcw....', '..w.cw...', 'cc..w....', '...ww.c..', 'c.w..w.c.', '.w....w..', 'ww....ww.'],
  launcher: ['....w....', '...www...', '..wwcww..', '....c....', '....c....', '..w.c.w..', '.w..c..w.', '....c....', '.ccccccc.'],
  roll: ['..wwww...', '.w....w..', 'w......w.', 'w.....www', 'w......w.', 'c........', 'c.....c..', '.c...c...', '..ccc....'],
  fifth: ['....w....', '...www...', '....w....', '.w.....w.', 'www...www', '.w.....w.', '...c.c...', '..ccccc..', '...c.c...'],
  aftercut: ['......ww.', '.....ww.c', '....ww.c.', '...ww.c..', '..ww.c...', '.ww.c....', 'ww.c.....', 'w.c......', '.c.......'],
  reach: ['..www....', '....www..', '.....cww.', '......cww', 'c.c.c.cww', '......cww', '.....cww.', '....www..', '..www....'],
  rhythm: ['w...w...w', 'w...w...w', 'ww..ww..w', 'w...w...w', '.........', '....c....', '..ccwcc..', '...cwc...', '..c...c..'],
  unbroken: ['..www....', '.w...w...', '.w...w...', '..wwcwcc.', '...cw..c.', '...c.w.c.', '....cc.w.', '....w...w', '.....www.'],
  keen: ['....w....', '...w.w...', '..w...w..', '.w..c..w.', 'w..ccc..w', '.w..c..w.', '..w...w..', '...w.w...', '....w....'],
  slip: ['c...ww...', '.c..ww...', 'c..www.w.', '.cw.ww.w.', 'c...www..', '.c..w.w..', 'c..ww..w.', '.c.w...w.', 'c.ww...ww'],
  wind: ['.w....c..', '.ww...cc.', '.www..ccc', '.wwww.ccc', '.wwwwwccc', '.wwww.ccc', '.www..ccc', '.ww...cc.', '.w....c..'],
  ghost: ['..wwwww..', '.ww...ww.', '.w.c.c.w.', '.w.....w.', '.ww...ww.', '..c.c.c..', '.c.c.c.c.', '..c.c.c..', '.c.c...c.'],
  twin: ['w.......c', 'ww.....cc', '.ww...cc.', '..ww.cc..', '...wcc...', '..ccww...', '.cc..ww..', 'cw....wc.', 'c......c.'],
  blink: ['.......w.', '......ww.', 'ccc..ww..', '....ww...', 'cc.wwwwww', '....ww...', 'ccc..ww..', '......ww.', '.......w.'],
  predator: ['ww.....ww', 'w.......w', '...ccc...', '..c.w.c..', '..cwwwc..', '..c.w.c..', '...ccc...', 'w.......w', 'ww.....ww'],
  tempo: ['w...w....', 'ww..ww...', '.ww..ww..', '..ww..ww.', '...cc..cc', '..ww..ww.', '.ww..ww..', 'ww..ww...', 'w...w....'],
  after: ['.ww....c.', '.ww...c.c', 'www...c.c', '.www.c...', '.ww.c.c.c', '.www...c.', '.w.w..c.c', 'ww.w.c..c', 'w..ww.c.c'],
  rWolf: ['w.......w', 'ww.....ww', 'wcwwwwwcw', 'wwwwwwwww', 'wwcwwwcww', '.wwwwwww.', '..wwdww..', '..wdddw..', '...www...'],
  rMirror: ['w...w...w', '.w..w..w.', '..wcccw..', '..c.d.c..', 'wwcd.dcww', '..c.d.c..', '..wcccw..', '.w..w..w.', 'w...w...w'],
  rSilk: ['w...w...w', '.w..w..w.', '..wcwcw..', '..c.w.c..', 'wwwwcwwww', '..c.w.c..', '..wcwcw..', '.w..w..w.', 'w...w...w'],
  rResonance: ['....w....', '...www...', '..wwcww..', '..wccww..', '.wwcwwww.', 'wwwwwwwww', '....d....', 'c.ccccc.c', '.cc...cc.'],
  // sockets, and what is still sealed
  rend: ['..www....', '....ww...', '.....ww..', '......wc.', '......wc.', '......wc.', '.....ww..', '....ww...', '..www....'],
  cyclone: ['..wwwww..', '.w.....w.', 'w..ccc..w', 'w.c...c.w', 'w.c.w...w', 'w.c..www.', '.w.c.....', '..w.ccc..', '...www...'],
  shade: ['..c..www.', '.ccc.www.', '.ccc.www.', 'ccccc.w..', 'cc.ccwww.', 'ccccc.ww.', '.ccc..ww.', '.c.c..w.w', '.......w.'],
  vital: ['......www', '.......ww', '......w.w', '.....w...', '.c..w..c.', '...w.....', '.cw...c..', '.cc......', 'cc.c.....'],
  lock: ['...ccc...', '..c...c..', '..c...c..', '.ccccccc.', '.cccdccc.', '.ccdddcc.', '.cccdccc.', '.ccccccc.', '.........'],
};
const SEALED_GLYPH = {
  sovereign: ['.........', 'c...c...c', 'cc.ccc.cc', 'ccccccccc', 'ccccccccc', '.ccccccc.', '.........', '.ccccccc.', '.........'],
  umbra: ['...ccc...', '..cc.....', '.cc....c.', '.cc......', '.cc...c..', '.cc......', '..cc...c.', '...cccc..', '.........'],
  vessel: ['.........', '.cc...cc.', 'cccc.cccc', 'ccccccccc', 'ccccccccc', '.ccccccc.', '..ccccc..', '...ccc...', '....c....'],
};

const THRONE = {
  cx: 426, cy: 428, kx: 1.42,
  ring: [94, 134, 174, 216, 260], spread: [[-25, 0, 25], [-21, 0, 21], [-27, -9.5, 9.5, 27], [0], [0]],
  arms: { sovereign: -90, phantom: -18, umbra: 54, vessel: 126, blade: 198 },
  names: { sovereign: [382, 160, 'right'], phantom: [810, 288, 'right'], umbra: [810, 636, 'right'], vessel: [42, 636, 'left'], blade: [42, 288, 'left'] },
  pick: 'whet', at: null, over: null, armed: 0, flash: null,
};
// Where every talent is, worked out once.
function thronePlaces() {
  if (THRONE.at) return THRONE.at;
  const T = THRONE, at = T.at = {}, put = (id, deg, r) => { const a = deg * Math.PI / 180; at[id] = [Math.round((T.cx + Math.cos(a) * r * T.kx) / 2) * 2, Math.round((T.cy + Math.sin(a) * r) / 2) * 2]; };
  for (const b in BRANCHES) T.ring.forEach((r, i) => BRANCHES[b].nodes.filter(n => n.ring === i).forEach((n, j) => put(n.id, T.arms[b] + T.spread[i][j], r)));
  RING.forEach((n, i) => put(n.id, -54 + Math.floor(i / 2) * 72 + (i % 2 ? 7.5 : -7.5), 222));
  return at;
}
const NODE_R = { node: 8, socket: 9, notable: 10, key: 11, shadow: 9 };

// A talent's plate. look: have, can, no, sealed. Each kind has its own outline: a square stud, a
// diamond for skill sockets, an eight-sided notable, a crowned keystone and a round shadow socket.
function nodePlate(kind, look, col, pick) {
  const R0 = NODE_R[kind], N = R0 * 2 + 7, M = (N - 1) / 2;
  return uiArt(`tal${kind}${look}${col}${pick}`, N, N, (R, g) => {
    const inside = (x, y, r) => {
      const dx = Math.abs(x - M), dy = Math.abs(y - M);
      if (kind === 'socket') return dx + dy <= r * 1.35;
      if (kind === 'shadow') return dx * dx + dy * dy <= (r - 0.2) * (r - 0.2);
      if (kind === 'node') return dx <= r - 1 && dy <= r - 1 && dx + dy <= r * 2 - 4;
      if (kind === 'key') return (dx <= r - 2 && dy <= r - 2) || (dx + dy <= r + 1);
      return dx <= r - 1 && dy <= r - 1 && dx + dy <= r * 1.5;
    };
    const tone = (f, up = 0) => toneOf(col, f, up);
    const [rim, hi, top, low] = { have: [tone(1), tone(0.6, 110), tone(0.42), tone(0.2)], can: ['#7cc0ff', '#e4f4ff', '#1c3880', '#0f2050'], no: ['#34508c', '#4668a8', '#101c48', '#0a1230'], sealed: ['#262c44', '#2e3654', '#0c1024', '#080b1a'] }[look];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      if (pick && inside(x, y, R0 + 3) && !inside(x, y, R0 + 2)) { R(x, y, 1, 1, '#ffffff'); continue; }
      if (!inside(x, y, R0 + 1)) continue;
      const edge = !inside(x, y, R0), line = !edge && (!inside(x - 1, y, R0) || !inside(x + 1, y, R0) || !inside(x, y - 1, R0) || !inside(x, y + 1, R0));
      R(x, y, 1, 1, edge ? '#03040f' : line ? (y < M - 1 ? hi : rim) : (y - M) / R0 + bayer(x, y) * 0.5 < 0.2 ? top : low);
    }
  });
}
function glyphArt(id, look, col) {
  const rows = GLYPHS[id] || SEALED_GLYPH[id] || GLYPHS.lock;
  return uiArt(`glyph${id}${look}${col}`, 9, 9, R => {
    const C = { have: ['#ffffff', toneOf(col, 0.75, 70), '#05060f'], can: ['#ffffff', '#8cc8ff', '#0a1638'], no: ['#8296c4', '#4c649c', '#0a1230'], sealed: ['#3c4462', '#343c58', '#0a0d1c'] }[look];
    rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch !== '.') R(x, y, 1, 1, C['wcd'.indexOf(ch)]); }));
  });
}
const nodeCol = n => (n.kind === 'shadow' ? '#8a6cff' : BRANCHES[n.branch].col);
const nodeLook = (s, n) => (s.talents[n.id] ? 'have' : talentSealed(n) ? 'sealed' : talentBlock(s, n.id) ? 'no' : 'can');
const nodeGlyph = n => (GLYPHS[n.id] ? n.id : talentSealed(n) ? (n.kind === 'node' || n.kind === 'notable' || n.kind === 'key' ? n.branch : 'lock') : n.skill);

// The seal under it all: rings, and a crown in the middle.
const sealArt = () => uiArt('seal', 400, 280, (R, g, W, H) => {
  const cx = W / 2, cy = H / 2, kx = THRONE.kx;
  const ring = (r, col, on = 1, off = 0) => { const n = Math.round(TAU * r * kx); for (let i = 0; i < n; i++) if (i % (on + off) < on) R(Math.round(cx + Math.cos(i / n * TAU) * r * kx), Math.round(cy + Math.sin(i / n * TAU) * r), 1, 1, col); };
  ring(28, '#4a6cb8'); ring(30, '#1c2f68'); ring(98, '#203672', 3, 2); ring(119, '#1c2f68'); ring(121, '#34549c', 8, 3);
  for (let i = 0; i < 60; i++) { const a = i / 60 * TAU, b = i % 5 ? 112 : 107; for (let r = b; r < 116; r++) R(Math.round(cx + Math.cos(a) * r * kx), Math.round(cy + Math.sin(a) * r), 1, 1, i % 5 ? '#1c2f68' : '#34549c'); }
  const K = ['.w.......w.......w.', '.ww.....www.....ww.', '.wcw....wcw....wcw.', '.wccw..wcccw..wccw.', '.wcccwwccdccwwcccw.', '.wccccccdddccccccw.', '.wcccccccdcccccccw.', '..wccccccccccccccw.', '..wwwwwwwwwwwwwwww.', '...yyyyyyyyyyyyy...', '...YYYYYYYYYYYYY...'];
  K.forEach((r, y) => [...r].forEach((ch, x) => { if (ch !== '.') R(Math.round(cx) - 9 + x, Math.round(cy) - 5 + y, 1, 1, { w: '#b49cff', c: '#1c1248', d: '#f0e6ff', y: '#ffe08a', Y: '#a8743c' }[ch]); }));
});

function drawThronePanel() {
  const s = G.save, x = 24, y = 70, w = 1232, h = 606, T = THRONE, m = Input.mouse, at = thronePlaces();
  panel(x, y, w, h, 'THE THRONE');
  if (!throneOpen(s)) {
    stamp(sealArt(), x + w / 2 - 400, T.cy - 280);
    slab(x + w / 2 - 250, y + 450, 500, 94);
    txt('THE THRONE SLEEPS', x + w / 2, y + 484, 18, '#c8b4ff', 'center', 800, 4);
    txt('Defeat Ashfang to wake it.', x + w / 2, y + 508, 12, '#c4d8f8', 'center');
    txt('Until then, each level you gain saves up a point.', x + w / 2, y + 528, 12, '#c4d8f8', 'center');
    return;
  }
  stamp(sealArt(), T.cx - 400, T.cy - 280);

  // the ways out from the middle, lit as far as he has gone
  const path = (a, b, on, col) => {
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.floor(d / 6);
    for (let i = 3; i < n - 2; i++) box(Math.round((a[0] + (b[0] - a[0]) * i / n) / 2) * 2 - 1, Math.round((a[1] + (b[1] - a[1]) * i / n) / 2) * 2 - 1, 2, 2, on ? col : i % 2 ? '#1c2c5c' : '#2a4080');
  };
  for (const b in BRANCHES) {
    const B = BRANCHES[b], rings = T.ring.map((r, i) => B.nodes.filter(n => n.ring === i));
    rings.forEach((list, i) => list.forEach(n => {
      const near = (i ? rings[i - 1] : [null]).map(q => (q ? { q, p: at[q.id] } : { q, p: [T.cx + (at[n.id][0] - T.cx) * 0.3, T.cy + (at[n.id][1] - T.cy) * 0.3] })).sort((p, q) => Math.hypot(p.p[0] - at[n.id][0], p.p[1] - at[n.id][1]) - Math.hypot(q.p[0] - at[n.id][0], q.p[1] - at[n.id][1]));
      for (const { q, p } of near.slice(0, i === 3 ? 2 : 1)) path(p, at[n.id], s.talents[n.id] && (!q || s.talents[q.id]), B.col);
    }));
    const [nx, ny, al] = T.names[b], got = inBranch(s.talents, b);
    txt(B.name.toUpperCase(), nx, ny, 16, B.open ? B.col : '#4c5678', al, 800, 3, 'line');
    txt(B.open ? `${got} ${got === 1 ? 'POINT' : 'POINTS'}` : 'SEALED', nx, ny + 18, 11, B.open ? '#c4d8f8' : '#4c5678', al, 700, 1, 'line');
  }

  // every talent
  T.over = null;
  for (const id in TALENTS) {
    const n = TALENTS[id], [nx, ny] = at[id], R = NODE_R[n.kind] + 1;
    if (Math.max(Math.abs(m.x - nx), Math.abs(m.y - ny)) < R * 2) T.over = id;
  }
  if (T.over && m.lp) { m.lp = false; T.pick = T.over; T.armed = 0; Sfx.play('ui'); }
  for (const id in TALENTS) {
    const n = TALENTS[id], [nx, ny] = at[id], look = nodeLook(s, n), col = nodeCol(n), half = NODE_R[n.kind] * 2 + 6;
    stamp(nodePlate(n.kind, look, col, T.pick === id || T.over === id ? 1 : 0), nx - half, ny - half);
    stamp(glyphArt(nodeGlyph(n), look, col), nx - 8, ny - 8);
    if (T.flash && T.flash.id === id) {
      const k = (G.time - T.flash.t) / 0.45;
      if (k >= 1) T.flash = null;
      else for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, r = half + easeOut(k) * 26; box(nx + Math.cos(a) * r - 1, ny + Math.sin(a) * r - 1, k < 0.6 ? 4 : 2, k < 0.6 ? 4 : 2, i % 2 ? '#ffffff' : col); }
    }
  }
  drawTalentCard(T.over || T.pick, 846, y + 74, 390, h - 92);
}

function drawTalentCard(id, x, y, w, h) {
  const s = G.save, n = TALENTS[id], p = G.player, T = THRONE, sealed = talentSealed(n), have = !!s.talents[id], look = nodeLook(s, n), left = talentsLeft(s), why = talentBlock(s, id);
  rowPlate(x, y, w, h, n.kind === 'shadow' ? 'violet' : 'blue');
  txt(`${left} ${left === 1 ? 'POINT' : 'POINTS'} LEFT`, x + 18, y + 30, 16, left > 0 ? '#ffe08a' : '#8fa4d0', 'left', 800, 2);
  const armed = T.armed > G.time;
  if (btn(x + w - 150, y + 8, 134, 28, armed ? 'SURE? CLICK AGAIN' : 'TAKE ALL BACK', { size: 10, gap: 0, disabled: !talentsSpent(s) })) {
    if (armed) { s.talents = {}; T.armed = 0; talentChanged(); Sfx.play('unlearn'); } else T.armed = G.time + 3;
  }
  tipFor(x + 10, y + 8, w - 170, 30, () => [['Points', 'title'], [`${talentsSpent(s)} of ${talentPoints(s)} spent`, 'num'], [`${s.level - 1} from your level`, 'num'], [`${talentPoints(s) - s.level + 1} from bosses whose five feats are all done`, 'num'], ['Every talent costs one. Taking them back is free.']]);
  box(x + 14, y + 42, w - 28, 2, '#2f66cc');

  const half = NODE_R[n.kind] * 2 + 6, ny = y + 78;
  stamp(nodePlate(n.kind, look, nodeCol(n), 0), x + 42 - half, ny - half);
  stamp(glyphArt(nodeGlyph(n), look, nodeCol(n)), x + 34, ny - 8);
  const name = (n.name || 'Sealed Socket').toUpperCase(), kind = { node: 'TALENT', socket: 'SKILL SOCKET', notable: 'NOTABLE', key: 'KEYSTONE', shadow: 'SHADOW SOCKET' }[n.kind];
  txt(name, x + 78, ny - 2, txtWidth(name, 17, 1) > w - 94 ? 13 : 17, sealed ? '#8a94b4' : '#ffffff', 'left', 800, 1);
  txt(n.kind === 'shadow' ? kind : `${BRANCHES[n.branch].name.toUpperCase()}   ${kind}`, x + 78, ny + 16, 11, sealed ? '#5c6688' : nodeCol(n), 'left', 700, 1);

  let yy = y + 126;
  yy += txtWrap(n.kind === 'socket' && have ? 'Use one version at a time.' : n.say ? n.say(p) : 'It answers to a shadow you haven\'t met.', x + 18, yy, w - 36, 13, sealed ? '#8a94b4' : '#d7e8ff', 'left', 0, 19) * 19 + 10;
  const list = n.kind === 'socket' && MUTS[n.skill];
  if (list) {
    if (!ownsSkill(s, n.skill)) yy += txtWrap(`You learn ${n.name} at level ${SKILLS[n.skill].lvl}.`, x + 18, yy, w - 36, 12, '#ffd75a') * 18 + 4;
    for (const M of list) {
      const on = have && mutOf(n.skill) === M.id;
      txt(M.name.toUpperCase(), x + 18, yy, 12, on ? '#ffe08a' : '#8ff0ff', 'left', 800, 1);
      if (on) txt('IN USE', x + w - 18, yy, 11, '#ffe08a', 'right', 800, 1);
      yy += 18;
      yy += txtWrap(M.line, x + 18, yy, w - 36, 12, '#d7e8ff', 'left', 0, 17) * 17 + 2;
      for (const [k, v] of M.say(p)) { txt(k, x + 18, yy, 11, '#8fb4e8', 'left', 700, 0); yy += txtWrap(v, x + 142, yy, w - 156, 12, '#ffffff', 'left', 0, 16) * 16; }
      yy += 10;
    }
    if (have) drawVersions(n.skill, x + 18, y + h - 94, w - 36);
  }

  // what can be done with it (only for the one picked: the pointer is on another talent otherwise)
  const by = y + h - 52;
  if (have) {
    const can = canDropTalent(s, id);
    if (!can) txt('HOLDS UP TALENTS FURTHER OUT', x + 18, by + 23, 11, '#8fa4d0', 'left', 700, 0);
    if (btn(x + w - 142, by, 124, 36, 'TAKE BACK', { size: 12, gap: 1, disabled: !can }) && dropTalent(s, id)) { talentChanged(); Sfx.play('unlearn'); }
  } else if (why) txtWrap(why, x + 18, by + 23, w - 36, 13, sealed ? '#8a94b4' : '#ffd75a');
  else if (btn(x + 18, by, w - 36, 36, 'LEARN', { size: 15 }) && learnTalent(s, id)) { talentChanged(); T.flash = { id, t: G.time }; Sfx.play('learn'); }
}
function talentChanged() { G.player.recalc(); G.player.resetTalents(); writeSave(); }

// Which version of a skill to use.
function drawVersions(id, x, y, w) {
  const s = G.save, now = mutOf(id), p = G.player, all = [{ id: '', name: 'Plain', line: 'The skill as you learned it.', say: () => [] }, ...MUTS[id]];
  const wide = all.map(M => txtWidth(M.name.toUpperCase(), 10)), spare = (w - 12 - wide[0] - wide[1] - wide[2]) / 3;
  let bx = x;
  all.forEach((M, i) => {
    const bw = Math.floor((wide[i] + spare) / 2) * 2;
    if (btn(bx, y, bw, 32, M.name.toUpperCase(), { size: 10, gap: 0, active: now === M.id }) && now !== M.id) { s.muts[id] = M.id; talentChanged(); }
    tipFor(bx, y, bw, 32, () => [[M.name, 'title'], [M.line], ...M.say(p).map(([k, v]) => [`${k[0] + k.slice(1).toLowerCase()}: ${v}`, 'num'])]);
    bx += bw + 6;
  });
}
