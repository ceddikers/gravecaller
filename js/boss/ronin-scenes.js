'use strict';
// The Ronin General's staged moments (the staging itself is sealed in docs/plan/SPOILERS-ronin-general.md): his
// entrance, the release at 60%, the last act at 15% and the ending. Also the painted world of his second form
// (RnDomain), which is the courtyard's own picture swapped pixel by pixel behind a front of wet ink.

// ---------------------------------------------------------------- the painted world
const RN_PAPER = ['#cfc8b8', '#ddd7c8', '#e8e3d6', '#f1ede3', '#f8f5ee'];
const RN_WASH = ['#c4c1bf', '#aeacad', '#97959a', '#7e7c84', '#64626c'];
const RnDomain = {
  now: null, on: 0, front: null, dom: null,
  reset() { this.front = null; this.on = 0; },
  // the domain's picture, the same size as the courtyard's: a paper sky with grey wash mountains bleeding in from the
  // edges, a paper floor, and swords planted all round its edge
  paint() {
    if (this.dom) return this.dom;
    const K = RnCourt.K, w = K.w, h = K.h, out = new Uint32Array(w * h), P = RN_PAPER.map(PK), Wc = RN_WASH.map(PK);
    const FW = Math.round(RN_COURT.W * ART_S), FH = Math.round(RN_COURT.H * TILT * ART_S);
    const noise = (x, y, s, k) => { const X = Math.floor(x / s), Y = Math.floor(y / s), u = smooth(x / s - X), v = smooth(y / s - Y); return lerp(lerp(hash2(X, Y, k), hash2(X + 1, Y, k), u), lerp(hash2(X, Y + 1, k), hash2(X + 1, Y + 1, k), u), v); };
    const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    const dith = (X, Y, f) => BAYER[(Y & 3) * 4 + (X & 3)] < Math.round(clamp(f, 0, 1) * 4) * 4;   // (in quarter steps)
    for (let Y = 0; Y < h; Y++) for (let X = 0; X < w; X++) {
      const x = X + K.ox, y = Y + K.oy, fib = hash2(X >> 2, Y, 3) > 0.94 ? -1 : 0;
      let c = P[3 + fib];
      const inFloor = x >= 0 && x < FW && y >= 0 && y < FH;
      if (inFloor) {
        // paper: a few faint washes, darker toward its edges
        const e = Math.min(x, FW - x, y * 1.6, (FH - y) * 1.6), cl = noise(x, y, 90, 7);
        let k = 3 + fib; if (cl > 0.7 && dith(X, Y, (cl - 0.7) * 5)) k = 2; if (e < 18 && dith(X, Y, 1 - e / 18)) k = Math.min(k, 1);
        c = P[k];
      } else {
        // the mountains: three layers, taller toward the sides, their feet lost in mist
        const base = y < 0 ? -8 : y > FH ? FH + 200 : y, side = clamp(Math.abs(x - FW / 2) / (FW / 2 + 260), 0, 1);
        for (let l = 0; l < 3; l++) {
          const H = (noise(x + l * 400, l, 120 - l * 26, 11 + l) * 0.8 + noise(x, l, 30, 21 + l) * 0.2) * (120 + side * 260) * (1 - l * 0.22);
          const top = base - H - (l === 0 ? 30 : 0);
          if (y > top) { const fall = (y - top) / Math.max(30, H); c = fall > 0.75 && !dith(X, Y, 1.4 - fall) ? P[4] : Wc[Math.min(4, l + (y - top < 3 ? 2 : fall > 0.4 ? 0 : 1))]; }
        }
        // the margins round the floor: a grey bleed from the edges inward
        if (y >= -8 && (x < 0 || x >= FW || y >= FH)) { const d = Math.max(-x, x - FW, y - FH, 0); if (d < 60 && dith(X, Y, 1 - d / 60)) c = P[2]; else if (d > 140 && dith(X, Y, (d - 140) / 160)) c = Wc[1]; }
        if (y < -8 && y > Y - K.h) { /* the sky stays paper */ }
      }
      out[Y * w + X] = c;
    }
    // the swords, planted round the floor's edge (drawn back to front)
    const put = (x, y, c) => { const X = Math.round(x - K.ox), Y = Math.round(y - K.oy); if (X >= 0 && Y >= 0 && X < w && Y < h) out[Y * w + X] = c; };
    const ink = INK_C, list = [];
    for (let x = 30; x < FW; x += 58) { list.push([x + hash2(x, 1, 5) * 16, 6]); list.push([x + hash2(x, 2, 5) * 16, FH - 4]); }
    for (let y = 40; y < FH; y += 44) { list.push([6, y]); list.push([FW - 6, y]); }
    list.sort((a, b) => a[1] - b[1]);
    for (const [bx, by] of list) {
      const s = hash2(Math.round(bx), Math.round(by), 9), H = 30 + s * 16, lean = (s - 0.5) * 0.3;
      // the blade from the floor up, its white edge on the light's side; then the guard, the wrapped grip, the pommel
      for (let j = 0; j < H; j++) { const x = bx + lean * j; put(x, by - j, ink[0]); put(x + 1, by - j, ink[1]); put(x - 1, by - j, j < H - 2 ? PK('#f4f0e8') : ink[0]); }
      const gx = bx + lean * H, gy = by - H;
      for (let i = -3; i <= 3; i++) { put(gx + i, gy, ink[0]); put(gx + i, gy - 1, ink[2]); }
      for (let j = 2; j < 12; j++) { const x = gx + lean * j; put(x, gy - j, ink[(j % 3) ? 1 : 3]); put(x + 1, gy - j, ink[0]); put(x - 1, gy - j, ink[0]); }
      put(gx + lean * 12, gy - 12, INK_V[1]); put(gx + lean * 12 + 1, gy - 12, INK_V[2]);
      // its shadow on the paper, a short grey bar
      for (let i = 1; i < 9; i++) put(bx + i, by + 1, Wc[2]);
    }
    return (this.dom = out);
  },
  // all at once
  set(on) {
    if (!RnCourt.K) return;
    RnCourt.px.set(on ? this.paint() : RnCourt.court); RnCourt.show();
    this.on = on ? 1 : 0; this.front = null;
    if (this.now) this.now.art = { ...RN_COURT_ART, ...(on ? RN_DOMAIN_ART : {}) };
  },
  // a front from (x, y) out over the whole picture: pixels it passes take `to`; at its edge a band of `band` (wet ink
  // as it comes, grey as it dries). in: from the edges inward instead
  spread(x, y, to, o = {}) {
    const K = RnCourt.K, w = K.w, h = K.h, n = w * h, STEP = 6, key = `${x},${y},${o.in ? 1 : 0}`;
    if (this.key !== key) {
      // each pixel's distance from (x, y) in the room, ragged, sorted into rings (a counting sort)
      const d = new Float32Array(n); let most = 0;
      for (let Y = 0; Y < h; Y++) for (let X = 0; X < w; X++) {
        const ax = X + K.ox, ay = Y + K.oy, wx = ax / ART_S, wy = ay / (TILT * ART_S);
        const v = Math.hypot(wx - x, (wy - y) * (ay < 0 ? 0.7 : 1)) + inoise2(5, X * 0.06, Y * 0.06) * 90 + ihash(X, Y, 2) * 14;
        d[Y * w + X] = v; if (v > most) most = v;
      }
      const nb = Math.ceil(most / STEP) + 1, count = new Uint32Array(nb + 1);
      for (let i = 0; i < n; i++) { const b = Math.floor((o.in ? most - d[i] : d[i]) / STEP); count[b + 1]++; }
      for (let b = 0; b < nb; b++) count[b + 1] += count[b];
      const order = new Uint32Array(n), fill = count.slice();
      for (let i = 0; i < n; i++) { const b = Math.floor((o.in ? most - d[i] : d[i]) / STEP); order[fill[b]++] = i; }
      Object.assign(this, { key, order, start: count, nb, STEP });
    }
    this.front = { to, r: o.r0 || 0, done: 0, edge: 0, speed: o.speed || 700, band: o.band || INK_C[0], bandW: o.bandW || 40, acc: 0, flake: o.flake };
  },
  update(dt) {
    const F = this.front; if (!F) return;
    F.r += F.speed * dt; F.acc += dt;
    if (F.acc < 1 / 30) return;
    F.acc = 0;
    const { order, start, nb, STEP } = this, px = RnCourt.px;
    const upto = b => start[Math.min(nb, Math.max(0, b))];
    const inked = upto(Math.floor(F.r / STEP)), dry = upto(Math.floor((F.r - F.bandW) / STEP));
    for (let i = F.edge; i < inked; i++) px[order[i]] = F.band;
    for (let i = F.done; i < dry; i++) px[order[i]] = F.to[order[i]];
    F.edge = Math.max(F.edge, inked); F.done = Math.max(F.done, dry);
    RnCourt.show();
    if (F.done >= order.length) this.front = null;
  },
};
// the domain is lit flat and pale, like paper
const RN_DOMAIN_ART = { amb: [1, 0.99, 0.97], light: [236, 232, 224], lens: { bloom: 0.1, vig: 0.28, sat: 0.9 } };

