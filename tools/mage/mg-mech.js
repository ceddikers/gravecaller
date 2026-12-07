'use strict';
// The Archmage's raid mechanics (docs/plan/18 sections 5e and 5f), acted out in the viewer before the fight is built.
// The hunter is driven by a script (where to run, when to attack, when to hold F), so each mechanic can be filmed whole.
//   sheet.html?act=ward      act 1: the Ward (carry three frozen books to the sockets before the frost reaches him)
//   sheet.html?act=heart     act 2: the Loose Heart (hit the heart while its shell is open, before the crown runs out)
//   sheet.html?act=shelter   act 2: the Shelter (break five orbs, then let the ice ring freeze you to outlast the blast)
//   add &fail=1 for the failed version of each.
// No text on screen: the clock is in the world (frost, crown shards), the tells are light, shape and sound.

const MECH_Q = new URLSearchParams(location.search), MECH_FAIL = MECH_Q.has('fail'), MECH_FAIL2 = MECH_Q.get('fail') === '2';
const MK_PAPER = { ink: [30, 24, 30], deep: [96, 84, 80], mid: [176, 164, 146], lit: [226, 218, 198] };
const MK_BOOK = { ink: [14, 8, 10], cover: [62, 30, 34], lit: [104, 52, 50], gilt: [196, 160, 90] };
const MK_HEART = { ink: [6, 8, 18], deep: [20, 34, 70], mid: [50, 110, 190], lit: [130, 220, 255], hot: [236, 252, 255], blue: [80, 150, 255] };
const mkR = (T, x, y) => ({ x: T.home.x + x, y: T.home.y + y });

// ---------------------------------------------------------------- the body: a mechanic's state, and the heart taken out
{
  const P = MgBody.prototype, play = P.play, update = P.update;
  P.play = function (id, dir) { this.mech = null; this.immune = false; play.call(this, id, dir); };
  P.update = function (dt) {
    update.call(this, dt);
    const M = this.mech;
    if (this.act.tick) this.act.tick(this, dt);
    if (M) { this.m.noheart = !!M.noheart; this.m.lost = M.lost || 0; }
  };
  const take = P.takeHit;
  P.takeHit = function (...a) { return this.immune ? false : take.apply(this, a); };
}

// ---------------------------------------------------------------- the viewer: the hunter is driven, the camera sees the room
{
  const one = MgStage.one, look = MgStage.look;
  MgStage.one = function () {
    const A = this.D.act;
    if (!A.script) return one.call(this);
    for (const e of [G.player, this.D]) { e.px = e.x; e.py = e.y; e.pz = e.z || 0; }
    G.hitstop = 0; G.simTime += STEP;
    G.settings.sprint = false;
    this.D.update(STEP);
    const p = G.player, T = this.D, M = T.mech;
    if (!M) return;
    if (!M.placed) { M.placed = true; const s = mkR(T, A.start[0], A.start[1]); p.absent = false; p.place(s.x, s.y, 0); p.hp = p.maxHp; }
    const c = mkDrive(T, p, A.script, T.t);
    G.dragK = M.carry ? 0.55 : 1;
    if (M.frozen) { c.mx = 0; c.my = 0; c.light = c.dash = c.smash = false; }
    p.readInput({ mx: c.mx || 0, my: c.my || 0, aim: c.aim || { x: p.x + Math.cos(p.aim || 0), y: p.y + Math.sin(p.aim || 0) }, light: !!c.light, smash: !!c.smash, dash: !!c.dash });
    p.update(STEP);
    p.hp = p.maxHp;   // (no health in the viewer: a hit only shows)
    if (MECH_Q.has("dbg")) window.thWrites = [T.t.toFixed(2), G.enemies.includes(T), T.dead, T.alpha, T.act && T.act.name, Object.entries(T.rig.J).filter(([k, v]) => v && (Array.isArray(v) ? v.some(w => w && isNaN(w.x)) : isNaN(v.x))).map(e => e[0]).join("/"), JSON.stringify(T.sample(T.t % 99)).slice(0, 300), p.absent, Math.round(p.x), Math.round(p.y), p.rig && Math.round(p.rig.x), p.rig && Math.round(p.rig.y), Math.round(scrX(p.x, p.y)), Math.round(scrX(p.x, 0)), p.state, Math.round(T.x), Math.round(T.y)].join(",");
  };
  MgStage.look = function () {
    const A = this.D.act;
    if (!A.cam) return look.call(this);
    if (A.cam === 'pair') {
      // between him and the hunter, leaning to the room's middle, eased
      const T = this.D, p = G.player, tx = (T.x + p.x + this.mid.x) / 3, ty = (T.y + p.y + this.mid.y) / 3 + 10;
      const c = this.camP = this.camP && T.t > 0.05 ? { x: lerp(this.camP.x, tx, 0.04), y: lerp(this.camP.y, ty, 0.04) } : { x: this.mid.x, y: this.mid.y + 20 };
      return { x: scrX(c.x, 0), y: scrY(0, c.y, 0) };
    }
    return { x: scrX(this.mid.x + A.cam[0], 0), y: scrY(0, this.mid.y + A.cam[1], 0) };
  };
}

// the frost on the hunter goes over him: drawn straight after he is
{
  const draw = Player.prototype.draw;
  Player.prototype.draw = function (ctx, ...a) {
    draw.call(this, ctx, ...a);
    const M = MgStage.D && MgStage.D.mech;
    if (!M || !M.coat || this !== G.player) return;
    const L = PixLayer.begin(ctx); mkCoatDraw(L, this, M.coat); L.end();
  };
}

// a script is a list of steps: [from, to, what]. what: { go: [x, y] (from his home), slow: carrying, hit: 'light'|'smash',
// at: [x, y] or a function (where to aim and stand off from), dash: angle offset, stand: true }
function mkDrive(T, p, script, t) {
  const c = {};
  if (!script) return c;
  const s = script.find(q => t >= q[0] && t < q[1]);
  if (!s) return c;
  const w = typeof s[2] === 'function' ? s[2](T, p, t) : s[2];
  const goal = w.go ? (Array.isArray(w.go) ? mkR(T, w.go[0], w.go[1]) : w.go) : null;
  const aim = w.at ? (Array.isArray(w.at) ? mkR(T, w.at[0], w.at[1]) : w.at) : goal;
  if (goal) {
    const dx = goal.x - p.x, dy = goal.y - p.y, d = Math.hypot(dx, dy), stop = w.near || 10;
    if (d > stop) { c.mx = dx / d; c.my = dy / d; }
  }
  if (aim) c.aim = { x: aim.x, y: aim.y };
  // attacks: a press every so often, so the chain plays
  if (w.hit === 'light') { const k = Math.floor((t - s[0]) / (w.every || 0.32)), k0 = Math.floor((t - STEP - s[0]) / (w.every || 0.32)); if (k !== k0 || t - s[0] < STEP) c.light = true; }
  if (w.hit === 'smash' && t - s[0] < STEP * 1.5) c.smash = true;
  if (w.dash != null && t - s[0] < STEP * 1.5) { const a = (aim ? Math.atan2(aim.y - p.y, aim.x - p.x) : 0) + w.dash; c.mx = Math.cos(a); c.my = Math.sin(a); c.dash = true; }
  return c;
}

// ---------------------------------------------------------------- the effects kit: what the mechanics draw
{
  const P = MgFx.prototype, ground = P.ground, over = P.over;
  P.ground = function (g) {
    ground.call(this, g);
    const M = this.T && this.T.mech;
    if (!M) return;
    const L = PixLayer.begin(g);
    if (M.field) mkFieldDraw(L, this.T, M.field);
    for (const b of M.books || []) mkShadow(L, b.x, b.y, b.u, 8);
    if (M.heartQ && !M.heartQ.gone) { const q = M.heartQ, [X, Y] = mgScr(q.x, q.y); mkShadow(L, q.x, q.y, q.u, 12); if (q.open > 0.3) { L.oval(X, Y, 30, 13, mgI(q.blue ? MK_HEART.blue : MK_HEART.mid, 0.25 * q.open)); L.oval(X, Y, 18, 8, mgI(MK_HEART.lit, 0.25 * q.open)); } }
    if (M.pages) mkPagesDraw(L, this.T, M, false);
    L.end();
  };
  P.over = function (g) {
    over.call(this, g);
    const M = this.T && this.T.mech;
    if (!M) return;
    const L = PixLayer.begin(g);
    if (M.pages) mkPagesDraw(L, this.T, M, true);
    if (M.pillars) mkTetherDraw(L, this.T, M);
    for (const b of M.books || []) mkBookDraw(L, b);
    if (M.heartQ) mkHeartDraw(L, M.heartQ);
    if (M.bar) mkBarDraw(L, M.bar);
    if (M.clock) mkClockDraw(L, M);
    for (const q of M.orbs || []) if (!q.broken && q.hits) mkOrbCracks(L, q);
    for (const st of M.stars || []) mkStarDraw(L, st);
    for (const r of M.rings || []) mkDullDraw(L, r);
    L.end();
  };
}

// a soft shadow under something in the air
function mkShadow(L, x, y, u, r) {
  if (u < 2) return;
  const [X, Y] = mgScr(x, y), k = clamp(1 - u / 320, 0.3, 1), R = r * k;
  L.oval(X, Y, R, R * 0.45, mgI(MG_ICE1.ink, 0.5));
}

// the frost field: the floor outside a circle (r0) frozen, a bright creeping edge with ferns. o: { r0, r1 (outer), pal, t }
function mkFieldDraw(L, T, o) {
  const P = o.pal, [CX, CY] = mgScr(T.home.x, T.home.y), seed = o.seed || 3, a = o.a == null ? 1 : o.a;
  if (a <= 0) return;
  const r0 = o.r0 * ART_S;
  // the field is drawn in 2-pixel cells: its distance from the middle (in floor terms) against a ragged edge
  for (let Y = CY - 400; Y <= CY + 400; Y += 2) {
    const dy = (Y - CY) / TILT;
    for (let X = CX - 700; X <= CX + 700; X += 2) {
      const dx = X - CX, d = Math.hypot(dx, dy), an = Math.atan2(dy, dx);
      // ferns of frost reach in past the edge in places
      const rag = (hash2(Math.floor((an + 4) * 14), seed) * 0.6 + hash2(Math.floor((an + 4) * 40), seed, 2) * 0.4) * 22;
      const e = d - (r0 - rag);
      if (e < 0) continue;
      const h = hash2(X >> 1, Y >> 1, seed);
      let col, al;
      if (e < 3) { col = h < 0.5 ? P.snow : P.frost; al = 0.75; }
      else if (e < 9) { col = h < 0.3 ? P.frost : P.ice; al = 0.5; }
      else if (o.black) {
        // polished black ice: dark glass with long pale streaks of reflected light, a rare glint
        const st = hash2(Math.floor((X + Y * 0.6) / 9), seed, 7);
        col = h < 0.004 ? P.snow : st > 0.82 ? P.ice : h < 0.5 ? P.glac : P.deep; al = h < 0.004 ? 1 : st > 0.82 ? 0.5 : 0.75;
      }
      else { col = h < 0.06 ? P.frost : h < 0.3 ? P.ice : h < 0.8 ? P.glac : P.deep; al = h < 0.06 ? 0.75 : 0.5; }
      L.row(X, Y, 2, mgI(col, al * a)); L.row(X, Y + 1, 2, mgI(col, al * a));
    }
  }
}