// ---------------------------------------------------------------- marks on the court's own picture
Object.assign(RnCourt, {
  // the scroll's paper, in art pixels of the floor plane
  get scroll() { const FW = Math.round(RN_COURT.W * ART_S); return { x0: Math.round(FW / 2 - 92) + 4, x1: Math.round(FW / 2 + 92) - 4, y0: -186, y1: -60 }; },
  // his one line across the scroll, written in from the left to f (0..1); written into both pictures, so it stays
  line(f) {
    const S = this.scroll, y = S.y0 + 40, x0 = S.x0 + 22, x1 = S.x1 - 22, to = Math.round(lerp(x0, x1, f));
    for (let x = x0; x <= to; x++) {
      const k = (x - x0) / (x1 - x0), w = k < 0.06 ? 4 + (0.06 - k) * 40 : k > 0.9 ? Math.max(1, 3 - (k - 0.9) * 22) : 3 + Math.sin(k * 9) * 0.5, wob = Math.sin(k * 5) * 1.2;
      for (let j = -Math.ceil(w); j <= Math.ceil(w); j++) {
        if (Math.abs(j) > w || (k > 0.55 && ihash(x, j, 7) < (k - 0.55) * 0.9 && Math.abs(j) > 0)) continue;
        const c = INK_C[Math.abs(j) > w - 1 ? 1 : 0];
        this.both(x, y + j + wob, c);
      }
    }
  },
  // the tear down the middle of the scroll, top to bottom as far as f, its two halves curling apart
  tear(f) {
    const S = this.scroll, cx = (S.x0 + S.x1) / 2, to = lerp(S.y0 - 4, S.y1 + 8, f);
    for (let y = S.y0 - 4; y <= to; y++) {
      const j = Math.sin(y * 0.4) * 2 + (ihash(0, y, 3) - 0.5) * 3, gap = 1 + (y - S.y0) * 0.02;
      for (let x = Math.floor(cx + j - gap); x <= Math.ceil(cx + j + gap); x++) this.both(x, y, PK('#1a1612'));
      this.both(Math.round(cx + j - gap - 1), y, PK('#f8f4ea')); this.both(Math.round(cx + j + gap + 1), y, PK('#f8f4ea'));
    }
  },
  // his seal, square and upright, at (x, y) in art pixels: cracked through when it's broken
  sealUp(x, y, n, seed, cracked, into = 'both') {
    const G = inkGlyph(seed, n);
    for (let gy = 0; gy < n; gy++) for (let gx = 0; gx < n; gx++) {
      if (!G[gy * n + gx]) continue;
      const rim = gx === 0 || gx === n - 1 || gy === 0 || gy === n - 1;
      if (cracked && Math.abs(gx - n / 2 - (gy - n / 2) * 0.35 - Math.sin(gy * 0.7) * 1.5) < 0.9) continue;
      const c = INK_V[rim ? 3 : 1];
      if (into === 'both') this.both(x - n / 2 + gx, y - n / 2 + gy, c); else this.dot(x - n / 2 + gx, y - n / 2 + gy, c);
    }
  },
  // into the court's picture as it is now, and into the ones kept for swapping back to
  both(x, y, c) {
    const [X, Y] = this.at(x, y), { w, h } = this.K; if (X < 0 || Y < 0 || X >= w || Y >= h) return;
    const i = Y * w + X; this.px[i] = c; this.court[i] = c;
  },
  // the hat on the gravel, where he was (the ending)
  hat(wx, wy) {
    const [cx, cy] = rnArt(wx, wy), S = ['#140e08', '#261a10', '#3a2a18', '#4e3a22', '#62492c'].map(PK);
    for (let y = -7; y <= 4; y++) for (let x = -14; x <= 14; x++) {
      const e = (x / 14) ** 2 + ((y + 1) / 5) ** 2; if (e > 1) continue;
      const ring = Math.round(Math.hypot(x, (y + 1) * 2.6)) % 3 === 0;
      this.dot(cx + x, cy + y, S[e > 0.8 ? 0 : y < -2 ? (ring ? 3 : 4) : ring ? 1 : 2]);
    }
    this.show();
  },
});

// ---------------------------------------------------------------- the scenes' own poses
{
  const SEIZA = { ...RN_IDLE, stand: [[-1, 5], [1, -5]], crouch: 24, lean: 0.12, head: -0.08, turn: 0, twist: 0, hR: { f: 12, s: 9, u: -14 }, hL: { f: 12, s: -9, u: -14 }, wy: 1.5708, wp: 0 };
  const WRITE = { ...RN_IDLE, crouch: 2, lean: -0.04, twist: 0.2, head: 0.18, hR: { f: 26, s: -14, u: 26 }, hL: { f: 2, s: -14, u: -6 }, wy: -0.1, wp: 0.5 };
  const PLANT = { ...RN_IDLE, crouch: 2.4, lean: 0.06, head: 0.06, twist: 0, hR: { f: 12, s: 2, u: 4 }, hL: { f: 12, s: -2, u: 6 }, wy: 0, wp: -1.48 };
  const IAI2 = { ...RN_IAI, hR: { f: 9, s: -7, u: -12 }, hL: { f: 3, s: -13, u: -14 } };
  const KNEEL2 = { ...SEIZA, head: -0.42, lean: 0.24 };
  Object.assign(RN_ACTS, {
    // the entrance: knelt before the scroll, the sword across his knees
    seiza: { form: 1, loop: 6, breathe: 0.5, keys: [{ t: 0, p: { ...SEIZA } }, { t: 3, p: { ...SEIZA, head: -0.04 } }, { t: 6, p: { ...SEIZA } }] },
    // he rises and writes his one line at arm's length, left to right, then lowers the sword
    write: { form: 1, dur: 4.2, breathe: 0.3, keys: [
      { t: 0, p: { ...SEIZA } }, { t: 0.9, p: { ...RN_IDLE, crouch: 4 } }, { t: 1.5, p: { ...WRITE } },
      { t: 2.6, p: { ...WRITE, twist: -0.2, hR: { f: 26, s: 14, u: 26 } } }, { t: 3.1, p: { ...WRITE, twist: -0.2, hR: { f: 24, s: 16, u: 20 }, wp: 0.3 } }, { t: 4.2, p: { ...RN_IDLE } }] },
    // the release: the bound sword planted point down in the middle of the court, his hands on its end
    relPlant: { form: 1, dur: 30, breathe: 0.3, keys: [{ t: 0, p: { ...RN_IDLE } }, { t: 0.45, p: { ...PLANT, crouch: 5, lean: 0.14 } }, { t: 0.7, p: { ...PLANT } }, { t: 30, p: { ...PLANT } }] },
    // the binding pulled off: his left hand drawn up along the sword and out, the cloth unwinding behind it
    unbind: { form: 1, dur: 30, breathe: 0.3, keys: [{ t: 0, p: { ...PLANT } }, { t: 0.4, p: { ...PLANT, hL: { f: 14, s: -2, u: 14 } } }, { t: 1.2, p: { ...PLANT, twist: 0.3, turn: -0.2, hL: { f: 10, s: -20, u: 34 } } }, { t: 30, p: { ...PLANT, twist: 0.3, hL: { f: 6, s: -22, u: 30 } } }] },
    // the release's painting: the bare blade dipped in the pool at his feet, one low turn dragging its point round him
    // on the floor (an ink circle), then ripped up over his head, flinging the ink at the sky, and lowered in a slow arc
    // into the release pose
    enso: { form: 2, dur: 30, breathe: 0.1, keys: [
      { t: 0, p: { ...RN_IDLE2, crouch: 3 } },
      { t: 0.35, p: { ...RN_IDLE2, crouch: 8, lean: 0.32, head: -0.2, twist: 0.4, hR: { f: 16, s: 14, u: -16 }, hL: { f: 10, s: -8, u: -10 }, wy: 0.8, wp: -1.2 } },
      { t: 0.6, p: { ...RN_IDLE2, crouch: 9, lean: 0.3, head: -0.14, twist: 0.5, hR: { f: 12, s: 24, u: -14 }, hL: { f: 6, s: -12, u: -6 }, wy: 1.3, wp: -0.75, spin: 0, gu: 60 } },
      { t: 1.2, p: { spin: 3.14, twist: 0.46, gx: -60 } },
      { t: 1.8, p: { spin: 6.28, twist: 0.5, crouch: 9.4, gx: 0 } },
      { t: 2.05, p: { crouch: 1, lean: -0.14, head: 0.26, twist: -0.4, spin: 6.58, hR: { f: 10, s: -2, u: 36 }, hL: { f: 4, s: -14, u: 6 }, wy: -0.4, wp: 1.4, gu: 240 } },
      { t: 2.45, p: { crouch: 2, lean: -0.1, head: 0.2, spin: 6.58, hR: { f: 12, s: 2, u: 34 }, wy: -0.3, wp: 1.25, gu: 160 } },
      { t: 3.6, p: { ...RN_BANKAI, spin: 6.28, hot: 0.8, gx: -160, gu: 260 } },
      { t: 30, p: { ...RN_BANKAI, spin: 6.28, hot: 1 } }] },
    // the death poem: writing on the floor, the blade's point low and moving
    poem: { form: 2, loop: 2.4, breathe: 0.3, keys: [{ t: 0, p: { ...RN_IDLE2, crouch: 4 } }, { t: 0.8, p: { ...RN_IDLE2, crouch: 6, lean: 0.2, hR: { f: 20, s: 10, u: -16 }, wy: 0.9, wp: -1.0 } },
      { t: 1.6, p: { ...RN_IDLE2, crouch: 6, lean: 0.2, twist: -0.3, hR: { f: 20, s: -6, u: -16 }, wy: 0.2, wp: -1.0 } }, { t: 2.4, p: { ...RN_IDLE2, crouch: 4 } }] },
    // the duel: form 1's iai stance, with the bare blade
    iai2: { form: 2, loop: 4, breathe: 0.1, keys: [{ t: 0, p: { ...IAI2 } }, { t: 4, p: { ...IAI2 } }] },
    // the one cut, past the hunter: rnDuel places him
    duel: { form: 2, dur: 1.6, breathe: 0, keys: [{ t: 0, p: { ...IAI2 } }, { t: 0.12, p: { ...RN_IDLE2, crouch: 7, lean: 0.3, twist: -0.5, hR: { f: 26, s: 20, u: 6 }, wy: 1.4, wp: 0.05 } }, { t: 1.6, p: { ...RN_IDLE2, crouch: 7, lean: 0.3, twist: -0.5, hR: { f: 26, s: 20, u: 6 }, wy: 1.4, wp: 0.05 } }],
      at(T, t) { const D = T.duelPath; if (!D) return null; const k = ease5(clamp(t / 0.14, 0, 1)); return { x: lerp(D.a.x, D.b.x, k), y: lerp(D.a.y, D.b.y, k), ang: D.ang }; } },
    // the ending: knelt, the sword across his knees, his head bowed
    kneelEnd: { form: 2, dur: 30, breathe: 0.2, keys: [{ t: 0, p: { ...RN_IDLE2, crouch: 7, lean: 0.3, twist: -0.5, hR: { f: 26, s: 20, u: 6 }, wy: 1.4, wp: 0.05 } }, { t: 1.4, p: { ...RN_IDLE2, crouch: 6 } }, { t: 2.6, p: { ...KNEEL2 } }, { t: 30, p: { ...KNEEL2 } }] },
  });
}