// pages turning round him in a ring (the Ward): the half behind him goes under him, the near half over
function mkPagesDraw(L, T, M, front) {
  const n = 14, t = M.pt || 0;
  for (let i = 0; i < n; i++) {
    const a = t * 0.9 + i / n * TAU, r = 96 + Math.sin(i * 2.3) * 14, u = 26 + (i % 4) * 22 + Math.sin(t * 2 + i) * 6;
    if ((Math.sin(a) > 0) !== front) continue;
    if (M.pagesGone && hash2(i, 7) < M.pagesGone) continue;
    const x = T.home.x + Math.cos(a) * r, y = T.home.y + Math.sin(a) * r, [X, Y] = mgScr(x, y, u), fl = Math.cos(t * 9 + i * 1.7);
    const w = Math.max(1, Math.round(4 * Math.abs(fl))), h = 6;
    L.poly([[X - w, Y - h / 2], [X + w, Y - h / 2 - fl], [X + w, Y + h / 2 - fl], [X - w, Y + h / 2]], mgI(MK_PAPER.ink, 0.75));
    if (w > 1) L.poly([[X - w + 1, Y - h / 2 + 1], [X + w - 1, Y - h / 2 - fl + 1], [X + w - 1, Y + h / 2 - fl - 1], [X - w + 1, Y + h / 2 - 1]], mgI(fl > 0 ? MK_PAPER.lit : MK_PAPER.mid));
    if (w > 2) L.row(X - w + 2, Y, w * 2 - 4, mgI(MK_PAPER.deep, 0.75));
  }
}

// a frozen book: a dark tome inside a polished block of ice, glinting
function mkBookDraw(L, b) {
  if (b.gone) return;
  if (b.state === 'held2') {
    // one of the hunter's shadows carries it: a dark hooded figure of smoke, edges drifting
    const [SX, SY] = mgScr(b.x - 6, b.y + 4, 0), D = [[10, 6, 22], [24, 14, 40], [46, 30, 70]];
    for (let y = -30; y <= 0; y++) { const w = y < -24 ? 3 : y < -20 ? 2 : 4 + Math.round((y + 20) * -0.1); for (let x = -w; x <= w; x++) { const h = hash2(x, y, Math.floor(b.t * 8)); if (Math.abs(x) === w && h < 0.5) continue; L.dot(SX + x, SY + y, mgI(Math.abs(x) >= w - 1 ? D[1] : D[0], y > -3 ? 0.5 : 0.75)); } }
    L.dot(SX - 1, SY - 26, mgI([150, 120, 255])); L.dot(SX + 1, SY - 26, mgI([150, 120, 255]));
    for (let i = 0; i < 4; i++) L.dot(SX + Math.round(Math.sin(b.t * 5 + i) * 5), SY - 4 - i * 7 - Math.round((b.t * 20 + i * 5) % 6), mgI(D[2], 0.5));
  }
  const [X, Y] = mgScr(b.x, b.y, b.u), P = MG_ICE1, B = MK_BOOK, wob = b.state === 'held' ? Math.round(Math.sin(b.t * 9)) : 0, al = b.fade == null ? 1 : b.fade;
  const w = 8, h = 10, y0 = Y - h + wob;
  // the ice block, with a dark outline and a lit top face
  L.poly([[X - w - 1, y0 - 3], [X + w + 1, y0 - 3], [X + w + 2, y0 + h + 1], [X - w - 2, y0 + h + 1]], mgI(P.ink, 0.75 * al));
  L.poly([[X - w, y0 - 2], [X + w, y0 - 2], [X + w + 1, y0 + h], [X - w - 1, y0 + h]], mgI(P.glac, 0.75 * al));
  L.poly([[X - w, y0 - 2], [X + w, y0 - 2], [X + w - 2, y0 + 1], [X - w + 2, y0 + 1]], mgI(P.frost, al));
  // the book inside: cover, pages, the gilt clasp
  L.poly([[X - 5, y0 + 2], [X + 5, y0 + 2], [X + 5, y0 + 8], [X - 5, y0 + 8]], mgI(B.ink, al));
  L.poly([[X - 4, y0 + 3], [X + 4, y0 + 3], [X + 4, y0 + 7], [X - 4, y0 + 7]], mgI(B.cover, al));
  L.row(X - 4, y0 + 3, 8, mgI(B.lit, al));
  L.row(X - 4, y0 + 7, 8, mgI(MK_PAPER.mid, al));
  L.dot(X + 3, y0 + 5, mgI(B.gilt, al)); L.dot(X - 1, y0 + 5, mgI(B.gilt, 0.5 * al));
  // the ice over it: a pale sheen and one bright edge
  L.line(X - w + 1, y0 + h - 1, X - w + 3, y0, mgI(P.snow, 0.75 * al));
  L.row(X - w + 1, y0 - 1, 4, mgI(P.snow, al));
  if (Math.floor(b.t * 3) % 4 === 0) L.dot(X + w - 2, y0, mgI(P.snow, al));
  // carried: motes of cold tying it to the hunter's hands
  if (b.state === 'held') for (let i = 0; i < 3; i++) { const a = b.t * 4 + i * 2.1; L.dot(Math.round(X + Math.cos(a) * 11), Math.round(y0 + 5 + Math.sin(a) * 5), mgI(P.frost, 0.75)); }
}

// the heart-stone loose in the air: a faceted stone in a shell of six crystal petals that open (bright) and shut (dark)
function mkHeartDraw(L, q) {
  const [X0, Y] = mgScr(q.x, q.y, q.u), X = X0 + mkShake(q), C = MK_HEART, op = q.open, bl = q.blue, cr = q.crack || 0;
  if (q.gone) return;
  // the petals behind, then the stone, then the petals in front
  const petal = (i, front) => {
    const a = q.spin + i / 6 * TAU, s = Math.sin(a); if ((s > 0) !== front) return;
    const sp = 5 + op * 14, len = 17 + op * 5, c = Math.cos(a), tip = [X + c * (sp + len * 0.7), Y - 3 - op * 4 + s * 3 - len * (0.9 - op * 0.5)];
    const b0 = [X + c * (sp - 5), Y + 7 + s * 3], b1 = [X + c * (sp + 5), Y + 7 + s * 3];
    const col = bl > 0 ? C.blue : op > 0.5 ? (front ? C.mid : C.deep) : (front ? C.deep : C.ink);
    L.poly([[tip[0], tip[1] - 1], [b0[0] - 1, b0[1] + 1], [b1[0] + 1, b1[1] + 1]], mgI(C.ink, 0.75));
    L.poly([tip, b0, b1], mgI(col));
    L.line(Math.round(tip[0]), Math.round(tip[1]), Math.round((b0[0] + b1[0]) / 2), Math.round(b0[1]), mgI(bl > 0 ? C.hot : op > 0.5 ? C.lit : C.mid, front ? 1 : 0.5));
  };
  void petal;
  // the threads it tore loose from his ribs: four strands of light trailing behind it along its flight
  const tr = q.trail || [];
  for (let k = 0; k < 4; k++) {
    let prev = [X + (k - 1.5) * 2, Y + 12];
    for (let j = tr.length - 1; j >= 0; j--) {
      const p = tr[j], f = 1 - j / tr.length, [PX, PY] = mgScr(p.x, p.y, p.u), sw = Math.sin(j * 0.7 + k * 1.9 + q.t * 4) * (2 + f * 4);
      const cur = [PX + (k - 1.5) * (2 + f * 3) + sw, PY + 12 + f * 6];
      L.line(Math.round(prev[0]), Math.round(prev[1]), Math.round(cur[0]), Math.round(cur[1]), mgI(f < 0.35 ? C.lit : C.mid, f < 0.35 ? 0.75 : f < 0.7 ? 0.5 : 0.25));
      prev = cur;
    }
  }
  // a soft halo when it's open
  if (op > 0.2) { L.oval(X, Y, 30, 24, mgI(bl > 0 ? C.blue : C.mid, 0.25 * op)); L.oval(X, Y, 14, 12, mgI(C.lit, 0.25 * op)); }
  // the cage: five long shards of dark stone round it, pressed shut over the gem or spread open like a flower
  const shard = (i, front) => {
    const a = q.spin + i / 5 * TAU, s = Math.sin(a), c = Math.cos(a); if ((s > 0) !== front) return;
    const d = 4 + op * 17, len = 28 + op * 3, w = 5, lean = 0.15 + op * 0.55;
    const bx = X + c * d, by = Y + 10 + s * 2, tx = X + c * (d + len * lean), ty = by - len * (1 - lean * 0.5);
    const nx = (ty - by) / len, ny = -(tx - bx) / len, mx = (bx + tx) / 2, my = (by + ty) / 2;
    const pts = [[tx, ty], [mx + nx * w, my + ny * w], [bx, by], [mx - nx * w, my - ny * w]];
    L.poly(pts.map(([x, y]) => [x + (x - mx) * 0.12, y + (y - my) * 0.12]), mgI(C.ink));
    L.poly(pts, mgI(front ? [34, 40, 62] : [20, 24, 40]));
    L.poly([pts[0], pts[1], pts[2]], mgI(front ? [52, 62, 92] : [30, 36, 56]));
    // a lit seam up its inner edge, brighter when open, blue on the flare
    L.line(Math.round(bx), Math.round(by), Math.round(tx), Math.round(ty), mgI(bl > 0 ? C.blue : op > 0.5 ? C.lit : C.mid, front ? 1 : 0.5));
  };
  for (let i = 0; i < 5; i++) shard(i, false);
  // the gem: a tall cut stone, its facets lit from inside when open
  const H = 20, W = 11, core = op > 0.5 ? C.hot : C.lit;
  L.poly([[X, Y - H - 1], [X + W + 1, Y - 2], [X, Y + H - 2], [X - W - 1, Y - 2]], mgI(C.ink));
  L.poly([[X, Y - H], [X - W, Y - 2], [X, Y + H - 3]], mgI(op > 0.5 ? C.lit : C.mid));
  L.poly([[X, Y - H], [X + W, Y - 2], [X, Y + H - 3]], mgI(op > 0.5 ? C.mid : C.deep));
  L.poly([[X, Y - H], [X - W, Y - 2], [X - 2, Y - 3]], mgI(core, 0.5 + op * 0.5));
  L.line(X, Y - H + 1, X, Y + H - 4, mgI(bl > 0 ? C.blue : core));
  L.row(X - W + 2, Y - 2, W * 2 - 3, mgI(C.deep, 0.5));
  if (op > 0.5) { L.dot(X - 2, Y - H + 4, mgI(C.hot)); L.dot(X - 3, Y - H + 5, mgI(C.hot)); }
  if (cr > 0) { for (let i = 0; i < 3 * cr; i++) { const an = i * 2.4 + 0.3; L.line(X, Y - 3, Math.round(X + Math.cos(an) * W), Math.round(Y - 3 + Math.sin(an) * H * 0.8), mgI(C.ink)); } }
  for (let i = 0; i < 5; i++) shard(i, true);
  // the heartbeat: a ring of light when it opens
  if (q.beat > 0) { const r = 12 + (1 - q.beat) * 30; L.oval(X, Y, r, r * 0.6, mgI(bl > 0 ? C.blue : C.lit, q.beat * 0.75)); L.oval(X, Y, r - 1, r * 0.6 - 1, 0); }
}

// frost climbing the hunter: step 1 his boots, 2 his coat, 3 all of him; then (shell) a block of ice round him
function mkCoatDraw(L, p, o) {
  const [X, Y] = mgScr(p.x, p.y, 0), P = o.pal, lv = o.lv, H = 34;
  if (lv > 0 && o.shell <= 0) {
    const top = Y - H * Math.min(1, lv / 3);
    for (let y = Math.round(top); y <= Y; y++) {
      const w = 5 + (y > Y - 8 ? 1 : 0);
      for (let x = -w; x <= w; x++) { const h = hash2(x + 9, y, 5); if (h < 0.45) continue; L.dot(X + x, y, mgI(h > 0.85 ? P.snow : h > 0.65 ? P.frost : P.ice, 0.5)); }
    }
    for (let i = 0; i < lv * 2; i++) { const a = i * 1.9, r = 7 + (i % 3); L.dot(Math.round(X + Math.cos(a) * r), Math.round(top + 4 + i * 3), mgI(P.snow)); }
  }
  if (o.shell > 0) {
    // a tall faceted crystal round him, grown up from the floor (k), cracked late (crack)
    const k = smooth(Math.min(1, o.shell)), w = 14, h = Math.round(52 * k), y0 = Y + 3 - h, cr = o.crack || 0;
    L.poly([[X - w - 1, Y + 4], [X - w - 1, y0 + 6], [X - 4, y0 - 1], [X + 4, y0 - 1], [X + w + 1, y0 + 6], [X + w + 1, Y + 4]], mgI(P.ink, 0.75));
    L.poly([[X - w, Y + 3], [X - w, y0 + 6], [X - 3, y0], [X, y0 + 2], [X, Y + 3]], mgI(P.ice, 0.5));
    L.poly([[X, Y + 3], [X, y0 + 2], [X + 3, y0], [X + w, y0 + 6], [X + w, Y + 3]], mgI(P.glac, 0.5));
    L.line(X - w + 2, Y, X - w + 2, y0 + 7, mgI(P.snow, 0.75));
    L.line(X, Y + 2, X, y0 + 3, mgI(P.frost, 0.75));
    L.row(X - 3, y0, 3, mgI(P.snow));
    // facets across the faces, and smaller crystals grown out round its foot
    L.line(X - w + 1, y0 + 18, X - 1, y0 + 8, mgI(P.frost, 0.5)); L.line(X + 1, y0 + 26, X + w - 1, y0 + 16, mgI(P.frost, 0.5));
    for (const [sx, hh, lean] of [[-w - 3, 16, -5], [w + 2, 20, 6], [-w + 4, 11, -2], [w - 5, 12, 3]]) {
      const bx = X + sx, by = Y + 4, th = Math.round(hh * k), tx = bx + lean;
      if (th < 2) continue;
      L.poly([[tx, by - th - 1], [bx - 4, by + 1], [bx + 4, by + 1]], mgI(P.ink, 0.75));
      L.poly([[tx, by - th], [bx - 3, by], [bx, by]], mgI(P.ice, 0.75));
      L.poly([[tx, by - th], [bx, by], [bx + 3, by]], mgI(P.glac, 0.75));
      L.line(tx, by - th, bx, by, mgI(P.snow, 0.75));
    }
    if (cr > 0) for (let i = 0; i < Math.ceil(cr * 6); i++) { const yy = y0 + 8 + i * 6, xx = X + (i % 2 ? 4 : -5); L.line(xx, yy, xx + (i % 2 ? -4 : 5), yy + 5, mgI(P.snow)); L.line(xx + 1, yy, xx + (i % 2 ? -3 : 6), yy + 5, mgI(P.ink, 0.5)); }
  }
}

// a stagger bar above a target (the same look as a boss's stagger bar)
function mkBarDraw(L, b) {
  const [X, Y] = mgScr(b.x, b.y, b.u), w = 26, f = Math.round(clamp(b.v, 0, 1) * (w - 2));
  L.row(X - w / 2 - 1, Y - 1, w + 2, mgI(MK_HEART.ink)); L.row(X - w / 2 - 1, Y + 3, w + 2, mgI(MK_HEART.ink));
  for (let y = 0; y < 3; y++) { L.dot(X - w / 2 - 1, Y + y, mgI(MK_HEART.ink)); L.dot(X + w / 2, Y + y, mgI(MK_HEART.ink)); L.row(X - w / 2, Y + y, w, mgI(MK_HEART.deep, 0.75)); }
  if (f > 0) { L.row(X - w / 2, Y, f, mgI(MK_HEART.hot)); L.row(X - w / 2, Y + 1, f, mgI(MK_HEART.lit)); L.row(X - w / 2, Y + 2, f, mgI(MK_HEART.mid)); }
}

// a blow that does nothing: a dull grey ring where it met the ward or the empty gap, no number
function mkDullDraw(L, r) {
  if (r.t < 0 || r.t > 0.3) return;
  const [X, Y] = mgScr(r.x, r.y, r.u), k = r.t / 0.3, R = 3 + k * 9, a = 1 - k;
  L.oval(X, Y, R, R * 0.8, mgI([150, 156, 170], a * 0.75)); L.oval(X, Y, R - 1, R * 0.8 - 1, 0);
  for (let i = 0; i < 4; i++) { const an = i * 1.6 + 0.4; L.dot(Math.round(X + Math.cos(an) * (R + 2)), Math.round(Y + Math.sin(an) * (R + 2) * 0.8), mgI([200, 206, 220], a)); }
}

// shared steps: rings age, books move, the pages turn
function mkTickCommon(T, M, dt) {
  M.pt = (M.pt || 0) + dt;
  M.rings = (M.rings || []).filter(r => (r.t += dt) < 0.35);
  M.stars = (M.stars || []).filter(r => (r.t += dt) < 0.16);
  for (const q of [M.heartQ, ...(M.orbs || [])]) if (q && q.hitT > 0) q.hitT = Math.max(0, q.hitT - dt);
  for (const b of M.books || []) {
    b.t += dt;
    if (b.state === 'fall') { b.vu -= 900 * dt; b.u += b.vu * dt; if (b.u <= 0) { b.u = 0; b.state = 'lie'; b.land && b.land(b); } }
    else if (b.state === 'slide') { b.x += b.vx * dt; b.y += b.vy * dt; b.vx *= Math.pow(0.02, dt); b.vy *= Math.pow(0.02, dt); b.u = Math.max(0, b.u + (b.vu -= 700 * dt) * dt); if (Math.hypot(b.vx, b.vy) < 8 && b.u <= 0) b.state = 'lie'; }
    else if (b.state === 'held') { const p = G.player, a = p.aim || 0; b.x = p.x + Math.cos(a) * 8; b.y = p.y + Math.sin(a) * 6 + 2; b.u = lerp(b.u, 30, Math.min(1, dt * 10)); }
    else if (b.state === 'set') { b.x = lerp(b.x, b.sx, Math.min(1, dt * 8)); b.y = lerp(b.y, b.sy, Math.min(1, dt * 8)); b.u = lerp(b.u, 4, Math.min(1, dt * 6)); }
  }
}
// a blow on something that can't be hurt
function mkDull(M, p, at, u = 40) { const a = Math.atan2(at.y - p.y, at.x - p.x); (M.rings = M.rings || []).push({ x: p.x + Math.cos(a) * 30, y: p.y + Math.sin(a) * 30, u, t: -0.1 }); }

// a book picked up / set down / knocked loose
function mkPick(T, b) { b.state = 'held'; T.mech.carry = b; T.fx.mote({ x: b.x, y: b.y, u: 10 }, 10, { gather: true, r: 30, life: 0.4 }); T.fx.shatter({ x: b.x, y: b.y, u: 6 }, 4, 0.6, { pal: MG_ICE1 }); }
function mkSet(T, b, s) {
  b.state = 'set'; b.sx = s.x; b.sy = s.y; T.mech.carry = null; s.full = true;
  const f = T.fx; f.flash({ ...s, u: 10 }, 260, 1, 0.5, 3); f.nova(s.x, s.y, 4, 70, 0.5, { pal: MG_ICE1 }); f.spark({ ...s, u: 10 }, 16, 1);
  f.column(s.x, s.y, 16, 120, 0.7); f.mote({ ...s, u: 10 }, 12, { k: 1.2 });
}
function mkDrop(T, b) { b.state = 'slide'; const a = rand(TAU); b.vx = Math.cos(a) * 160; b.vy = Math.sin(a) * 110; b.vu = 160; T.mech.carry = null; T.fx.shatter({ x: b.x, y: b.y, u: 20 }, 6, 0.8, { pal: MG_ICE1 }); }

// ================================================================ ACT 1: THE WARD (bait the lance)
// He plants the staff in the middle of the hall; a ring of crystals erupts round him and pages turn inside it: he can't be
// hurt. Three great crystal pillars erupt round the room, each tied to the ring by a tether of light that feeds it. Frost
// creeps in from the walls (the clock). Then he keeps firing the Gauntlet Lance at the hunter: a beam that strikes the floor
// and sweeps out, ice erupting along it. Stand behind a pillar so the lane runs through it, and dash out at the last moment:
// the ice tears the pillar apart and its tether snaps. Three pillars and the ward falls; he's thrown to one knee.
const MK_WARD = { clock: 17, r0: 640, r1: 120 };
const MK_PILLARS = [150, 30, 270].map(d => d * Math.PI / 180), MK_PR = 235, MK_HR = 390;
MG_ACTS.wardRead = { form: 1, name: '', line: '', dur: 1.0, breathe: 0.2, keys: [{ t: 0, p: { ...MG1_READ, hot: 0.8 } }, { t: 1.0, p: { ...MG1_READ, head: -0.2, hot: 0.8 } }], ev: [] };
const MK_BAIT = mkMoveChain(['lance1', 'wardRead', 'lance1', 'wardRead', 'lance1'], 3.2);
const MK_LANCE_AT = [3.2, 7.4, 11.6];           // when each lance starts
const MK_HITS = 1.32, MK_DODGE = 1.24;          // the sweep reaches a pillar this long after it starts; the hunter dashes just before
const mkSpot = (T, i, r) => mkR(T, Math.cos(MK_PILLARS[i]) * r, Math.sin(MK_PILLARS[i]) * r);