// ---------------------------------------------------------------- the entrance
Object.assign(RoninGeneral.prototype, {
  updateIntro(dt) {
    const B = this.body, P = G.player, f = B.fx;
    if (this.once('setup')) { if (!G.lab) Sfx.intensity(false); this.play('seiza', -Math.PI / 2); this.nameAt = 99; this.songNow = null; }
    if (G.lab) { this.nameAt = 0; this.songNow = undefined; this.endMove(); this.gapT = 0.4; return; }
    // he kneels before the blank scroll, his back to the gate, until the hunter comes in
    if (!this.did.seen) { if (dist(P, B) < 760 || this.t > 9) { this.did.seen = true; this.seenAt = this.t; Stage.letterbox(true); } return; }
    const k = this.t - this.seenAt;
    if (k > 0.8 && this.once('rise')) { this.play('write', -Math.PI / 2); Sfx.play('rnBind'); }
    // the brush wet in the dish beside him; then the line, left to right
    if (k > 1.2 && k < 2.4) { if ((this.dripT = (this.dripT || 0) + dt) > 0.1) { this.dripT = 0; const p = B.tip(); f.drops.push({ x: p.x, y: p.y, u: p.u, vx: 0, vy: 0, vu: 0, t: 0, r: 1.2 }); } }
    if (k > 2.3 && k < 3.4) { RnCourt.line(clamp((k - 2.3) / 1.0, 0, 1)); RnCourt.show(); if (this.once('stroke')) Sfx.play('rnStroke'); }
    // one drop runs down the paper and falls to the gravel with a tap: the first beat of his music
    if (k > 3.6 && this.once('drop')) { f.drops.push({ x: 800, y: -150, u: 0, vx: 0, vy: 210, vu: 0, t: 0, r: 2 }); }
    if (k > 4.3 && this.once('tap')) { Sfx.play('rnDrip'); f.wash(800, 30, 8 * AU, { life: 3, grow: 5 }); this.nameAt = this.t; this.songNow = undefined; Sfx.intensity(true); }
    // he turns: under the brim, only shadow
    if (k > 4.6 && this.once('turn')) { B.dir = angTo(B, P); this.play('rest', B.dir); }
    if (k < 6.0) return;
    Stage.letterbox(false);
    this.endMove(); this.gapT = 0.4;
  },
});