MG_ACTS.ward = {
  form: 1, name: 'The Ward', line: 'Plants the staff; a ring of ice closes round him, fed by three crystal pillars. He fires his lance at you: stand behind a pillar so the ice tears through it, and dash out at the last moment.',
  dur: MECH_FAIL ? 17 : 18, breathe: 0.2, cam: [0, 0], start: [-250, 170],
  keys: [
    { t: 0, p: { ...MG_IDLE } },
    { t: 0.5, p: { ...MG1_HIGH, hot: 0.6 } },
    { t: 0.8, p: { ...MG1_READ, crouch: 4, lean: 0.2, hot: 1 } },
    { t: 2.1, p: { ...MG1_READ, hot: 0.8 } },
    ...MK_BAIT.keys.filter(k => k.t < (MECH_FAIL ? 14.8 : 13.0)),
    ...(MECH_FAIL ? [
      { t: 14.8, p: { ...MG1_READ, hot: 1 } },
      { t: 15.2, p: { ...MG1_HIGH, hot: 1 } },
      { t: 15.5, p: { ...MG1_READ, crouch: 6, lean: 0.2, hot: 1 } },
      { t: 17, p: { ...MG_IDLE } },
    ] : [
      { t: 13, p: { ...MG_IDLE, hot: 0.6 } },
      // the ward breaks: thrown back, then down to one knee, bent over the staff
      { t: 13.25, p: { ...MG1_HIGH, lean: -0.3, crouch: -2, hot: 0.4 } },
      { t: 13.6, p: { ...MG1_READ, crouch: 16, lean: 0.55, head: 0.35, hot: 0, hR: { f: 10, s: 8, u: -16 }, hL: { f: 8, s: -8, u: -10 } } },
      { t: 17.2, p: { ...MG1_READ, crouch: 15, lean: 0.5, head: 0.3, hot: 0, hR: { f: 10, s: 8, u: -16 }, hL: { f: 8, s: -8, u: -10 } } },
      { t: 18, p: { ...MG_IDLE } },
    ]),
  ],
  ev: [
    [0.01, T => { T.mech = { pages: true, pagesGone: 0, field: null, lost: 0, pillars: [] }; T.immune = false; }],
    [0.5, T => { const f = T.fx; T.immune = true; f.sigil(T.x, T.y, 40, 130, 0.9, MECH_FAIL ? 15.4 : 13.1, { spin: 0.25 }); f.flash({ x: T.x, y: T.y, u: 40 }, 300, 1, 0.5, 4); f.nova(T.x, T.y, 10, 150, 0.5);
      // the ward: a ring of crystals summoned up round him
      T.mech.ward = Array.from({ length: 18 }, (_, i) => { const a = i / 18 * TAU, r = 100 + (i % 2) * 8; return f.spike(T.x + Math.cos(a) * r, T.y + Math.sin(a) * r, { delay: 0.25 + (i % 6) * 0.04, strain: 0.25, grow: 0.12, h: 66 + (i % 3) * 14, w: 15, lean: a, tilt: 0.16, hold: 99 }); }); }],
    // three great pillars erupt round the room, one after another, each tied to the ring
    ...[0, 1, 2].map(i => [1.0 + i * 0.3, T => {
      const f = T.fx, c = mkSpot(T, i, MK_PR), q = { ...c, i, t: 0, alive: true, xs: [] };
      f.sigil(c.x, c.y, 10, 44, 0.3, 0.9, { spin: 0.9 });
      q.xs.push(f.spike(c.x, c.y, { strain: 0.35, grow: 0.14, h: 120, w: 26, lean: MK_PILLARS[i], tilt: 0.05, hold: 99 }));
      for (let k = 0; k < 5; k++) { const a = k / 5 * TAU + i, r = rand(14, 22); q.xs.push(f.spike(c.x + Math.cos(a) * r, c.y + Math.sin(a) * r * 0.8, { delay: 0.05 + k * 0.03, strain: 0.3, grow: 0.12, h: rand(46, 78), w: rand(13, 18), lean: a, tilt: rand(0.2, 0.4), hold: 99 })); }
      T.mech.pillars[i] = q;
    }]),
    // the frost starts creeping in from the walls
    [1.0, T => { T.mech.field = { r0: MK_WARD.r0, pal: MG_ICE1, seed: 4 }; T.mech.fT = 0; }],
    ...MK_BAIT.ev.filter(e => e[0] < (MECH_FAIL ? 14.8 : 13.0)),
    // the sweep reaches a pillar the hunter stood behind: it's torn apart
    ...(MECH_FAIL ? [0] : [0, 1, 2]).map(i => [MK_LANCE_AT[i] + MK_HITS, T => mkPillarBreak(T, i)]),
    ...(MECH_FAIL ? [
      // too slow: the frost reaches him. The whole hall freezes solid, then shatters.
      [14.6, T => { const f = T.fx; T.mech.field.r0 = 0; f.flash({ x: T.x, y: T.y, u: 40 }, 500, 1, 0.8, 3);
        for (let i = 0; i < 60; i++) { const a = rand(TAU), r = rand(90, 620); f.spike(T.x + Math.cos(a) * r, T.y + Math.sin(a) * r * 0.9, { delay: r / 900, strain: 0, grow: 0.1, h: rand(50, 110), w: rand(12, 20), lean: a, tilt: rand(0.1, 0.4), hold: 1.2 - r / 900 }); }
        T.mech.coat = { lv: 3, shell: 0, pal: MG_ICE1 }; }],
      [14.9, T => { T.mech.coat.shell = 0.01; T.mech.frozen = true; }],
      [15.5, T => { const f = T.fx, M = T.mech; f.nova(T.x, T.y, 10, 900, 0.8); f.nova(T.x, T.y, 10, 600, 0.6, { w: 5 }); f.flash({ x: T.x, y: T.y, u: 40 }, 900, 1, 0.8, 9);
        const p = G.player; f.shatter({ x: p.x, y: p.y, u: 20 }, 24, 1.4, { pal: MG_ICE1, big: 1.5 }); M.coat = null;
        for (const q of M.ward.concat(...M.pillars.filter(q => q.alive).map(q => q.xs))) q.hold = q.t - q.sd - q.grow + 0.01; for (const q of M.pillars) q.alive = false; M.pages = false; }],
      [16, T => { T.mech.frozen = false; T.mech.field.fade = true; }],
    ] : []),
  ],
  tick(T, dt) {
    const M = T.mech; if (!M) return;
    mkTickCommon(T, M, dt);
    for (const q of M.pillars) if (q) q.t += dt;
    if (M.field && !M.field.fade && !M.broken) { M.fT += dt; M.field.r0 = Math.max(MK_WARD.r1, lerp(MK_WARD.r0, MK_WARD.r1, M.fT / (MK_WARD.clock - 1))); if (MECH_FAIL && T.t > 14.6) M.field.r0 = 0;
      if ((M.fe = (M.fe || 0) + dt) > 0.22) { M.fe = 0; const a = rand(TAU), r = M.field.r0 + rand(0, 20); T.fx.spike(T.home.x + Math.cos(a) * r, T.home.y + Math.sin(a) * r, { strain: 0, grow: 0.1, h: rand(24, 44), w: 10, lean: a + Math.PI, tilt: rand(0.2, 0.4), hold: 1.6 }); } }
    if (M.field && (M.field.fade || M.broken)) M.field.a = Math.max(0, (M.field.a ?? 1) - dt * 0.5);
    if (M.coat && M.coat.shell > 0) M.coat.shell += dt * 2;
    // the tethers pull cold from the pillars into the ring: motes run along them
    for (const q of M.pillars) if (q && q.alive && q.t > 0.5 && (q.mo = (q.mo || 0) + dt) > 0.12) { q.mo = 0; M.motesT = 1; T.fx.motes.push({ x: q.x, y: q.y, u: 90, to: { x: T.home.x, y: T.home.y, u: 70 }, vx: 0, vy: 0, vu: 0, t: 0, life: 0.7 }); }
  },
  // the hunter: a slash on the ward (it rings off), then behind each pillar in turn, dashing out as the ice comes
  script: (() => {
    const L = [[0.0, 0.9, { stand: true, at: [0, 0] }], [0.9, 1.4, { go: [-115, 70], near: 6, at: [0, 0] }], [1.4, 2.1, { go: [-115, 70], hit: 'light', at: [0, 0] }]];
    MK_LANCE_AT.forEach((at, i) => {
      const prev = i ? MK_LANCE_AT[i - 1] + MK_DODGE + 0.35 : 2.15, good = !MECH_FAIL || i === 0;
      // (the failed run: after the first, he waits off to the side, so the lance misses the pillars)
      const spot = T => good ? mkSpot(T, i, MK_HR) : mkR(T, Math.cos(MK_PILLARS[i] + 0.7) * MK_HR, Math.sin(MK_PILLARS[i] + 0.7) * MK_HR);
      L.push([prev, at + MK_DODGE, T => ({ go: spot(T), near: 8, at: { x: T.x, y: T.y } })]);
      L.push([at + MK_DODGE, at + MK_DODGE + 0.35, T => ({ dash: Math.PI / 2, at: { x: T.x, y: T.y } })]);
    });
    if (!MECH_FAIL) L.push([13.4, 14.2, { go: [-60, 70], near: 8, at: [0, 0] }], [14.2, 15.6, { go: [-60, 70], hit: 'light', every: 0.28, at: [0, 0] }], [15.7, 15.8, { at: [0, 0], hit: 'smash' }], [16.4, 17.8, { go: [-60, 70], hit: 'light', every: 0.28, at: [0, 0] }]);
    return L;
  })(),
};
// a pillar torn apart by the lance's ice: it shatters, its tether snaps back; a third of the ring goes with it. The last
// one drops the ward and throws him down.
function mkPillarBreak(T, i) {
  const M = T.mech, f = T.fx, q = M.pillars[i]; if (!q || !q.alive) return;
  q.alive = false;
  for (const x of q.xs) x.hold = Math.max(0, x.t - x.sd - x.grow) + 0.02 + rand(0, 0.08);
  f.shatter({ x: q.x, y: q.y, u: 50 }, 30, 1.5, { big: 1.6, hgt: 80 }); f.flash({ x: q.x, y: q.y, u: 60 }, 320, 1, 0.5, 6); f.nova(q.x, q.y, 8, 110, 0.5); f.crack(q.x, q.y, 60, 9, 4); f.mist({ x: q.x, y: q.y }, 60, 5, 1.4);
  // the tether snaps: a spark at the ring where it was tied, and its third of the ring cracks away
  const a = MK_PILLARS[i], r = { x: T.home.x + Math.cos(a) * 104, y: T.home.y + Math.sin(a) * 104, u: 60 };
  f.spark(r, 16, 1.2); f.flash(r, 200, 0.8, 0.3);
  M.ward.forEach((x, j) => { if (j % 3 === i) x.hold = Math.max(0, x.t - x.sd - x.grow) + 0.05 + (j / 18) * 0.12; });
  M.pagesGone = M.pillars.filter(p => p && !p.alive).length / 3;
  if (M.pillars.every(p => p && !p.alive)) T.fx.after(0.35, () => {
    M.pages = false; M.broken = true; T.immune = false; T.dir = Math.atan2(70, -60); T.home = { x: T.x, y: T.y };
    M.ward.forEach(x => { x.hold = Math.min(x.hold, Math.max(0, x.t - x.sd - x.grow) + 0.02); });
    f.nova(T.x, T.y, 20, 420, 0.7); f.nova(T.x, T.y, 10, 260, 0.5, { w: 5 }); f.flash({ x: T.x, y: T.y, u: 60 }, 600, 1, 0.7, 9);
    f.shatter({ x: T.x, y: T.y, u: 60 }, 40, 1.6, { big: 1.6 }); f.mist({ x: T.x, y: T.y }, 120, 8, 1.6);
  });
}
// the tethers: a beam of pale light from each standing pillar to the ring, pulses running inward
function mkTetherDraw(L, T, M) {
  for (const q of M.pillars) {
    if (!q || !q.alive || q.t < 0.45) continue;
    const a = MK_PILLARS[q.i], end = { x: T.home.x + Math.cos(a) * 104, y: T.home.y + Math.sin(a) * 104 };
    const [X0, Y0] = mgScr(q.x, q.y, 96), [X1, Y1] = mgScr(end.x, end.y, 62), n = Math.ceil(Math.hypot(X1 - X0, Y1 - Y0)), k = Math.min(1, (q.t - 0.45) / 0.3);
    for (let j = 0; j <= n * k; j++) {
      const f = j / n, x = Math.round(lerp(X0, X1, f)), y = Math.round(lerp(Y0, Y1, f) + Math.sin(f * 9 + q.t * 6) * 1.2), pulse = ((f - q.t * 1.4) % 0.25 + 0.25) % 0.25 < 0.05;
      L.dot(x, y - 2, mgI(MG_ICE1.glac, 0.5)); L.dot(x, y + 2, mgI(MG_ICE1.glac, 0.5));
      L.dot(x, y - 1, mgI(MG_ICE1.frost, 0.75)); L.dot(x, y + 1, mgI(MG_ICE1.frost, 0.75));
      L.dot(x, y, mgI(pulse ? MG_ICE1.snow : MG_ICE1.frost, 1)); if (pulse) { L.dot(x, y - 1, mgI(MG_ICE1.snow)); L.dot(x, y + 1, mgI(MG_ICE1.snow)); }
    }
  }
}
// the failed version needs nothing more: the lances simply miss the pillars

// ================================================================ ACT 2: THE LOOSE HEART
// The heart-stone tears out of the gap in his chest and flies loose round the room. With the gap empty he can't be hurt,
// and he hunts the hunter. The heart beats: its shell opens (bright, ~1.2 s) and shuts (dark, ~1.8 s); hits while it's
// open fill its stagger bar, hits while it's shut bounce a shard back. Once a beat, just before it shuts, it flares blue:
// a counter. The crown loses a shard every 2 seconds (the clock). Fill the bar and the heart falls; he collapses for it.
const MK_BEAT = { open: 1.2, shut: 1.8, blue: 0.3 };
function mkMoveChain(list, at0) {
  // several act 2 moves played back to back: their poses and events shifted in time; at each one's start he turns to
  // the hunter and his home moves to where he is, so a lunge that ends far off carries on from there
  const keys = [], ev = []; let t = at0;
  for (const id of list) {
    const A = MG_ACTS[id], o = t;
    const base = (A.form || 1) >= 3 ? MG3_IDLE : MG_IDLE;
    // (two poses at the same moment would split the time between them by zero: nudge the later one on)
    for (const k of A.keys) { let tk = o + k.t; if (keys.length && tk <= keys[keys.length - 1].t) tk = keys[keys.length - 1].t + 0.02; keys.push({ t: tk, p: { ...base, ...k.p } }); }
    ev.push([o + 0.001, T => { T.home = { x: T.x, y: T.y }; const p = G.player; T.dir = Math.atan2(p.y - T.y, p.x - T.x); }]);
    for (const [at, fn] of A.ev || []) ev.push([o + at, fn]);
    t += A.dur;
  }
  return { keys, ev, end: t };
}
const MK_HUNT = mkMoveChain(['unfold2', 'snap2', 'volley2', 'unfold2', 'drag2'], 1.9);
MG_ACTS.heart = {
  form: 3, name: 'The Loose Heart', line: 'The heart-stone tears out of his chest and flies loose. He can\'t be hurt and hunts you. Hit the heart while its shell is open; counter its blue flare; fill its bar before the crown runs out.',
  dur: 18, breathe: 0.3, cam: 'pair', start: [-200, 180],
  keys: [
    { t: 0, p: { ...MG3_IDLE } },
    { t: 0.5, p: { ...MG3_IDLE, crouch: 9, lean: 0.6, spread: 0.4, hR: { f: 16, s: 30, u: 14 }, hL: { f: 14, s: -30, u: 6 } } },
    { t: 1.0, p: { ...MG3_IDLE, crouch: -3, lean: -0.12, spread: 1, neck: 0.5, head: 0.4, hot: 1, hR: { f: 12, s: 62, u: 128 }, hL: { f: 10, s: -64, u: 120 }, wy: 0.9, wp: 1.1 } },
    { t: 1.6, p: { ...MG3_IDLE, crouch: 4, lean: 0.4, spread: 0.6 } },
    ...MK_HUNT.keys.filter(k => k.t < (MECH_FAIL ? 16 : 13.4)),
    ...(MECH_FAIL ? [
      { t: 16.0, p: { ...MG3_IDLE } },
      { t: 16.5, p: { ...MG3_IDLE, crouch: -3, lean: -0.12, spread: 1, neck: 0.5, head: 0.4, hot: 1, hR: { f: 12, s: 62, u: 128 }, hL: { f: 10, s: -64, u: 120 }, wy: 0.9, wp: 1.1 } },
      { t: 17.2, p: { ...MG3_IDLE, crouch: 10, lean: 0.7, spread: 0.9, hot: 1 } },
      { t: 18, p: { ...MG3_IDLE } },
    ] : [
      { t: 13.4, p: { ...MG3_IDLE } },
      // the heart falls: he collapses face down after it, one claw reaching
      { t: 13.8, p: { ...MG3_IDLE, crouch: -1, lean: -0.2, spread: 1, head: 0.5, hot: 0 } },
      { t: 14.4, p: { ...MG3_IDLE, crouch: 22, lean: 1.15, spread: 0.3, head: 0.45, hot: 0, hR: { f: 80, s: 20, u: -40 }, hL: { f: 30, s: -50, u: -50 } } },
      { t: 18, p: { ...MG3_IDLE, crouch: 21, lean: 1.1, spread: 0.3, head: 0.4, hot: 0, hR: { f: 76, s: 20, u: -40 }, hL: { f: 30, s: -50, u: -50 } } },
    ]),
  ],
  ev: [
    [0.01, T => { T.mech = { lost: 0, noheart: false, bar: null, heartQ: null, beatT: 0 }; T.immune = false; }],
    [0.6, T => T.fx.mote(T.heart(), 20, { gather: true, r: 60, life: 0.6 })],
    // torn out: the threads snap, the stone flies up out of the gap
    [1.05, T => { const h = T.heart(), f = T.fx, M = T.mech; M.noheart = true; T.immune = true;
      M.heartQ = { x: h.x, y: h.y, u: h.u, spin: 0, open: 0, blue: 0, beat: 0, v: 0, t: 0 };
      M.bar = { x: h.x, y: h.y, u: h.u + 26, v: 0 };
      f.flash(h, 360, 1, 0.5, 6); f.shatter(h, 18, 1.3); f.spark(h, 20, 1.3); f.nova(h.x, h.y, 6, 90, 0.4); f.mote(h, 16, { k: 1.4 }); }],
    ...MK_HUNT.ev.filter(e => e[0] < (MECH_FAIL ? 16 : 13.4)),
    ...(MECH_FAIL ? [
      // the last crown shard falls: the heart flies home, supercharged, and black ice covers the room
      [15.9, T => { const M = T.mech; M.home = true; M.bar = null; }],
      [16.6, T => { const M = T.mech, f = T.fx; M.heartQ = null; M.noheart = false; T.immune = false; f.flash(T.heart(), 500, 1, 0.6, 8); f.mote(T.heart(), 30, { gather: true, r: 120, life: 0.6 }); T.fx.warn({ k: 'circle', x: T.x, y: T.y, r: 900 }, 0.7, 'blast'); }],
      [17.3, T => { const f = T.fx; f.nova(T.x, T.y, 10, 900, 0.8); f.nova(T.x, T.y, 10, 600, 0.6, { w: 5 }); f.flash({ x: T.x, y: T.y, u: 40 }, 900, 1, 0.8, 10);
        for (let i = 0; i < 70; i++) { const a = rand(TAU), r = rand(80, 640); f.spike(T.x + Math.cos(a) * r, T.y + Math.sin(a) * r * 0.9, { delay: r / 1400, strain: 0, grow: 0.08, h: rand(50, 120), w: rand(12, 20), lean: a, tilt: rand(0.2, 0.5), hold: 0.5 }); }
        const p = G.player; f.flash({ x: p.x, y: p.y, u: 20 }, 220, 1, 0.4, 6); f.shatter({ x: p.x, y: p.y, u: 30 }, 16, 1.3); }],
    ] : [
      // full: the shell cracks, the heart drops to the floor; he falls after it and the crown breaks
      [13.4, T => { const M = T.mech, f = T.fx, q = M.heartQ; T.dir = Math.atan2(q.y - T.y, q.x - T.x); M.fall = true; f.marks.length = 0; f.later.length = 0; M.bar = null; q.open = 1; q.crack = 1; f.flash(q, 420, 1, 0.5, 8); f.shatter(q, 30, 1.5, { big: 1.4 }); f.nova(q.x, q.y, 6, 120, 0.5); f.spark(q, 24, 1.4); }],
      [14.0, T => { const M = T.mech, f = T.fx, c = T.heart(); M.lost = 7; f.flash({ ...c, u: c.u + 40 }, 300, 1, 0.5, 4); for (let i = 0; i < 6; i++) f.shard({ x: c.x + rand(-30, 30), y: c.y + rand(-10, 10), u: c.u + 50 }, rand(4, 7), 1.4); T.immune = false; }],
      [14.4, T => { const f = T.fx; f.nova(T.x, T.y, 10, 200, 0.5); f.mist({ x: T.x, y: T.y }, 100, 6, 1.4); f.flash({ x: T.x, y: T.y, u: 10 }, 300, 0.8, 0.4, 7); }],
    ]),
  ],
  tick(T, dt) {
    const M = T.mech; if (!M) return;
    mkTickCommon(T, M, dt);
    const q = M.heartQ; if (!q) return;
    q.t += dt; q.spin += dt * (0.8 + q.open * 1.6);
    // (where it has been, for its trailing threads)
    if ((q.tk = (q.tk || 0) + dt) > 0.035) { q.tk = 0; (q.trail = q.trail || []).push({ x: q.x, y: q.y, u: q.u }); if (q.trail.length > 12) q.trail.shift(); }
    if (M.fall) { q.v -= 900 * dt; q.u = Math.max(4, q.u + q.v * dt); return; }
    if (M.home) { const h = T.heart(); q.x = lerp(q.x, h.x, dt * 4); q.y = lerp(q.y, h.y, dt * 4); q.u = lerp(q.u, h.u, dt * 4); q.open = 1; q.blue = 0; return; }
    // its flight: out of the gap, then a slow loop round the room
    const k = Math.min(1, q.t / 1.2), w = q.t * 0.42, tx = T.home.x * 0 + MgStage.mid.x + Math.cos(w) * 230, ty = MgStage.mid.y + Math.sin(w * 1.3) * 150 + 30, tu = 74 + Math.sin(q.t * 2.1) * 8;
    q.x = lerp(q.x, tx, Math.min(1, dt * 2.5 * k + dt)); q.y = lerp(q.y, ty, Math.min(1, dt * 2.5 * k + dt)); q.u = lerp(q.u, tu, Math.min(1, dt * 3));
    // its beat: open, a blue flare at the end, then shut
    const c = (q.t + 0.4) % (MK_BEAT.open + MK_BEAT.shut), was = q.open;
    const open = c < MK_BEAT.open; q.open = chase(q.open, open ? 1 : 0, 9, dt);
    q.blue = open && c > MK_BEAT.open - MK_BEAT.blue ? 1 : 0;
    if (open && was < 0.1 && q.open >= 0.1) { q.beat = 1; T.fx.flash(q, 140, 0.6, 0.3); }
    q.beat = Math.max(0, (q.beat || 0) - dt * 2.4);
    if (M.bar) { M.bar.x = q.x; M.bar.y = q.y; M.bar.u = q.u + 22; }
    // the clock: a crown shard falls every 2 seconds
    if (T.t > 2 && (M.cl = (M.cl || 0) + dt) > (MECH_FAIL ? 1.95 : 2.4)) { M.cl = 0; if (M.lost < 7) { M.lost++; const c2 = T.heart(); T.fx.shard({ x: c2.x + rand(-30, 30), y: c2.y, u: c2.u + 50 }, 5, 1.2); T.fx.spark({ x: c2.x, y: c2.y, u: c2.u + 50 }, 6, 0.8); } }
  },
  // the hunter keeps under the heart: hits while it's open, holds off while it's shut, counters the blue flare, dashes out
  // of his moves (the hits are worked out from the heart's own beat, below)
  script: [[0, 99, (T, p, t) => mkHeartHunter(T, p, t)]],
};
function mkHeartHunter(T, p, t) {
  const M = T.mech, q = M && M.heartQ;
  if (!q || t < 1.6) return { stand: true, at: { x: T.x, y: T.y } };
  if (M.fall) return t > 14.6 ? { go: { x: T.x - 80, y: T.y + 70 }, near: 8, at: { x: T.x, y: T.y }, hit: 'light', every: 0.3 } : { go: { x: T.x - 80, y: T.y + 70 }, near: 8 };
  // a dash out of the way when his blows are about to land (from the chain's own timing), else stay under the heart
  const dashAt = MECH_FAIL ? [] : [2.4, 4.4, 9.95, 12.0];
  for (const d of dashAt) if (t >= d && t < d + STEP * 1.5) return { dash: Math.PI * 0.8, at: { x: T.x, y: T.y } };
  const below = { x: q.x - 34, y: q.y + 26 };
  const c = (q.t + 0.4) % (MK_BEAT.open + MK_BEAT.shut), open = c < MK_BEAT.open;
  // (in the failed run he's too slow: he only chases)
  if (MECH_FAIL) return { go: { x: q.x - 90, y: q.y + 60 }, near: 20, at: q };
  // one mistake, to show it: a hit on the shut shell
  if (t > 5.0 && t < 5.4) return { go: below, near: 12, at: q, hit: 'light', every: 0.5 };
  if (open && c > MK_BEAT.open - MK_BEAT.blue) return { go: below, near: 12, at: q, hit: 'smash' };
  if (open) return { go: below, near: 12, at: q, hit: 'light', every: 0.26 };
  return { go: below, near: 12, at: q };
}
// what his blows on the heart do: the heart is watched each step, and a press near it while open fills the bar
{
  const tick = MG_ACTS.heart.tick;
  MG_ACTS.heart.tick = function (T, dt) {
    tick(T, dt);
    const M = T.mech, q = M && M.heartQ, p = G.player; if (!q || M.fall || M.home || !M.bar) return;
    const st = p.state, swing = st === 'attack' || st === 'smash' || st === 'light' || p.atk;
    const near = Math.hypot(q.x - p.x, q.y - p.y) < 90;
    // a new swing: count it once
    const key = p.lightPress || 0;
    if (near && key !== M.lastPress && G.simTime - key < 0.05) {
      M.lastPress = key;
      T.fx.after(0.1, () => {
        if (q.open > 0.5) { M.bar.v += 0.075; mkHitFX(T, q, p, false); }
        else { mkDull(M, p, q, q.u); q.hitT = 0.08; q.hitA = Math.atan2(q.y - p.y, q.x - p.x); const a = Math.atan2(p.y - q.y, p.x - q.x); T.fx.shard({ x: q.x, y: q.y, u: q.u }, 5, 1.4); T.fx.flash({ x: p.x, y: p.y, u: 20 }, 120, 0.8, 0.25, 3); T.fx.spark({ x: p.x + Math.cos(a) * -6, y: p.y, u: 24 }, 6, 0.8); }
      });
    }
    if (q.blue && near && (M.cn === undefined || M.cn < q.t - 2) && p.buf && p.buf.type === 'smash') {
      M.cn = q.t; T.fx.after(0.08, () => { M.bar.v += 0.22; mkHitFX(T, q, p, true); T.fx.flash(q, 260, 1, 0.4, 5); T.fx.nova(q.x, q.y, 4, 70, 0.35); T.fx.spark(q, 18, 1.3); T.fx.shatter(q, 8, 1); });
    }
    M.bar.v = Math.min(1, M.bar.v);
  };
}