// ---------------------------------------------------------------- the release (60%)
Object.assign(RoninGeneral.prototype, {
  release() {
    const B = this.body;
    this.queue = []; this.move = null; this.check = null; B.fx.disarm(); B.copies = [];
    this.relMid = { x: 800, y: 700 }; this.relT0 = null; this.songNow = null;
    Stage.letterbox(true);
    this.play('walk1', angTo(B, this.relMid));
    this.go('release');
  },
  updateRelease(dt) {
    const B = this.body, f = B.fx, P = G.player;
    // he backs into the middle of the court
    if (this.relT0 === null) {
      const q = this.relMid, d = dist(B, q), a = angTo(B, q), step = Math.min(d, 170 * dt), w = B.wTo || { x: B.x, y: B.y };
      if (d > 8 && this.t < 5) { B.wTo = { x: w.x + Math.cos(a) * step, y: w.y + Math.sin(a) * step, ang: angTo(B, P) }; return; }
      B.wTo = null; this.relT0 = this.t; B.dir = angTo(B, P); this.play('relPlant', B.dir);
    }
    const k = this.t - this.relT0;
    if (k > 0.45 && this.once('plant')) { Sfx.play('rnPlant'); Cam.shake(4, 0.25); f.wash(B.x + Math.cos(B.dir) * 12, B.y + Math.sin(B.dir) * 12, 20 * AU, { life: 6, grow: 6 }); }
    // the scroll tears down the middle, through his line
    if (k > 0.9 && k < 1.6) { RnCourt.tear(clamp((k - 0.9) / 0.6, 0, 1)); RnCourt.show(); if (this.once('tear')) { Sfx.play('rnTear'); for (let i = 0; i < 10; i++) f.scrap({ x: 800 + rand(-20, 20), y: -100 + rand(-60, 60), u: 0 }, 1, 0.8); } }
    // the binding pulled off in one long unwinding: the cloth spirals off the blade and blows away
    if (k > 1.8 && this.once('unbind')) { this.play('unbind', B.dir); Sfx.play('rnUnbind'); }
    if (k > 2.0 && k < 3.2 && (this.clothT = (this.clothT || 0) + dt) > 0.03) {
      this.clothT = 0; const u = (k - 2.0) / 1.2, p = B.along(RN_SEALED * (1 - u)), a = k * 14;
      B.fx.scraps.push({ x: p.x + Math.cos(a) * 5, y: p.y + Math.sin(a) * 5, u: p.u, vx: -Math.cos(B.dir) * 60 + rand(-20, 20) + 90, vy: -Math.sin(B.dir) * 60 + rand(-20, 20), vu: rand(20, 60), t: 0, life: rand(1.4, 2.2), spin: rand(TAU), rate: rand(4, 9), red: false });
    }
    // he dissolves into ink and is re-formed in the black coat; the ink runs out from the bare blade over everything
    if (k > 3.0 && k < 3.6 && (this.wispT = (this.wispT || 0) + dt) > 0.04) { this.wispT = 0; const J = this.rig.J; for (const q of [J.head, J.chest, J.O, J.aR[2], J.aL[2]]) if (q) f.wisp(q, 2); }
    if (k > 3.4 && this.once('form2')) { this.play('enso', B.dir); Sfx.play('rnRing'); this.ensoPts = []; }
    // the circle: his point dragged round him on the floor in one turn, laid as one brush stroke (heavy where it lands,
    // thinning, lifting off dry just short of closing), timed to arrive where his point is
    if (k > 3.98 && this.once('e0')) { const p = B.tip(); this.ensoA = Math.atan2(p.y - B.y, p.x - B.x); this.ensoR = Math.hypot(p.x - B.x, p.y - B.y); Sfx.play('rnBrush'); }
    if (k > 4.06 && this.once('e1')) {
      const p = B.tip(), da = Math.atan2(p.y - B.y, p.x - B.x) - this.ensoA, sg = Math.sin(da) >= 0 ? 1 : -1, R = clamp(this.ensoR, 60, 140), pts = [], times = [], n = 64, span = TAU * 0.93;
      for (let i = 0; i <= n; i++) { const u = i / n, a = this.ensoA + sg * span * u, r = R * (1 + 0.04 * Math.sin(u * 7.3)); pts.push({ x: B.x + Math.cos(a) * r, y: B.y + Math.sin(a) * r, u: 0 }); times.push(u * 1.18); }
      f.stroke(pts, { w: 15, times, hold: 4.2, dry: 1.6, wait: -0.08 });
      this.ensoPts = pts; this.ensoSg = sg;
    }
    // drops thrown off the point as it goes round
    if (k > 4.06 && k < 5.2 && (this.ensoT = (this.ensoT || 0) + dt) > 0.06) { this.ensoT = 0; const p = B.tip(); f.drops.push({ x: p.x, y: p.y, u: 4, vx: (p.x - B.x) * 1.6 + rand(-20, 20), vy: (p.y - B.y) * 1.6 + rand(-20, 20), vu: rand(40, 110), t: 0, r: rand(1.2, 2.2) }); }
    // the circle closes and he rips the blade up: the ink flung at the sky, and the painted world runs out from the circle
    if (k > 5.45 && this.once('fling')) {
      const p = B.tip(), q = this.ensoPts, R = q.length ? q.reduce((a, e) => a + Math.hypot(e.x - B.x, e.y - B.y), 0) / q.length : 90;
      Sfx.play('rnSurge'); Sfx.play('rnSplash'); Cam.shake(8, 0.4);
      for (let i = 0; i < 40; i++) f.drops.push({ x: p.x, y: p.y, u: Math.max(20, p.u), vx: rand(-260, 260), vy: rand(-620, -260), vu: rand(320, 620), t: 0, r: rand(1.4, 2.6) });
      f.splash({ x: B.x, y: B.y, u: 6 }, 14, -Math.PI / 2, 2.4, 1);
      RnDomain.spread(B.x, B.y, RnDomain.paint(), { speed: 760, bandW: 50, r0: Math.max(40, R - 20) });
      if (G.room) G.room.art = { ...RN_COURT_ART, ...RN_DOMAIN_ART };
    }
    if (k > 5.45 && k < 8.4 && (this.pourT = (this.pourT || 0) + dt) > 0.05) { this.pourT = 0; const p = B.along(rand(20, RN_BLADE - 2)); f.drops.push({ x: p.x, y: p.y, u: p.u, vx: rand(-10, 10), vy: rand(-10, 10), vu: 0, t: 0, r: rand(1.2, 2) }); }
    // the held beat: the pose, and silence for one breath
    if (k > 8.4 && this.once('hush')) { RnDomain.set(true); G.room.art = { ...RN_COURT_ART, ...RN_DOMAIN_ART }; this.play('bankai', B.dir); }
    // the seal stamps on the paper sky behind him, huge, in vermilion
    if (k > 9.4 && this.once('seal')) { RnCourt.sealUp(Math.round(RN_COURT.W * ART_S / 2), -160, 44, 9001, false, 'dot'); RnCourt.show(); Sfx.play('rnSeal'); Sfx.play('rnClack'); Cam.shake(6, 0.3); }
    // the ink off the blade flies out in one ring across the floor (it throws you back; it doesn't hurt), and his music
    if (k > 9.6 && this.once('ring')) {
      for (let i = 0; i < 36; i++) { const a = i / 36 * TAU; f.drops.push({ x: B.x, y: B.y, u: 30, vx: Math.cos(a) * 520, vy: Math.sin(a) * 520, vu: 120, t: 0, r: 2 }); }
      const a = angTo(B, P), q = clamp(1 - dist(B, P) / 700, 0.2, 1); P.kx = Math.cos(a) * 900 * q; P.ky = Math.sin(a) * 900 * q;
      Cam.shake(10, 0.5); Sfx.play('rnTaiko');
      this.songNow = undefined; this.act = 2; this.enrage = Math.floor(this.enrage / 2); this.setIdx = 0;
    }
    if (k < 10.4) return;
    Stage.letterbox(false);
    this.stance = null; this.inStance = 0;
    this.endMove(); this.gapT = 0.3;
  },
});