// ================================================================ ACT 2: THE SHELTER (from Brelshaza's ice gates)
// He floods the outer ring of the hall with black ice and five orbs start to circle the room. Break them one by one.
// Then he gathers a blast over the whole room. The only shelter is the ice ring: walk into it and let the cold climb you
// until you're frozen solid; the shell takes the blast. Too early and he gets free hits; too late and the blast lands.
const MK_RING = 330, MK_CLOCK = 7.2;   // the orbs' clock, fixed: 1.8 s to 9.0 s, whatever the hunter does
MG_ACTS.shelter = {
  form: 3, name: 'The Shelter', line: 'Black ice floods the outer ring and five orbs circle the room. Break them, then walk into the ice and let it freeze you solid before his blast covers the room.',
  dur: 18, breathe: 0.3, cam: [0, 10], start: [-160, 140],
  keys: [
    { t: 0, p: { ...MG3_IDLE } },
    { t: 0.6, p: { ...MG3_IDLE, crouch: 12, lean: 0.8, spread: 0.5, hR: { f: 40, s: 40, u: -10 }, hL: { f: 40, s: -40, u: -10 } } },
    // channeling: upright, the halves held open, both hands cupped round the gap where the heart burns, head raised;
    // a slow tremble as the power builds (the blend smooths these into a sway)
    ...Array.from({ length: 11 }, (_, i) => {
      const t = 1.3 + i * 0.7, k = i / 10, w = (i % 2 ? 1 : -1) * (0.03 + k * 0.05);
      return { t, p: { ...MG3_IDLE, crouch: 1 - k * 2, lean: 0.02 - k * 0.08, spread: 0.85 + k * 0.1, neck: 0.3 + k * 0.15, head: 0.2 + k * 0.15, hot: 0.7 + k * 0.3, twist: w, side: w * 20,
        hR: { f: 30 - k * 6, s: 24 + k * 6, u: 104 + k * 10 }, hL: { f: 30 - k * 6, s: -24 - k * 6, u: 100 + k * 10 } } };
    }),
    // gathering the blast: thrown open, the heart blazing
    { t: 9.4, p: { ...MG3_IDLE, crouch: -3, lean: -0.12, spread: 1, neck: 0.5, head: 0.4, hot: 1, hR: { f: 12, s: 62, u: 128 }, hL: { f: 10, s: -64, u: 120 }, wy: 0.9, wp: 1.1 } },
    { t: 13.2, p: { ...MG3_IDLE, crouch: -4, lean: -0.16, spread: 1, neck: 0.55, head: 0.45, hot: 1, hR: { f: 12, s: 66, u: 132 }, hL: { f: 10, s: -68, u: 124 }, wy: 0.9, wp: 1.1 } },
    { t: 13.5, p: { ...MG3_IDLE, crouch: 14, lean: 0.8, spread: 0.9, hot: 1 } },
    ...(MECH_FAIL ? [{ t: 18, p: { ...MG3_IDLE } }] : [
      // spent: down on all fours
      { t: 14.3, p: { ...MG3_IDLE, crouch: 18, lean: 0.95, spread: 0.4, head: 0.35, hot: 0, hR: { f: 40, s: 36, u: -30 }, hL: { f: 40, s: -36, u: -30 } } },
      { t: 18, p: { ...MG3_IDLE, crouch: 17, lean: 0.9, spread: 0.4, head: 0.3, hot: 0, hR: { f: 40, s: 36, u: -30 }, hL: { f: 40, s: -36, u: -30 } } },
    ]),
  ],
  ev: [
    [0.01, T => { T.mech = { field: null, orbs: [], lost: 0 }; T.immune = true; }],
    // black ice floods in from the walls to the ring's edge, crystals erupting along the edge
    [0.6, T => { const f = T.fx; f.flash({ x: T.x, y: T.y, u: 20 }, 300, 1, 0.5, 5); f.nova(T.x, T.y, 10, 340, 0.6); T.mech.field = { r0: 900, pal: MG_ICE2, seed: 8, black: true }; T.mech.fT = 0; }],
    // a wall of icicles along the ring's edge keeps the hunter in while the orbs circle
    [1.4, T => { const f = T.fx; T.mech.wall = []; for (let i = 0; i < 36; i++) { const a = i / 36 * TAU, r = MK_RING + rand(-6, 8); T.mech.wall.push({ a, q: f.spike(T.home.x + Math.cos(a) * r, T.home.y + Math.sin(a) * r, { delay: i * 0.012, strain: 0.1, grow: 0.1, h: rand(44, 70), w: 13, lean: a, tilt: 0.22, hold: 99 }) }); } }],
    // five orbs rise and circle the room clockwise
    [1.8, T => { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, q = T.fx.orb(T.home.x + Math.cos(a) * 230, T.home.y + Math.sin(a) * 230, 40, { life: 99, r: 13 }); q.a0 = a; T.mech.orbs.push(q); T.fx.nova(q.x, q.y, 4, 50, 0.4); } T.mech.clock = { t0: T.t, len: MK_CLOCK, v: 1, a: 0 }; }],
    // the hunter breaks them in turn (the times his blows land, below)
    // (the timed-out run only gets three)
    ...[3.2, 4.7, 6.1, 7.5, 8.8].slice(0, MECH_FAIL2 ? 3 : 5).map((at, i) => [at, T => mkOrbBreak(T, i)]),
    // the clock runs out (always at 9.0): every orb broken and the wall shatters, the way out open; any left and they
    // burst, the wall stays up and the hunter is shut in with the blast
    [9.0, T => { const f = T.fx, M = T.mech; M.clock.done = true; M.clock.flash = 1; if (M.orbs.every(o => o.broken)) { mkWallBreak(T); return; } for (const q of M.orbs) if (!q.broken) { q.broken = true; q.life = q.t + 0.01; f.flash(q, 300, 1, 0.5, 6); f.nova(q.x, q.y, 4, 110, 0.5); f.shatter({ ...q }, 18, 1.3, { big: 1.4 }); f.spark(q, 14, 1.2); } }],
    // the blast gathers: a huge sigil under him, motes pulled in from the whole room, the room-wide warning
    [9.3, T => { const f = T.fx; f.sigil(T.x, T.y, 40, 300, 1.2, 13.6, { spin: 0.4 }); f.warn({ k: 'circle', x: T.x, y: T.y, r: 1200 }, 4.1, 'blast'); T.mech.gather = true; }],
    // the hunter in the ring: the cold climbs him in three steps, then the shell
    ...(MECH_FAIL ? [] : [
      [10.6, T => { T.mech.coat = { lv: 1, shell: 0, pal: MG_ICE2 }; T.fx.frost(G.player.x, G.player.y, 40, { grow: 0.2, hold: 6 }); }],
      [11.1, T => { T.mech.coat.lv = 2; T.fx.spark({ x: G.player.x, y: G.player.y, u: 20 }, 6, 0.6); }],
      [11.6, T => { T.mech.coat.lv = 3; T.fx.spark({ x: G.player.x, y: G.player.y, u: 30 }, 6, 0.6); }],
      [12.0, T => { const p = G.player; T.mech.coat.shell = 0.01; T.mech.frozen = true; T.fx.erupt && T.fx.flash({ x: p.x, y: p.y, u: 20 }, 160, 0.8, 0.3); T.fx.nova(p.x, p.y, 4, 50, 0.3); T.fx.shatter({ x: p.x, y: p.y, u: 6 }, 8, 0.8); }],
    ]),
    // the blast
    [13.4, T => { const f = T.fx, M = T.mech; M.gather = false; f.nova(T.x, T.y, 10, 1000, 0.9); f.nova(T.x, T.y, 10, 700, 0.7, { w: 5 }); f.flash({ x: T.x, y: T.y, u: 40 }, 1000, 1, 0.9, 10);
      const p0 = G.player;
      for (let i = 0; i < 130; i++) { const a = rand(TAU), r = rand(70, 640); if (!MECH_FAIL && Math.hypot(T.x + Math.cos(a) * r - p0.x, T.y + Math.sin(a) * r - p0.y) < 46) continue; f.spike(T.x + Math.cos(a) * r, T.y + Math.sin(a) * r, { delay: r / 1500, strain: 0, grow: 0.08, h: rand(50, 120), w: rand(12, 20), lean: a, tilt: rand(0.2, 0.5), hold: 0.6 }); }
      if (!M.wallDown) mkWallBreak(T);
      if (M.coat) M.coat.crack = 0.4;
      if (MECH_FAIL) { const p = G.player; f.flash({ x: p.x, y: p.y, u: 20 }, 260, 1, 0.4, 8); f.shatter({ x: p.x, y: p.y, u: 30 }, 18, 1.3); f.spark({ x: p.x, y: p.y, u: 30 }, 14, 1.2); } }],
    ...(MECH_FAIL ? [] : [
      [13.8, T => { if (T.mech.coat) T.mech.coat.crack = 1; }],
      // he breaks out: the shell shatters, and the boss is spent
      [14.4, T => { const p = G.player, f = T.fx, M = T.mech; f.shatter({ x: p.x, y: p.y, u: 20 }, 22, 1.4, { big: 1.5 }); f.flash({ x: p.x, y: p.y, u: 20 }, 200, 1, 0.4, 4); f.nova(p.x, p.y, 4, 60, 0.35); M.coat = null; M.frozen = false; T.immune = false; M.field.fade = true; }],
    ]),
  ],
  tick(T, dt) {
    const M = T.mech; if (!M) return;
    mkTickCommon(T, M, dt);
    if (M.field && !M.field.fade) { M.fT += dt; M.field.r0 = Math.max(MK_RING, lerp(900, MK_RING, M.fT / 0.8)); }
    if (M.field && M.field.fade) M.field.a = Math.max(0, (M.field.a ?? 1) - dt * 0.4);
    if (M.coat && M.coat.shell > 0) M.coat.shell += dt * 2.5;
    if (M.clock) { const c = M.clock; if (!c.done) c.v = Math.max(0, 1 - (T.t - c.t0) / c.len); if (c.v <= 0) c.done = true; c.a = c.done ? c.a - dt * 2 : Math.min(1, c.a + dt * 4); c.flash = Math.max(0, (c.flash || 0) - dt * 3); if (c.a <= 0 && c.done) M.clock = null; }
    // the orbs go round clockwise (on screen), bobbing
    for (const q of M.orbs) if (!q.broken) { q.a0 += dt * 0.55; q.x = T.home.x + Math.cos(q.a0) * 230; q.y = T.home.y + Math.sin(q.a0) * 230; q.u = 40 + Math.sin(q.t * 2 + q.a0) * 5; if (q.hitT > 0) { q.x += Math.cos(q.hitA) * q.hitT * 40 + mkShake(q) / ART_S; q.y += Math.sin(q.hitA) * q.hitT * 30; } }
    { const p = G.player, key = p.lightPress || 0; if (key !== M.lastPress && G.simTime - key < 0.05) { M.lastPress = key; let best = null, bd = 130; for (const q of M.orbs) { const d = Math.hypot(q.x - p.x, q.y - p.y); if (!q.broken && d < bd) { bd = d; best = q; } } if (best) T.fx.after(0.1, () => { if (!best.broken) { best.hits = Math.min(4, (best.hits || 0) + 1); mkHitFX(T, best, p, false); } }); } }
    // the gathering: motes from all over the room drawn into the heart
    if (M.gather && (M.gm = (M.gm || 0) + dt) > 0.03) { M.gm = 0; const h = T.heart(), a = rand(TAU), r = rand(200, 520); T.fx.motes.push({ x: T.x + Math.cos(a) * r, y: T.y + Math.sin(a) * r * 0.9, u: rand(0, 60), to: { x: h.x, y: h.y, u: h.u }, vx: 0, vy: 0, vu: 0, t: 0, life: 0.5 }); }
  },
  script: MECH_FAIL2 ? [
    [0, 1.8, { stand: true, at: [0, 0] }],
    [1.8, 9.0, (T, p) => mkOrbChase(T, p)],
    [9.0, 13.4, { go: [-282, 48], near: 8, at: [0, 0] }],
    [13.4, 99, { stand: true }],
  ] : MECH_FAIL ? [
    [0, 1.8, { stand: true, at: [0, 0] }],
    [1.8, 9.2, (T, p) => mkOrbChase(T, p)],
    [9.2, 13.4, { go: [-120, 120], near: 10, at: [0, 0] }],
    [13.4, 99, { stand: true }],
  ] : [
    [0, 1.8, { stand: true, at: [0, 0] }],
    [1.8, 9.2, (T, p) => mkOrbChase(T, p)],
    [9.2, 10.6, { go: [-380, 60], near: 8 }],
    [10.6, 14.4, { stand: true }],
    [14.5, 15.3, { go: [-70, 60], near: 8, at: [0, 0] }],
    [15.3, 18, { go: [-70, 60], hit: 'light', every: 0.28, at: [0, 0] }],
  ],
};
// the hunter runs round with the orbs and slashes the next one in turn
function mkOrbChase(T, p) {
  const M = T.mech, q = M.orbs.find(o => !o.broken);
  if (!q) return { stand: true };
  const a = q.a0 + 0.3, spot = { x: T.home.x + Math.cos(a) * 200, y: T.home.y + Math.sin(a) * 200 };
  const d = Math.hypot(spot.x - p.x, spot.y - p.y);
  const dq = Math.hypot(q.x - p.x, q.y - p.y);
  return { go: spot, near: 10, at: q, hit: dq < 125 ? 'light' : null, every: 0.24 };
}
// the wall shatters in a wave all the way round, opening the way out onto the ice
function mkWallBreak(T) {
  if (T.mech.wallDown) return; T.mech.wallDown = true;
  const f = T.fx, M = T.mech; for (const { a, q } of M.wall) { const d = ((a - 2.6 + TAU * 2) % TAU) / TAU * 0.5; q.hold = Math.max(0, q.t - q.sd - q.grow) + d; f.after(d, () => { f.shatter({ x: q.x, y: q.y, u: 30 }, 6, 1.1, { big: 1.2 }); f.spark({ x: q.x, y: q.y, u: 30 }, 4, 0.8); }); }
  f.flash({ x: T.x, y: T.y, u: 20 }, 500, 0.8, 0.5, 5); f.nova(T.x, T.y, 20, MK_RING + 20, 0.5);
}
function mkOrbBreak(T, i) {
  const q = T.mech.orbs[i]; if (!q || q.broken) return;
  // (in the failed run he still breaks them: the failure is not getting into the ice)
  q.broken = true; q.life = q.t + 0.01;
  const f = T.fx; f.flash(q, 220, 1, 0.4, 4); f.nova(q.x, q.y, 4, 70, 0.4); f.shatter({ ...q }, 14, 1.2, { big: 1.3 }); f.spark(q, 12, 1);
}