// ---------------------------------------------------------------- the last act (15%): the death poem, then the duel
const RN_POEM = { line: 2.5, first: 0.8, fill: 1.9, w: 96, duel: 3.2, early: 0.6, hit: { share: 0.75, shove: 800, sure: true }, tries: 3 };
Object.assign(RoninGeneral.prototype, {
  deathPoem() {
    const B = this.body;
    this.queue = []; this.move = null; this.check = null; B.fx.disarm(); B.copies = [];
    this.lastDone = true; this.poemT0 = null; this.duelOpen = false; this.duelBlue = false; this.tries = this.tries || 0;
    this.songNow = 'boss-ronin-3';
    this.play('walk2', angTo(B, { x: 800, y: 700 }));
    this.go('last');
  },
  updateLast(dt) {
    const B = this.body, f = B.fx, P = G.player;
    if (this.poemT0 === null) {
      const q = { x: 800, y: 700 }, d = dist(B, q), a = angTo(B, q), step = Math.min(d, 170 * dt), w = B.wTo || { x: B.x, y: B.y };
      if (d > 8 && this.t < 5) { B.wTo = { x: w.x + Math.cos(a) * step, y: w.y + Math.sin(a) * step, ang: a }; return; }
      B.wTo = null; this.poemT0 = this.t; this.play('poem', angTo(B, P));
      // (a retry skips the lines: straight to the duel)
      if (this.tries > 0) this.poemT0 -= RN_POEM.first + 4 * RN_POEM.line;
    }
    const k = this.t - this.poemT0;
    // four lines across the floor, each with a spirit running in it: tiger, crane, serpent, dragon
    for (let i = 0; i < 4; i++) if (k > RN_POEM.first + i * RN_POEM.line && this.once('line' + i)) rnPoemLine(this, i);
    const duelAt = RN_POEM.first + 4 * RN_POEM.line + 0.4;
    if (k < duelAt) return;
    // the fifth line he writes at the hunter: the iai stance, the world quiet, the blue filling under the hunter once
    if (this.once('duel')) {
      this.play('iai2', angTo(B, P)); this.songNow = null; Sfx.play('rnHush');
      this.duelOpen = true; this.duelAt = this.t + RN_POEM.duel; this.duelSpot = { x: P.x, y: P.y };
      f.warn(rnCircle(this.duelSpot, 70), RN_POEM.duel, { col: 'blue', blow: false });
    }
    if (this.duelDone) { this.updateDuelEnd(dt); return; }
    B.dir = turnToward(B.dir, angTo(B, P), 1.2 * dt);
    this.duelBlue = this.t > this.duelAt - RN_POEM.early && this.t < this.duelAt + COUNTER_LATE;
    // the cut: countered (judged as the counter started) or not
    const won = P.ctrOf === this && P.ctrAt > this.duelAt - RN_POEM.early - 0.05;
    if (won || this.t >= this.duelAt + COUNTER_LATE) this.duelCut(won);
  },
  // a counter landing on him in the duel's window wins it too
  duelHit(dmg, src, opts = {}) {
    if (this.duelBlue && src === G.player && opts.counter && !this.duelDone) this.duelCut(true);
    return null;
  },
  duelCut(won) {
    const B = this.body, P = G.player, f = B.fx;
    this.duelBlue = false; this.duelDone = true; this.duelWon = won; this.duelEndT = this.t;
    f.disarm();
    // both pass each other in one cut: he ends past the hunter
    const a = angTo(B, P), past = { x: P.x + Math.cos(a) * 140, y: P.y + Math.sin(a) * 140 }; keepInRoom(past, 40);
    B.duelPath = { a: { x: B.x, y: B.y }, b: past, ang: a };
    this.play('duel', a);
    const line = rnLine({ x: B.x, y: B.y }, past, 12, 60);
    f.stroke(line, { air: true, w: 7, write: 0.12, hold: won ? 4 : 0.6, dry: 1.4, verm: 1 });
    Sfx.play('rnDraw'); Cam.shake(won ? 8 : 12, 0.4);
    if (won) {
      G.run.counters = (G.run.counters || 0) + 1; Sfx.play('counter'); feel(6, this); P.gainAuth(AUTH.counter);
      G.slowT = 0.9;
      RnCourt.sealUp(Math.round(RN_COURT.W * ART_S / 2), -160, 44, 9001, true, 'dot'); RnCourt.show();
    } else {
      this.tries++;
      RN_BLOWS.duel = { ...RN_POEM.hit, share: this.tries >= RN_POEM.tries || isRed() ? 2 : RN_POEM.hit.share };
      P.iframes = 0; P.dashI = 0;
      f.after(0.1, () => this.strike('duel', [rnCircle({ x: P.x, y: P.y }, 400)], new Set(), B, 'red'));
    }
  },
  updateDuelEnd(dt) {
    const k = this.t - this.duelEndT;
    if (this.duelWon) { if (k > 1.6) { this.finished = true; this.hp = 1; this.hurt(1); } return; }
    // missed: a short pause, then the duel again (the lines aren't written twice)
    if (k > 2.4 && !G.player.dead) { this.duelDone = false; this.did = {}; this.deathPoem(); }
  },
});
// one line of the poem: a long lane of wet ink through where the hunter stands, a spirit running inside it
function rnPoemLine(b, i) {
  const B = b.body, f = B.fx, P = G.player, kind = ['tiger', 'crane', 'serpent', 'dragon'][i];
  const ang = angTo(B, P) + (i % 2 ? 1 : -1) * 0.5 + Math.PI / 2 * (i === 2 ? 1 : 0), c = Math.cos(ang), s = Math.sin(ang);
  // the line runs across the room through the hunter, from wall to wall
  const L = 1300, a = { x: P.x - c * L / 2, y: P.y - s * L / 2 }, e = { x: P.x + c * L / 2, y: P.y + s * L / 2 };
  const fill = RN_POEM.fill, run = fill - 0.1;
  f.warn(rnLane(a.x, a.y, ang, L, RN_POEM.w), fill, { blow: 'poem' });
  const pts = rnLine(a, e, 24), times = pts.map((_, j) => j / 24 * run);
  f.stroke(pts, { w: kind === 'dragon' ? 14 : 11, times, hold: 0.8, dry: 1, rest: 2, verm: kind === 'dragon' ? 1 : 0 });
  Sfx.play('rnStroke');
  if (kind === 'tiger') { f.beast({ x: a.x, y: a.y, u: 0, a: ang, form: 0.3, run: run - 0.4, sp: L / run, gather: 0.05, leap: 0.3, high: 30, to: e, scale: 1.8 }); Sfx.play('rnTiger'); }
  else if (kind === 'crane') { f.spirit(new RnCraneSpirit({ from: { ...a, u: 30 }, spot: e, a: ang, hit: run, climb: run * 0.5, high: 60, seed: 3 })); Sfx.play('rnCrane'); }
  else {
    const k = kind === 'dragon' ? 2.4 : 1.6;
    f.spirit(new (kind === 'dragon' ? RnDragonSpirit : RnSerpentSpirit)({ from: a, dir: ang, k, path(sp, t) { if (t > run) return null; const q = clamp(t / run, 0, 1); return { x: lerp(a.x, e.x, q) + Math.sin(t * 8) * 18 * -s, y: lerp(a.y, e.y, q) + Math.sin(t * 8) * 18 * c, tongue: Math.sin(t * 14) > 0.4 ? 1 : 0, jaw: kind === 'dragon' ? 0.6 : 0 }; },
      onPop: S => rnBurst(f, { x: S.hx, y: S.hy }, 1.2) }));
    Sfx.play(kind === 'dragon' ? 'rnDragon' : 'rnSerpent');
  }
}
RN_BLOWS.poem = { dmg: 36, shove: 640 };