// the orbs' clock: a small bar over the hunter's head that drains, with a pip per orb under it. Ice while there's
// time, warming to red near the end. It stops and fades when the last orb breaks.
function mkClockDraw(L, M) {
  const c = M.clock, p = G.player; if (!c || !p) return;
  const al = clamp(c.a, 0, 1); if (al <= 0) return;
  const [X, Y0] = mgScr(p.x, p.y, 70), Y = Y0 - 24, w = 52, h = 4, x0 = X - w / 2, f = Math.round(c.v * w);
  const low = c.v < 0.3 && M.orbs.some(o => !o.broken), pal = low ? [MK_HEART.ink, [70, 14, 18], [190, 44, 40], [255, 130, 104]] : [MK_HEART.ink, MG_ICE2.ice, MG_ICE2.frost, MG_ICE2.snow];
  const ink = mgI(pal[0], al);
  L.row(x0 - 1, Y - 1, w + 2, ink); L.row(x0 - 1, Y + h, w + 2, ink);
  for (let y = 0; y < h; y++) { L.dot(x0 - 1, Y + y, ink); L.dot(x0 + w, Y + y, ink); L.row(x0, Y + y, w, mgI(MK_HEART.deep, 0.75 * al)); }
  if (f > 0) { L.row(x0, Y, f, mgI(pal[3], al)); L.row(x0, Y + 1, f, mgI(pal[2], al)); L.row(x0, Y + 2, f, mgI(pal[2], al)); L.row(x0, Y + 3, f, mgI(pal[1], al)); }
  if (c.flash > 0) for (let y = 0; y < h; y++) L.row(x0, Y + y, w, mgI(MG_ICE2.snow, c.flash * al));
  // a pip per orb: lit while it still circles
  for (let i = 0; i < 5; i++) {
    const o = M.orbs[i], x = X - 16 + i * 8, lit = o && !o.broken, py = Y + h + 3;
    L.row(x - 1, py - 1, 4, ink); L.row(x - 1, py + 2, 4, ink); L.dot(x - 1, py, ink); L.dot(x - 1, py + 1, ink); L.dot(x + 2, py, ink); L.dot(x + 2, py + 1, ink);
    L.row(x, py, 2, mgI(lit ? MG_ICE2.snow : MK_HEART.deep, al)); L.row(x, py + 1, 2, mgI(lit ? MG_ICE2.light : MK_HEART.deep, al));
  }
}

// what a blow that lands on the heart or an orb looks like: it jolts away from the blade and shakes (no flashing),
// an impact star at the point of contact, sparks and ice flecks thrown off the far side
function mkHitFX(T, q, p, strong) {
  if (MECH_Q.has("hitlog")) console.error("HIT", T.t.toFixed(2), q.hits || 0, strong);
  const a = Math.atan2(q.y - p.y, q.x - p.x), f = T.fx, M = T.mech;
  q.hitT = strong ? 0.26 : 0.16; q.hitA = a;
  const at = { x: q.x - Math.cos(a) * 10, y: q.y - Math.sin(a) * 8, u: q.u };
  (M.stars = M.stars || []).push({ ...at, t: 0, big: strong ? 1.6 : 1 });
  f.spark(at, strong ? 16 : 7, strong ? 1.2 : 0.8);
  for (let i = 0; i < (strong ? 8 : 4); i++) f.shard({ x: q.x + Math.cos(a) * 6, y: q.y + Math.sin(a) * 5, u: q.u + rand(-4, 6) }, rand(2, 4), 0.9, MG_ICE1, a + rand(-0.8, 0.8));
  if (strong) f.nova(q.x, q.y, 4, 70, 0.35);
}
// a few art pixels of side-to-side shake that die away
function mkShake(q) { return q && q.hitT > 0 ? Math.round(Math.sin(q.hitT * 95) * q.hitT * 16) : 0; }
// the hunter's own impact star (his slash colours), four points, gone in a few frames
function mkStarDraw(L, st) {
  const [X, Y] = mgScr(st.x, st.y, st.u), k = st.t / 0.16, R = Math.round((5 + k * 6) * st.big), cols = STAR.map(h => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; });
  const a = 1 - k * k;
  for (const [dx, dy, len] of [[1, 0, R], [-1, 0, R], [0, 1, R * 0.7], [0, -1, R * 0.7]]) {
    for (let i = 0; i <= len; i++) { const w = Math.max(0, Math.round((1 - i / len) * 2)); for (let j = -w - 1; j <= w + 1; j++) { const x = X + dx * i + dy * j, y = Y + dy * i + dx * j; L.dot(x, y, mgI(Math.abs(j) > w ? cols[0] : Math.abs(j) === w && w > 0 ? cols[1] : i < len * 0.5 ? cols[3] : cols[2], a)); } }
  }
}
// cracks across an orb, one more per blow, from a point on the side it was struck
function mkOrbCracks(L, q) {
  const [X, Y] = mgScr(q.x, q.y, q.u), C = MG_ICE2;
  for (let n = 0; n < q.hits; n++) {
    let x = X + Math.cos(n * 2.3 + 0.4) * 2, y = Y + Math.sin(n * 2.3 + 0.4) * 2, a = n * 2.3 + 0.4;
    for (let s = 0; s < 4; s++) { const nx = x + Math.cos(a) * 3, ny = y + Math.sin(a) * 3; L.line(Math.round(x), Math.round(y), Math.round(nx), Math.round(ny), mgI(C.snow, 0.75)); x = nx; y = ny; a += (s % 2 ? 0.6 : -0.5); }
  }
}

// ================================================================ CHANNELING: the look of a boss building to something
// While a mechanic runs he is visibly gathering power, so the player feels the payoff coming: a rune circle written
// under him, crystal shards orbiting his body that multiply and climb faster, light drawn in from the whole hall to his
// heart, rings of cold closing in on him, and a halo round the heart that beats faster. It all builds from t0 to t1
// (the payoff) and is cut off the moment the player succeeds.
// where he gathers it: the heart on the opened body, the chest before he splits
function mkCore(T) { try { const h = T.heart(); if (h && isFinite(h.x)) return h; } catch (e) {} return { x: T.x, y: T.y, u: 110 }; }
const MK_CHAN = {
  ward: { t0: 1.0, t1: 14.6, stop: M => M.broken },
  heart: { t0: 1.9, t1: 17.3, stop: M => M.fall },
  shelter: { t0: 1.1, t1: 13.4 },
};
function mkChannel(name, spec) {
  const A = MG_ACTS[name], tick = A.tick;
  A.tick = function (T, dt) {
    tick.call(this, T, dt);
    const M = T.mech; if (!M) return;
    if (!M.chan && !M.chanDone && T.t >= spec.t0) {
      M.chan = { t0: spec.t0, t1: spec.t1, k: 0, shards: [], ring: 0, mote: 0 };
      M.chan.sig = T.fx.sigil(T.x, T.y, 30, 150, 1.4, spec.t1 - spec.t0, { spin: 0.25 });
      T.fx.nova(T.x, T.y, 10, 160, 0.5); T.fx.flash(mkCore(T), 220, 0.7, 0.3, 4);
    }
    const C = M.chan; if (!C) return;
    // succeeded, or the payoff has come: the gathered power lets go
    if ((spec.stop && spec.stop(M)) || T.t >= spec.t1) {
      if (C.sig) C.sig.end = Math.min(C.sig.end, C.sig.t + 0.2);
      for (const s of C.shards) T.fx.shatter({ x: T.x + Math.cos(s.a) * s.r, y: T.y + Math.sin(s.a) * s.r * 0.8, u: s.u }, 3, 0.9);
      M.chan = null; M.chanDone = true; return;
    }
    C.k = clamp((T.t - C.t0) / (C.t1 - C.t0), 0, 1);
    const k = C.k, f = T.fx, h = mkCore(T);
    if (C.sig) { C.sig.x = T.x; C.sig.y = T.y; }
    // shards: more of them, faster, higher as it builds
    const want = Math.round(4 + k * 14);
    while (C.shards.length < want) { C.shards.push({ a: rand(TAU), r: rand(60, 100), u: rand(50, 110), v: rand(0.7, 1.3), s: rand(0.8, 1.3), t: 0 }); f.spark({ x: T.x, y: T.y, u: 20 }, 2, 0.4); }
    for (const s of C.shards) { s.t += dt; s.a += dt * (0.8 + k * 2.4) * s.v; s.u += dt * (14 + k * 50) * s.v; if (s.u > 200 + k * 40) s.u = rand(40, 70); s.r = lerp(s.r, 70 - k * 18, dt * 0.5); }
    // light drawn in from all over the hall
    if ((C.mote -= dt) <= 0) { C.mote = lerp(0.1, 0.018, k); const a = rand(TAU), r = rand(180, 520); f.motes.push({ x: T.x + Math.cos(a) * r, y: T.y + Math.sin(a) * r * 0.9, u: rand(0, 50), to: { x: h.x, y: h.y, u: h.u }, vx: 0, vy: 0, vu: 0, t: 0, life: lerp(0.8, 0.45, k) }); }
    // rings of cold closing in on him, quicker and quicker
    if ((C.ring -= dt) <= 0) { C.ring = lerp(1.1, 0.3, k); f.ring(T.x, T.y, 300 - k * 60, 30, 0.7, 'blue'); }
    C.beat = (C.beat || 0) + dt * lerp(2.2, 9, k);
  };
}
for (const [n, s] of Object.entries(MK_CHAN)) mkChannel(n, s);
{
  const P = MgFx.prototype, ground = P.ground, over = P.over;
  const shardsDraw = (L, T, C, front) => {
    for (const s of C.shards) {
      const sn = Math.sin(s.a); if ((sn > 0) !== front) continue;
      const [X, Y] = mgScr(T.x + Math.cos(s.a) * s.r, T.y + sn * s.r * 0.8, s.u), I = MG_ICE2, hh = Math.round(6 * s.s + C.k * 3), fl = Math.cos(s.t * 6 + s.a * 3) > 0.6;
      const pts = [[X, Y - hh], [X + 3, Y], [X, Y + hh], [X - 3, Y]];
      L.poly(pts.map(([x, y]) => [x + (x - X) * 0.4, y + (y - Y) * 0.25]), mgI(I.ink, front ? 0.75 : 0.5));
      L.poly(pts, mgI(front ? I.frost : I.ice, front ? 1 : 0.75));
      L.line(X, Y - hh + 1, X, Y + hh - 2, mgI(fl ? I.snow : I.light, front ? 1 : 0.5));
    }
  };
  P.ground = function (g) {
    ground.call(this, g);
    const M = this.T && this.T.mech, C = M && M.chan; if (!C) return;
    const L = PixLayer.begin(g); shardsDraw(L, this.T, C, false); L.end();
  };
  P.over = function (g) {
    over.call(this, g);
    const M = this.T && this.T.mech, C = M && M.chan; if (!C) return;
    const T = this.T, L = PixLayer.begin(g), h = mkCore(T), [X, Y] = mgScr(h.x, h.y, h.u), b = 0.5 + 0.5 * Math.sin(C.beat), R = 8 + C.k * 14 + b * 3;
    // the halo round the heart, beating faster as it builds
    L.oval(X, Y, R, R, mgI(MG_ICE2.light, 0.25 * (0.5 + C.k)));
    L.oval(X, Y, R * 0.55, R * 0.55, mgI(MG_ICE2.snow, 0.25 + 0.25 * b * C.k));
    shardsDraw(L, T, C, true);
    L.end();
  };
}