// ---------------------------------------------------------------- the ending
Object.assign(RoninGeneral.prototype, {
  die() {
    if (this.state === 'dying' || this.state === 'corpse') return;
    this.hp = 0; this.check = null; this.queue = []; this.move = null;
    G.lockInput = true; Stage.letterbox(true);
    feel(6, this); Sfx.intensity(false); this.songNow = null;
    this.body.fx.disarm(); this.body.copies = [];
    G.hazards = []; G.projectiles = G.projectiles.filter(q => q.team !== 'foe');
    this.body.rate = 1;
    this.go('dying');
  },
  updateDying(dt) {
    const B = this.body, f = B.fx;
    // his blade cracks along its white edge
    if (this.t > 0.6 && this.once('crack')) { Sfx.play('rnCrack'); for (let i = 0; i < 6; i++) { const p = B.along(rand(20, RN_BLADE)); f.splash(p, 2, rand(TAU), 1, 0.4); } }
    // he kneels, the sword across his knees, and bows his head
    if (this.t > 1.4 && this.once('kneel')) this.play('kneelEnd', B.dir);
    // the painted world dries from the edges inward
    if (this.t > 3.2 && this.once('dry')) { if (RnDomain.on) RnDomain.spread(B.x, B.y, RnCourt.court, { in: true, speed: 520, band: INK_C[5], bandW: 34 }); Sfx.play('rnDry'); }
    // last of all he dries too: grey, then flakes on the wind, in steps; only the hat is left
    if (this.t > 6.5) {
      const k = clamp((this.t - 6.5) / 2.4, 0, 1);
      this.dryK = k; B.alpha = 1 - Math.floor(k * 4) / 4;
      if ((this.flakeT = (this.flakeT || 0) + dt) > 0.05 && k < 1) { this.flakeT = 0; const J = this.rig.J, q = pick([J.head, J.chest, J.O, J.aR[1], J.aL[1]].filter(Boolean)); f.scraps.push({ x: q.x, y: q.y, u: q.u, vx: rand(40, 110), vy: rand(-30, 10), vu: rand(10, 50), t: 0, life: rand(1, 1.8), spin: rand(TAU), rate: rand(6, 12), red: false, ink: true }); }
    }
    if (this.t > 9.0 && this.once('hat')) { RnCourt.hat(B.x, B.y); RnCourt.sealUp(Math.round(RN_COURT.W * ART_S / 2) + 30, -186 + 40 + 16, 12, 77, false); RnCourt.show(); }
    if (this.t < 10.5) return;
    this.state = 'corpse'; this.r = 0;
    Stage.letterbox(false);
    onBossDead();
  },
});
// he dries to grey as he goes (the ending)
{
  const draw = RoninGeneral.prototype.draw;
  RoninGeneral.prototype.draw = function (ctx, alpha) {
    if (this.state === 'dying' && this.dryK !== undefined) { const B = this.body, o = B.draw; B.draw = function (g, q) { o.call(this, g, { ...q, tint: { color: '#8a8794', a: 0.25 + Math.floor(this.boss.dryK * 4) / 8 } }); }; draw.call(this, ctx, alpha); B.draw = o; return; }
    draw.call(this, ctx, alpha);
  };
}
// the domain front moves on with the fight
{
  const up = RoninGeneral.prototype.update;
  RoninGeneral.prototype.update = function (dt) { up.call(this, dt); RnDomain.update(dt); };
}
