'use strict';
// The Ink Temple's own three floors (plan 19 section 4), on the way to the Ronin General's courtyard:
//   1. the outer stairs: pale granite steps climbing the mountain, open arches onto misty peaks and pines, stone lanterns
//   2. the scriptorium: pale cedar boards, the wall recesses fitted as scroll racks, and drying lines of scrolls strung
//      between the posts. The ink-soaked ones drip (the floor's hazard): a red circle shows where a drop will land, and
//      the blot it leaves is wet and live for a few seconds, then dries grey and safe (his own ink rules: plan 19 section 2)
//   3. the sword garden: raked pale gravel, raked in rings round mounds of planted swords; niches with a sword in each
// Every place is the kennel room every gate shares (pixel/rooms.js), repainted here into the temple: the floor, the
// back wall's posts, recesses and eaves, and its props (red lacquered posts, stone lanterns, pine planters, writing
// desks, sword mounds), so what stands in the way is the temple's own furniture with the layout's own collision.
// Floors are kept light so black ink reads on them. The gate's monsters are in monsters/temple.js.

const TEMPLE = {
  drip: { every: [0.5, 0.85], near: 380, tell: 1.0, live: 3.0, dry: 1.0, r: 40, hurt: 0.6, foes: 0.2, slow: 0.6 },
  beam: 186,          // how high the drying lines hang (ground units); the scrolls hang 60 to 100 below it
};

// ---------------------------------------------------------------- the palettes

ROOM_ART.tStair = {
  floor: ['#555456', '#6c6b6b', '#838180', '#999691', '#adaaa4', '#c2bfb8'],
  wall: ['#232327', '#35353b', '#4b4b52', '#64646b', '#7f7f86', '#a2a2a8'],
  amb: [0.86, 0.87, 0.92], light: [255, 214, 160], rim: '#f4ecdc', empty: true,
  flame: ['#c0501c', '#ffb050', '#fff2c8'], shaft: '#f2f2f6', mist: '#a4a8b2',
  moss: ['#34452e', '#4e6440', '#6e8a58'], cloth: ['#6a1414', '#a42a22', '#d8553e'],
};
ROOM_ART.tScript = {
  floor: ['#5a4a3c', '#76624e', '#917a62', '#aa9276', '#c2ab8e', '#d9c6aa'],
  wall: ['#24201e', '#36302c', '#4b4440', '#625a54', '#7e756d', '#a0968c'],
  amb: [0.84, 0.82, 0.82], light: [255, 206, 150], rim: '#f4e4cc', empty: true,
  flame: ['#c0501c', '#ffb050', '#fff2c8'], shaft: '#f4ecdc', mist: '#9a948c',
  moss: ['#3a3630', '#4e4840', '#645c52'], cloth: ['#6a1414', '#a42a22', '#d8553e'],
};
ROOM_ART.tGarden = {
  floor: ['#5e5c58', '#77746f', '#8f8c86', '#a5a29b', '#b9b6ae', '#ccc9c1'],
  wall: ['#222226', '#34343a', '#4a4a51', '#63636a', '#7e7e85', '#a0a0a6'],
  amb: [0.88, 0.88, 0.92], light: [255, 220, 170], rim: '#f6eee0', empty: true,
  flame: ['#c0501c', '#ffb050', '#fff2c8'], shaft: '#f4f4f8', mist: '#a8acb4',
  moss: ['#34452e', '#4e6440', '#6e8a58'], cloth: ['#6a1414', '#a42a22', '#d8553e'],
};
const TM_LACQ = ['#2a0c0a', '#4a1210', '#7a1e1a', '#a42a22', '#c43a2c', '#d8553e'];
const TM_WOOD = ['#1e1410', '#30221a', '#463226', '#5e4634', '#785c44', '#927456'];
const TM_ROOF = ['#1c1d22', '#28292f', '#36373e', '#46474f', '#585961', '#6c6d75'];
const TM_PAPER = ['#a69e8e', '#c2baa8', '#d6cfbe', '#e6e0d0', '#f2ede2'];
const TM_STEEL = ['#2c3036', '#4c545c', '#7c868e', '#b4bcc2', '#e8eef0'];
const TM_GRAVEL = ['#8e8b84', '#a6a39b', '#bcb9b1', '#d0cdc5', '#e2dfd8'];

// ---------------------------------------------------------------- the gate

// (three shapes no other gate uses: a procession up the middle for the stairs, a cloister round a middle for the
// scriptorium, courts joined every way for the garden)
if (typeof Dungeon !== 'undefined') Dungeon.GATES.temple = {
  name: 'The Ink Temple', rank: 'B', color: '#c42e24', picks: ['columns', 'yard', 'cross', 'broken', 'run'],
  floors: [{ shape: 'procession', need: 2, have: 3 }, { shape: 'cloister', need: 2, have: 3 }, { shape: 'courts', need: 2, have: 3 }],
};
ROADS.temple = {
  stone: 720, cap: 3, every: 4.6, spike: 27, burn: 25, brood: ['pupil', 'pupil', 'brushmonk', 'inkspirit'], traits: ['blood', 'pack', 'ward'],
  marked: [['pupil', 6, ['Eldest Pupil', 'The Left Hand']], ['brushmonk', 5.4, ['Master of the Long Stroke']], ['sealbearer', 3.4, ["The Abbot's Seal"]], ['inkspirit', 4.6, ['First Blot']]],
  tide: ['#f4efe6', '#c8c3c0', '#6b6874', '#1d1b23'], glow: '#c42e24',
};

// ---------------------------------------------------------------- ink on the floor (the drips, and the monsters' ink)

// One piece of live ink on the floor: warned (a red mark that fills) for tell seconds, then wet black for live seconds,
// then it dries grey over dry seconds and is gone. It hits once as it lands; while wet it slows whoever stands in it.
// team: 'foe' (it hurts the hunter and his shadows), 'ally' (it hurts the gate's monsters), 'all' (the floor's own).
class TmPool {
  // o.owner: the monster that threw it (it hits as that monster would, whoever its foes are); without one it is the
  // floor's own (team 'all'): o.dmg to the hunter, o.foes of their health to monsters. o.k0: how full its warning
  // starts (1 when the thrower's own warning has already filled). o.mult 0: it lands without a hit (only wet ink).
  constructor(shape, o) {
    Object.assign(this, { shape, t: 0, tell: 1, live: 3, dry: 1, team: 'all', owner: null, mult: 1, k0: 0, dmg: 10, foes: TEMPLE.drip.foes, slow: TEMPLE.drip.slow, hits: new Set(), seed: (Math.random() * 1e6) | 0, kb: 120 }, o);
    this.x = shape.x; this.y = shape.y;
    if (this.tell <= 0) { this.tell = 0; this.land(); }
  }
  get wet() { return this.t >= this.tell && this.t < this.tell + this.live; }
  get gone() { return this.t >= this.tell + this.live + this.dry; }
  get al() { return this.team === 'ally'; }
  // who it can hurt or slow
  foesOf() { return this.owner ? hostilesOf(this.team) : [G.player, ...G.enemies]; }
  step(dt) {
    const was = this.t;
    this.t += dt;
    if (was < this.tell && this.t >= this.tell) this.land();
    if (!this.wet) return;
    for (const e of this.foesOf()) {
      if (!e || e.dead || e.hidden || (e.z || 0) > 20 || e.isBoss || !Shape.hits(this.shape, { x: e.x, y: e.y, r: (e.r || 16) * 0.4 })) continue;
      if (e === G.player) { TmInk.until = G.simTime + 0.08; TmInk.k = this.slow; }
      else if (G.enemies.includes(e)) { e.webT = G.simTime + 0.08; e.webK = this.slow; }
    }
  }
  land() {
    const s = this.shape, src = { x: this.x, y: this.y, r: 1 };
    if (this.owner && this.mult > 0) {
      const m = this.owner, keep = m.hits;
      m.hits = this.hits;
      m.strike(s, this.mult, { kb: this.kb, stagger: 1.5 });
      m.hits = keep;
    } else if (!this.owner) {
      const p = G.player;
      if (p && !p.dead && (p.z || 0) < 30 && Shape.hits(s, p) && !this.hits.has(p)) { this.hits.add(p); p.takeHit(this.dmg, src, { shove: this.kb, hazard: true }); }
      for (const e of [...G.enemies]) {
        if (e.dead || e.hidden || e.isBoss || (e.z || 0) > 40 || e.state === 'spawn' || this.hits.has(e) || !Shape.hits(s, e)) continue;
        this.hits.add(e);
        e.takeHit(e.maxHp * this.foes, src, { ang: angTo(src, e), kb: 120, tier: 2 });
      }
    }
    const n = s.k === 'lane' ? 8 : 5;
    for (let i = 0; i < n; i++) {
      const q = s.k === 'lane' ? { x: s.x + Math.cos(s.ang) * s.len * (i + 0.5) / n, y: s.y + Math.sin(s.ang) * s.len * (i + 0.5) / n } : { x: s.x + rand(-s.r, s.r) * 0.5, y: s.y + rand(-s.r, s.r) * 0.5 };
      FX.bitBurst(q.x, q.y, 2, 3, { speed: 150, up: 160, life: 0.45, cols: this.al ? ['#c8b4ff', '#5a34d8', '#12083a'] : ['#8a8794', '#2f2c37', '#0b0a0e'] });
    }
    if (G.player && dist(G.player, this) < 700) Sfx.play(s.k === 'lane' ? 'tmSplash' : 'tmDrop', s.k === 'lane' ? 1 : 0.8);
  }
  // the warning, while it comes (drawn by whoever owns it, with the others that are under bodies)
  mark(ctx) { if (this.t < this.tell && !this.al) Shape.draw(ctx, this.shape, this.k0 + (1 - this.k0) * clamp(this.t / this.tell, 0, 1)); }
  // the ink itself, in whole art pixels: wet black with a shine along its top edge, then grey and breaking up as it dries
  draw(L) {
    if (this.t < this.tell) return;
    const s = this.shape, S = ART_S, u = this.t - this.tell, al = this.al;
    const dryK = u < this.live ? 0 : clamp((u - this.live) / this.dry, 0, 1);
    const grow = smooth(clamp(u / 0.18, 0, 1));
    // bounds on the floor
    let x0, x1, y0, y1;
    if (s.k === 'circle') { x0 = s.x - s.r; x1 = s.x + s.r; y0 = s.y - s.r; y1 = s.y + s.r; }
    else { const c = Math.cos(s.ang), n = Math.sin(s.ang), w = s.w / 2, pts = [[0, -w], [0, w], [s.len, -w], [s.len, w]].map(([a, b]) => [s.x + c * a - n * b, s.y + n * a + c * b]); x0 = Math.min(...pts.map(p => p[0])); x1 = Math.max(...pts.map(p => p[0])); y0 = Math.min(...pts.map(p => p[1])); y1 = Math.max(...pts.map(p => p[1])); }
    const X0 = Math.floor(x0 * S) - 2, X1 = Math.ceil(x1 * S) + 2, Y0 = Math.floor(y0 * TILT * S) - 2, Y1 = Math.ceil(y1 * TILT * S) + 2;
    const C = al ? ['#12083a', '#2a1478', '#5a34d8', '#a88cff', '#e4dcff'].map(PK) : [INK_C[0], INK_C[1], INK_C[2], INK_C[6], INK_C[7]];
    const grey = al ? PK('#4a3c78') : INK_C[5], grey2 = al ? PK('#5c4c8c') : INK_C[6];
    for (let Y = Y0; Y <= Y1; Y++) for (let X = X0; X <= X1; X++) {
      const gx = (X + 0.5) / S, gy = (Y + 0.5) / S / TILT;
      // how deep inside it is (1 in the middle, 0 at the edge), with a ragged edge that stays put
      let e;
      if (s.k === 'circle') { const d = Math.hypot(gx - s.x, gy - s.y) / (s.r * grow); e = 1 - d - (inoise2(this.seed, gx / 9, gy / 9) - 0.5) * 0.3; }
      else {
        const c = Math.cos(s.ang), n = Math.sin(s.ang), dx = gx - s.x, dy = gy - s.y, a = dx * c + dy * n, b = -dx * n + dy * c, f = a / s.len;
        if (f < 0 || f > grow) continue;
        // a brushstroke: full at its start, thinning and breaking into dry streaks at its end
        const w = s.w / 2 * (1 - Math.max(0, f - 0.7) * 1.4);
        e = 1 - Math.abs(b) / Math.max(4, w) - (inoise2(this.seed, a / 14, b / 5) - 0.5) * 0.4;
        if (f > 0.75 && inoise2(this.seed + 5, a / 4, b / 1.6) < (f - 0.75) * 3) continue;
      }
      if (e <= 0) continue;
      let col;
      if (dryK > 0) {
        // drying: grey from the edge in, then it flakes away in soft patches
        if (inoise2(this.seed + 9, gx / 6, gy / 6) < dryK * 1.05 - 0.05) continue;
        col = e < 0.25 ? grey2 : grey;
      } else {
        const top = s.k === 'circle' ? (gy - s.y) / s.r : 0;
        col = e < 0.12 ? C[2] : e < 0.24 ? C[1] : C[0];
        // the wet shine: a pale streak near its upper edge
        if (s.k === 'circle' ? (e > 0.2 && e < 0.34 && top < -0.25 && gx < s.x + s.r * 0.2) : (e > 0.5 && e < 0.62 && hash2(X >> 2, Y, this.seed & 255) > 0.45)) col = C[3];
        if (s.k === 'circle' && e > 0.27 && e < 0.31 && top < -0.45 && gx < s.x - s.r * 0.1) col = C[4];
      }
      L.dot(X, Y, col);
    }
  }
}
const TmInk = {
  until: 0, k: 1,   // the hunter is slowed by wet ink until then
  // a falling drop, from the scroll down to where its mark is
  drop(L, d) {
    const k = clamp((d.t - (d.tell - 0.32)) / 0.32, 0, 1);
    if (k <= 0 || d.t >= d.tell) return;
    const z = lerp(d.from, 0, k * k), X = Math.round(d.x * ART_S), Y = Math.round(scrY(d.x, d.y, z) * ART_S);
    for (let j = -2; j <= 1; j++) L.row(X - (j < 0 ? 0 : 1), Y + j, j < 0 ? 1 : 2, INK_C[j < 0 ? 1 : 0]);
    L.dot(X - 1, Y, INK_C[6]);
  },
};

// ---------------------------------------------------------------- the floors

const TempleFloors = {
  look(n) {
    const A = [ROOM_ART.tStair, ROOM_ART.tScript, ROOM_ART.tGarden][n];
    return {
      temple: true, art: () => A, main: A, lamps: 1,
      paint: (K, q, r, AA) => { this.floor(K, q, n, AA); this.wall(K, q, r, n, AA); },
      live: (g, r) => this.live(g, r),
      tick: (dt, r) => this.tick(dt, r),
    };
  },

  // ---- the floor: steps, boards or raked gravel, over everything the kennel bake laid
  floor(K, q, n, A) {
    const S = ART_S, aW = Math.round(q.W * S), aF = Math.round(q.H * TILT * S), FR = floorRamps(A.floor)[0], img = K.g.getImageData(0, 0, K.w, K.h), px = new Uint32Array(img.data.buffer);
    const lay = q.lay, blocks = lay.blocks || [], pits = blocks.filter(b => b.k === 'pit'), solid = blocks.filter(b => b.k !== 'pit'), plates = lay.plates || [], planks = lay.planks || [], seed = q.seed || 7;
    const R = seeded(seed * 3 + n);
    // the garden's mounds (the layout's broken columns) and a few flat stones: the gravel is raked in rings round them
    const rings = n === 2 ? [...blocks.filter(b => b.k === 'stub').map(b => ({ x: b.x + b.w / 2, y: b.y + b.h / 2, r: 46 })), ...blocks.filter(b => b.k === 'fire').map(b => ({ x: b.x, y: b.y, r: 30 }))] : [];
    if (n === 2) for (let k = 0; k < 3; k++) { const x = 160 + R() * (q.W - 320), y = 160 + R() * (q.H - 320); if (!Blocks.at(x, y, 120, blocks) && rings.every(o => Math.hypot(o.x - x, o.y - y) > 260)) rings.push({ x, y, r: 26, flat: true }); }
    q.rings = rings;
    // planks of the scriptorium floor: each row of boards cut at its own places
    const SD = 26;   // (one stair, in art pixels down the screen)
    for (let Y = 0; Y < aF; Y++) {
      const py = Y - K.oy;
      if (py < 0 || py >= K.h) continue;
      for (let X = 0; X < aW; X++) {
        const pX = X - K.ox;
        if (pX < 0 || pX >= K.w) continue;
        const i = py * K.w + pX;
        if (!px[i]) continue;
        const gx = (X + 0.5) / S, gy = (Y + 0.5) / S / TILT;
        if (plates.some(p => gx >= p[0] - 4 && gx < p[0] + p[2] + 4 && gy >= p[1] - 4 && gy < p[1] + p[3] + 4)) continue;
        if (planks.some(p => gx >= p[0] - 6 && gx < p[0] + p[2] + 6 && gy >= p[1] - 26 && gy < p[1] + p[3] + 26)) continue;
        if (pits.length && Blocks.at(gx, gy, 16, pits)) continue;
        let v;
        if (n === 0) {
          // granite steps: tread, the nosing of the step above, its riser in shade, a dark crease at its foot
          const sy = modp(Y + 7, SD), k = Math.floor((Y + 7) / SD), joint = modp(X + Math.floor(hash2(k, 3, seed) * 60), 52 + Math.floor(hash2(k, 4, seed) * 30));
          if (sy < SD - 8) v = 0.58 + (hash2(Math.floor((X + hash2(k, 3, seed) * 60) / 60), k, seed) - 0.5) * 0.14 + (hash2(X >> 1, Y >> 1, seed + 2) - 0.5) * 0.08 + (joint < 1 ? -0.24 : 0) + (sy === 0 ? -0.08 : 0);
          else if (sy < SD - 6) v = sy === SD - 8 ? 0.96 : 0.84;
          else if (sy < SD - 1) v = 0.36 + (modp(X + k * 17, 34) < 1 ? -0.14 : 0) + (hash2(X >> 1, Y, seed + 5) - 0.5) * 0.06;
          else v = 0.12;
          // worn paler up the middle, where everyone climbs
          const mid = Math.abs(X - aW / 2) / (aW / 2); if (sy < SD - 8 && mid < 0.3) v += 0.06 * (1 - mid / 0.3);
        } else if (n === 1) {
          // cedar boards running across, butt joints staggered, a little grain
          const BH = 8, row = Math.floor(Y / BH), fy = Y - row * BH, off = Math.floor(hash2(row, 1, seed) * 90), len = 70 + Math.floor(hash2(row, 2, seed) * 60), u = modp(X + off, len), plank = Math.floor((X + off) / len);
          v = 0.6 + (hash2(row, plank, seed + 3) - 0.5) * 0.16 + (fy === 0 ? 0.12 : fy === BH - 1 ? -0.3 : 0) + (u < 1 ? -0.3 : u === 1 ? 0.08 : 0);
          const grain = Math.sin(X * 0.09 + row * 1.7 + Math.sin(X * 0.023 + plank) * 2.2);
          if (fy > 0 && fy < BH - 1 && grain > 0.93) v -= 0.1;
          if ((u > 2 && u < 4 || u > len - 4 && u < len - 2) && (fy === 3 || fy === 4)) v = 0.2;   // pegs
        } else {
          // pale gravel, raked in long waves, and in rings round each mound and stone
          v = 0.64 + (hash2(X, Y, seed + 7) - 0.5) * 0.22;
          let ring = null;
          for (const o of rings) { const d = Math.hypot(gx - o.x, gy - o.y); if (d < o.r + 84) { ring = { d: d - o.r, o }; break; } }
          const g = ring ? (ring.d < 0 ? -1 : ring.d / 3.6 * S * 2) : (Y + 4 * Math.sin(X * 0.04 + seed) + 2 * Math.sin(X * 0.013)) / 6;
          if (ring && ring.d < 0) v = ring.o.flat ? 0.4 + (hash2(X >> 1, Y >> 1, seed) - 0.5) * 0.14 + (gy < ring.o.y - ring.o.r * 0.4 ? 0.22 : 0) : v - 0.05;
          else { const f = g - Math.floor(g); v += f < 0.2 ? -0.2 : f < 0.32 ? 0.12 : 0; }
        }
        // soft shade where it meets the walls, and round what stands on it
        const wd = Math.min(X, aW - 1 - X, Y * 1.6);
        if (wd < 14) v *= 0.55 + 0.45 * wd / 14;
        for (const b of solid) {
          const d = b.r ? Math.hypot(gx - b.x, gy - b.y) - b.r : Math.hypot(Math.max(b.x - gx, 0, gx - b.x - b.w), Math.max(b.y - gy, 0, gy - b.y - b.h));
          if (d < 18) v *= 0.62 + 0.38 * Math.max(0, d) / 18;
        }
        px[i] = toneAt(FR, v, pX, py);
      }
    }
    // what lies about: needles and a few red leaves on the stairs, grey dry ink in the scriptorium, raked-in leaves
    const put = (X, Y, c) => { X = Math.round(X) - K.ox; Y = Math.round(Y) - K.oy; if (X >= 0 && Y >= 0 && X < K.w && Y < K.h && px[Y * K.w + X]) px[Y * K.w + X] = c; };
    const ok = (x, y) => x > 20 && y > 20 && x < q.W - 20 && y < q.H - 20 && !Blocks.at(x, y, 20, blocks) && !plates.some(p => x > p[0] - 20 && x < p[0] + p[2] + 20 && y > p[1] - 20 && y < p[1] + p[3] + 20);
    if (n === 0) {
      const NEED = [PK('#3c4a30'), PK('#56663e')], LEAF = [PK('#a42a22'), PK('#c43a2c'), PK('#d8553e')];
      for (let k = 0; k < q.W * q.H / 9000; k++) {
        const edge = R() < 0.75, x = edge ? (R() < 0.5 ? 10 + R() * 110 : q.W - 10 - R() * 110) : 40 + R() * (q.W - 80), y = 30 + R() * (q.H - 60);
        if (!ok(x, y)) continue;
        const X = x * S, Y = y * TILT * S;
        if (R() < 0.12) { const c = LEAF[Math.floor(R() * 3)]; put(X, Y, c); put(X + 1, Y, c); put(X, Y + 1, LEAF[0]); }
        else { const a = R() * Math.PI, c = NEED[Math.floor(R() * 2)]; for (let j = 0; j < 3; j++) put(X + Math.cos(a) * j, Y + Math.sin(a) * j * 0.6, c); }
      }
    } else if (n === 1) {
      // old ink, long dry: grey blots and spatters (dry grey ink is safe: only wet black hurts)
      for (let k = 0; k < q.W * q.H / 140000; k++) {
        const x = 60 + R() * (q.W - 120), y = 60 + R() * (q.H - 120);
        if (!ok(x, y)) continue;
        const X = x * S, Y = y * TILT * S, r = 3 + R() * 6, sd = (R() * 999) | 0;
        for (let j = -r; j <= r; j++) for (let i = -r * 1.6; i <= r * 1.6; i++) { const e = Math.hypot(i / 1.6, j) / r + (inoise2(sd, i / 3, j / 3) - 0.5) * 0.5; if (e < 1) put(X + i, Y + j, e > 0.8 ? INK_C[5] : INK_C[4]); }
        for (let d = 0; d < 6; d++) { const a = R() * TAU, l = r * (1.6 + R() * 2.5); put(X + Math.cos(a) * l * 1.6, Y + Math.sin(a) * l, INK_C[5]); }
      }
    }
    K.g.putImageData(img, 0, 0);
  },

  // ---- the back wall: red lacquered posts, the recesses fitted for each floor, eaves along the top, no chains
  wall(K, q, r, n, A) {
    const S = ART_S, X = v => Math.round(v * S), W = q.W, aW = X(W);
    const step = X(KB.ledgeH), ledge = X(KB.ledgeD * TILT), wallH = X(KB.wallH), side = X(KB.side), wallFoot = -step - ledge, half = 14, mid = X(W / 2);
    const pil0 = kennelPillars(W).map(X), bays = []; for (let i = 0; i < pil0.length - 1; i++) bays.push((pil0[i] + pil0[i + 1]) / 2);
    // doorways through the back wall (as FloorArt.buildSteps finds them)
    const gapsN = [], h2 = Dungeon.DOOR / 2;
    for (const w of r.ways) for (const i of [0, 1]) { if ((i ? w.b : w.a) !== q.i) continue; const [x, y] = w.doors[i]; if (y === q.y) gapsN.push([X(x - q.x - h2), X(x - q.x + h2)]); }
    const pil = [...pil0]; for (const [a, b] of gapsN) pil.push(a - half, b + half);
    const inGap = x => gapsN.some(([a, b]) => x >= a && x < b);
    const WR = packRamp(A.wall), LQ = packRamp(TM_LACQ), WD = packRamp(TM_WOOD), RF = packRamp(TM_ROOF), PP = TM_PAPER.map(PK), SKY = ['#959ca8', '#a0a7b2', '#aab0ba', '#b3b9c2'].map(PK), MT = ['#737a86', '#666d79', '#565c68'].map(PK);
    const PINE = ['#1c2a26', '#263a32', '#33493e', '#43594b'].map(PK), ST = TM_STEEL.map(PK), GR = TM_GRAVEL.map(PK), seed = q.seed || 7;
    const img = K.g.getImageData(0, 0, K.w, K.h), px = new Uint32Array(img.data.buffer);
    const set = (x, y, c) => { const i = (y - K.oy) * K.w + (x - K.ox); if (x - K.ox >= 0 && x - K.ox < K.w && y - K.oy >= 0 && y - K.oy < K.h) px[i] = c; };
    const plain = (x, z, pd, ppx, ppy) => { let v = coursed(x, z, seed + 60); if (z < 16) v *= 0.55 + z / 36; const sh = pd - half; if (sh < 6) v *= 0.55 + sh * 0.07; if (z > wallH - 22) v *= 0.75; return toneAt(WR, v, ppx, ppy); };
    for (let y = wallFoot - wallH - 10; y < wallFoot; y++) {
      for (let x = -side - 4; x < aW + side + 4; x++) {
        if (x >= 0 && x < aW && inGap(x)) continue;
        const ppx = x - K.ox, ppy = y - K.oy;
        if (ppx < 0 || ppy < 0 || ppx >= K.w || ppy >= K.h) continue;
        const z = wallFoot - 1 - y;
        // above the wall: a tiled roof's ridge seen over the eaves
        if (z >= wallH) { const t = z - wallH, col = modp(x, 5); set(x, y, toneAt(RF, (t === 9 ? 0.8 : t > 6 ? 0.35 : col === 0 ? 0.12 : col < 3 ? 0.55 : 0.38) + (hash2(x >> 2, t, seed) - 0.5) * 0.1, ppx, ppy, 0.3)); continue; }
        let pd = 1e9; for (const p of pil) { const d = Math.abs(x - p); if (d < pd) pd = d; }
        let bx = 0, bd = 1e9; for (const b of bays) if (Math.abs(x - b) < Math.abs(bd)) { bd = x - b; bx = b; }
        const gate = Math.abs(bx - mid) < 2, aw = gate ? 40 : 33, spring = gate ? 52 : 38, d = Math.abs(bd);
        const archTop = spring + Math.sqrt(Math.max(0, 1 - (d / aw) ** 2)) * (gate ? 26 : 18);
        if (z >= wallH - 9) {
          // the eaves: round tile ends along the bottom, rows of tiles above
          const t = z - (wallH - 9), c5 = modp(x + 2, 6);
          set(x, y, toneAt(RF, t < 2 ? (c5 < 4 ? 0.7 - t * 0.2 : 0.15) : t === 2 ? 0.1 : (c5 === 0 ? 0.18 : 0.5 + (t === 8 ? 0.2 : 0)), ppx, ppy, 0.3));
          continue;
        }
        const pw = half + (z < 10 || z > wallH - 22 ? 4 : 0);
        if (pd <= pw) {
          // a red lacquered post on a stone foot, with a dark timber bracket under the eaves
          const e = pd / pw;
          if (z < 10) continue;
          if (z > wallH - 22) { set(x, y, toneAt(WD, 0.6 - e * e * 0.4 + (z === wallH - 21 ? -0.3 : z > wallH - 14 ? 0.12 : 0), ppx, ppy, 0.3)); continue; }
          let v = 0.52 - e * e * 0.34; if (modp(z, 48) < 2) v = 0.12;   // (iron bands)
          set(x, y, toneAt(LQ, v, ppx, ppy, 0.3));
          continue;
        }
        if (!gate && d < aw && z < archTop) { set(x, y, this.recess(n, bd, z, archTop, aw, bx, { SKY, MT, PINE, WD, PP, ST, GR, LQ, WR, seed }, ppx, ppy)); continue; }
        // the chains of the kennels are not here: their columns are plain wall again
        if (!gate && (d > 38 && d < 44) && z > wallH - 72) set(x, y, plain(x, z, pd, ppx, ppy));
      }
    }
    K.g.putImageData(img, 0, 0);
  },

  // one pixel of a recess in the back wall. bd: across from its middle, z: up, top: the arch over it
  recess(n, bd, z, top, aw, bx, P, ppx, ppy) {
    const d = Math.abs(bd), k = Math.round(bx);
    if (n === 0) {
      // an open arch onto the mountain: sky, a far ridge, pines below, and a red rail across its foot
      if (z < 9) return z === 8 || z === 7 ? (z === 8 ? P.LQ[4] : P.LQ[2]) : d % 9 < 2 ? P.LQ[1] : (z < 2 ? P.WR[1] : 0) || P.SKY[0];
      const ridge = 26 + 10 * inoise1(k + 3, (bd + k * 3) / 14) + 4 * Math.sin(bd * 0.3 + k);
      const pine = 10 + 14 * Math.max(0, Math.sin(bd * 0.42 + k * 1.3)) + 6 * inoise1(k + 9, bd / 3);
      if (z < pine) return P.PINE[clamp(Math.floor(1 + Math.sin(bd * 1.7) + (z / pine) * 1.6), 0, 3)];
      if (z < ridge) return P.MT[z < ridge - 6 ? 0 : 1];
      return P.SKY[clamp(Math.floor((top - z) / 7), 0, 3)];
    }
    if (n === 1) {
      // a scroll rack: dark timber behind, a rail near the top, three scrolls hanging from it
      const rail = top - 7;
      if (z >= rail && z < rail + 2) return P.WD[z === rail + 1 ? 4 : 2];
      for (let s = -1; s <= 1; s++) {
        const cx = s * 11, w = 4, len = 26 + Math.floor(hash2(k, s + 5, P.seed) * 10), bot = rail - len;
        if (Math.abs(bd - cx) > w || z >= rail || z < bot) continue;
        if (z < bot + 2) return P.WD[z === bot ? 1 : 3];                  // the roller
        // paper, with a column of brushed characters, and his red seal on some
        const u = bd - cx, row = rail - z;
        if (Math.abs(u) === w) return P.PP[1];
        if (hash2(k, s + 9, P.seed) > 0.5 && row > len - 8 && row < len - 4 && u > 0 && u < 3) return P.LQ[3];
        if (Math.abs(u) < 2 && row > 3 && row < len - 9 && hash2(k * 7 + s, row >> 1, P.seed) > 0.42) return INK_C[row % 5 === 0 ? 2 : 0];
        return P.PP[3 + (u < 0 ? 0 : 1)];
      }
      return toneAt(P.WD, 0.12 + (modp(bd, 6) === 0 ? 0.08 : 0) + (z < 8 ? -0.06 : 0), ppx, ppy, 0.4);
    }
    // a niche with one sword planted in a heap of gravel
    if (z < 6 - Math.abs(bd) * 0.18) return P.GR[clamp(Math.floor(2 + (6 - z) * 0.3 - Math.abs(bd) * 0.06 + (hash2(bd, z, 3) - 0.5)), 0, 4)];
    if (Math.abs(bd) < 1.5 && z < 34) return P.ST[bd < 0 ? 3 : 2];
    if (Math.abs(bd) < 4 && z >= 34 && z < 36) return P.ST[0];
    if (Math.abs(bd) < 1.5 && z >= 36 && z < 46) return z % 3 === 0 ? P.LQ[3] : P.WD[1];
    return toneAt(P.WR, 0.08 + (z < 10 ? -0.04 : 0) + Math.max(0, 0.06 - Math.abs(bd) * 0.004), ppx, ppy, 0.4);
  },

  // ---- once a floor is built: its furniture, and the drying lines
  after(r) {
    const n = r.n || 0, A = r.look.main, WR = packRamp(A.wall);
    const sp = { post: this.postSprite(A), lamp: n === 1 ? this.andonSprite(A) : this.lanternSprite(A) };
    const stubs = [];
    for (const q of r.places) for (const b of q.lay.blocks || []) if (b.k === 'stub') stubs.push({ b, x: b.x + q.x, y: b.y + b.h + q.y });
    for (const p of r.props) {
      if (p.fire !== undefined && !p.camp) { p.st = sp.lamp; continue; }
      if (!p.flat && p.fire === undefined && !p.camp) { p.st = sp.post; continue; }
      const s = stubs.find(o => Math.abs(o.x - p.x) < 4 && Math.abs(o.y - p.y) < 4);
      if (s) p.st = n === 0 ? this.planterSprite(A, s.b.w, s.b.h, hash2(p.x, p.y, 1) * 99 | 0) : n === 1 ? this.deskSprite(A, s.b.w, s.b.h, hash2(p.x, p.y, 2) * 99 | 0) : this.moundSprite(A, s.b.w, s.b.h, hash2(p.x, p.y, 3) * 99 | 0);
    }
    r.drips = []; r.dripT = 1.2; r.racks = [];
    if (n !== 1) return;
    // drying lines strung between the posts down either side, at the posts' own heights
    for (const q of r.places) {
      const ys = kennelSpots(q.H, [0.16, 0.5, 0.84]);
      const posts = r.props.filter(p => p.st === sp.post);
      for (const y of ys) {
        const L = posts.find(p => Math.abs(p.x - (q.x - 44)) < 2 && Math.abs(p.y - (q.y + y)) < 2), R2 = posts.find(p => Math.abs(p.x - (q.x + q.W + 44)) < 2 && Math.abs(p.y - (q.y + y)) < 2);
        if (!L || !R2) continue;
        const rack = new TmRack(L.x, R2.x, q.y + y, q.i * 7 + Math.round(y));
        r.racks.push(rack); r.things.push(rack);
      }
    }
  },

  // ---- each frame
  tick(dt, r) {
    if (!r.drips) return;
    const p = G.player, D = TEMPLE.drip;
    for (const d of r.drips) d.step(dt);
    r.drips = r.drips.filter(d => !d.gone);
    if (!r.racks.length || !p || p.dead || G.trans) return;
    r.dripT -= dt;
    if (r.dripT > 0) return;
    r.dripT = rand(D.every[0], D.every[1]);
    const near = [];
    for (const k of r.racks) for (const s of k.scrolls) if (s.wet && Math.abs(s.x - p.x) < D.near && Math.abs(k.y - p.y) < D.near && !r.drips.some(d => Math.abs(d.x - s.x) < 50 && Math.abs(d.y - k.y) < 50)) near.push([k, s]);
    if (!near.length) return;
    const [k, s] = pick(near), at = { x: s.x + rand(-6, 6), y: k.y + rand(-14, 14) };
    const d = new TmPool(Shape.circle(at.x, at.y, D.r), { tell: D.tell, live: D.live, dry: D.dry, dmg: Math.round(roadNow().spike * D.hurt), kb: 0 });
    d.from = TEMPLE.beam - s.len / ART_S; d.scroll = s; s.bead = 0;
    r.drips.push(d);
  },
  // under everything that stands: the drips' marks and their ink
  live(g, r) {
    if (!r.drips || !r.drips.length) return;
    const v = FloorArt.view(120), list = r.drips.filter(d => FloorArt.near(d.x, d.y, v));
    for (const d of list) d.mark(g);
    const L = PixLayer.begin(g);
    for (const d of list) d.draw(L);
    L.end();
  },

  // ---------------------------------------------------------------- the furniture, as sprites

  // a round post lacquered red, on a stone foot, a dark bracket at its top (where the side columns stood)
  postSprite(A) {
    const st = {}, h = 100, LQ = packRamp(TM_LACQ), WD = packRamp(TM_WOOD), WR = packRamp(A.wall);
    prBegin(-20, -h - 14, 20, 5);
    prPart();
    for (let z = 0; z < h + 8; z++) for (let x = -16; x <= 16; x++) {
      if (z < 8) { if (Math.abs(x) > 14) continue; prDot({ x, y: -z }, toneAt(WR, 0.5 + (z === 7 ? 0.3 : 0) + (x < -10 ? 0.12 : x > 10 ? -0.2 : 0), x + 64, 128 - z, 0.4)); continue; }
      if (z > h - 4) { if (Math.abs(x) > 15) continue; prDot({ x, y: -z }, toneAt(WD, 0.55 + (z === h + 7 ? 0.3 : z === h - 3 ? -0.3 : 0) + (x < -10 ? 0.1 : x > 10 ? -0.2 : 0), x + 64, 128 - z, 0.4)); continue; }
      const rr = 9; if (Math.abs(x) > rr) continue;
      const u = x / rr; let v = 0.5 - (u + 0.3) * (u + 0.3) * 0.36;
      if (modp(z, 44) < 2 || z < 11) v = 0.16;
      prDot({ x, y: -z }, toneAt(LQ, v, x + 64, 128 - z, 0.4));
    }
    return sprKeep(st, true, null, A.rim);
  },
  // a stone lantern: foot, post, platform, a fire box with the flame inside, a curved roof and a knob
  lanternSprite(A) {
    const st = {}, WR = packRamp(A.wall), tone = (v, x, z) => toneAt(WR, v, x + 64, 128 - z, 0.4);
    prBegin(-16, -52, 16, 4);
    prPart();
    const row = (z, w, v, fn) => { for (let x = -w; x <= w; x++) prDot({ x, y: -z }, fn ? fn(x) : tone(v + (x < -w * 0.6 ? 0.14 : x > w * 0.6 ? -0.18 : 0), x, z)); };
    for (let z = 0; z < 4; z++) row(z, 8, z === 3 ? 0.78 : 0.45);
    for (let z = 4; z < 15; z++) row(z, 3, 0.55);
    for (let z = 15; z < 19; z++) row(z, 9, z === 18 ? 0.82 : 0.5);
    for (let z = 19; z < 37; z++) row(z, 8, 0.5, x => (Math.abs(x) < 5 && z > 20 && z < 35 ? PK('#2a1a10') : tone(0.5 + (x < -5 ? 0.14 : x > 5 ? -0.18 : 0), x, z)));
    for (let z = 37; z < 44; z++) { const w = 13 - (z - 37) * 1.6, curl = z < 39 ? 2 : 0; row(z, Math.round(w + curl), z === 37 ? 0.28 : 0.62 - (z - 37) * 0.04); }
    for (let z = 44; z < 48; z++) row(z, 2 - (z === 47 ? 1 : 0), 0.7);
    return sprKeep(st, true, null, A.rim);
  },
  // a paper lantern on four legs, for indoors
  andonSprite(A) {
    const st = {}, WD = packRamp(TM_WOOD), PP = TM_PAPER.map(PK);
    prBegin(-12, -44, 12, 4);
    prPart();
    for (let z = 0; z < 38; z++) for (let x = -8; x <= 8; x++) {
      const leg = (Math.abs(x) === 7 || Math.abs(x) === 8) && z < 10, frame = Math.abs(x) === 8 || z === 10 || z === 37 || z === 23;
      if (z < 10 && !leg) continue;
      prDot({ x, y: -z }, leg || frame ? toneAt(WD, x < 0 ? 0.6 : 0.3, x + 64, 128 - z, 0.3) : PP[x < -3 ? 4 : x > 4 ? 2 : 3]);
    }
    return sprKeep(st, true, null, A.rim);
  },
  // the stairs' planter: a stone box with a small bent pine (where a layout has a broken column)
  planterSprite(A, w, d, seed) {
    const st = {}, aw = Math.round(w * ART_S), ad = Math.round(d * TILT * ART_S), WR = packRamp(A.wall), h = 12, PINE = ['#1c2a26', '#263a32', '#33493e', '#43594b', '#58705e'].map(PK), BARK = packRamp(TM_WOOD);
    prBegin(-6, -ad - h - 60, aw + 6, 3);
    prPart();
    for (let x = 0; x < aw; x++) for (let y = 1; y <= h + ad; y++) {
      const t = y - h, edge = x === 0 || x === aw - 1;
      const v = y > h ? (t === 1 || t === ad || x < 2 || x > aw - 3 ? 0.74 : -1) : 0.42 + (y === h ? 0.14 : 0) + (x === 0 ? -0.3 : x === 1 ? 0.12 : edge ? -0.16 : 0) + (hash2(x >> 1, y >> 1, seed) - 0.5) * 0.12;
      prDot({ x, y: -y }, v < 0 ? PK('#2a2420') : toneAt(WR, v, x + 64, 128 - y, 0.4));
    }
    // the pine: a leaning trunk and three flat tiers of needles
    prPart();
    const cx = aw / 2, base = -h - ad / 2;
    for (let j = 0; j < 30; j++) for (let i = -1; i <= 1; i++) prDot({ x: Math.round(cx + i + Math.sin(j * 0.12 + seed) * 4), y: base - j }, toneAt(BARK, i < 0 ? 0.7 : 0.3, i + 64, j, 0.3));
    for (let t = 0; t < 3; t++) {
      const tx = cx + Math.sin(t * 2.1 + seed) * 7, ty = base - 12 - t * 10, rx = 16 - t * 3, ry = 5;
      for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) { const e = Math.hypot(x / rx, y / ry) + (hash2(x + 40, y + 40, seed + t) - 0.5) * 0.35; if (e < 1) prDot({ x: Math.round(tx + x), y: Math.round(ty + y) }, PINE[clamp(Math.floor(3 - (y + ry) / (ry * 2) * 2.4 + (x < 0 ? 0.6 : 0) + (hash2(x, y, seed) - 0.5)), 0, 4)]); }
    }
    return sprKeep(st, true, null, A.rim);
  },
  // the scriptorium's writing desk: low, dark wood, paper on it, an ink stone and a brush
  deskSprite(A, w, d, seed) {
    const st = {}, aw = Math.round(w * ART_S), ad = Math.round(d * TILT * ART_S), WD = packRamp(TM_WOOD), PP = TM_PAPER.map(PK), h = 10;
    prBegin(-6, -ad - h - 20, aw + 6, 3);
    prPart();
    for (let x = 0; x < aw; x++) for (let y = 1; y <= h + ad; y++) {
      const t = y - h, leg = (x < 3 || x > aw - 4) && y < h - 1;
      if (y < h - 1 && !leg) continue;
      let v = y > h ? 0.62 + (t === 1 ? 0.2 : t === ad ? -0.2 : 0) + (modp(x + t * 2, 9) === 0 ? -0.06 : 0) : leg ? 0.3 : 0.4;
      if (x === 0) v -= 0.2;
      prDot({ x, y: -y }, toneAt(WD, v, x + 64, 128 - y, 0.4));
    }
    prPart();
    // a sheet with a column of black strokes, an ink stone, a brush across it
    const sx = Math.round(aw * 0.18), sw = Math.round(aw * 0.4), sy = -h - Math.round(ad * 0.2);
    for (let x = 0; x < sw; x++) for (let y = 0; y < Math.max(3, ad - 4); y++) prDot({ x: sx + x, y: sy - y }, (x > 2 && x < sw - 2 && hash2(x >> 1, y, seed) > 0.6 && y > 0 && y < ad - 6) ? INK_C[1] : PP[y === 0 ? 2 : 4]);
    const ix = Math.round(aw * 0.7);
    for (let x = -3; x <= 3; x++) for (let y = 0; y < 4; y++) prDot({ x: ix + x, y: -h - 2 - y }, Math.abs(x) < 2 && y > 0 && y < 3 ? INK_C[0] : INK_C[3]);
    for (let i = 0; i < 9; i++) prDot({ x: ix - 6 + i, y: -h - 7 + Math.round(i * 0.3) }, i < 2 ? INK_C[0] : PK(i % 2 ? '#c8a060' : '#a8804a'));
    return sprKeep(st, true, null, A.rim);
  },
  // the garden's mound: gravel heaped round a stone, and three swords planted in it at odd angles
  moundSprite(A, w, d, seed) {
    const st = {}, aw = Math.round(w * ART_S), ad = Math.round(d * TILT * ART_S), GR = TM_GRAVEL.map(PK), ST = TM_STEEL.map(PK), WR = packRamp(A.wall), WD = TM_WOOD.map(PK), LQ = TM_LACQ.map(PK);
    prBegin(-10, -ad - 70, aw + 10, 4);
    prPart();
    const cx = aw / 2, cy = -ad / 2;
    for (let y = -ad - 8; y <= 2; y++) for (let x = -4; x < aw + 4; x++) {
      const e = Math.hypot((x - cx) / (aw / 2 + 3), (y - cy + 4) / (ad / 2 + 6));
      if (e > 1) continue;
      prDot({ x, y }, GR[clamp(Math.floor(3.4 - e * 2 + (y < cy ? 0.6 : -0.4) + (hash2(x, y, seed) - 0.5) * 1.2), 0, 4)]);
    }
    // a dark weathered stone, off the middle
    prPart();
    const rx = cx - 5, ry = cy - 2;
    for (let y = -10; y <= 2; y++) for (let x = -7; x <= 7; x++) { const e = Math.hypot(x / 7.5, (y + 4) / 7) + (hash2(x + 9, y + 9, seed) - 0.5) * 0.2; if (e < 1) prDot({ x: Math.round(rx + x), y: Math.round(ry + y) }, toneAt(WR, 0.35 + (y < -6 ? 0.3 : 0) + (x < -3 ? 0.12 : x > 3 ? -0.15 : 0), x + 64, y + 64, 0.4)); }
    // the swords, each leaning its own way, hilt up
    for (let s = 0; s < 3; s++) {
      prPart();
      const bx = Math.round(cx - 8 + s * 9 + (hash2(s, seed, 4) - 0.5) * 4), by = Math.round(cy + 3 - s * 2), lean = (hash2(s, seed, 5) - 0.5) * 0.5, len = 26 + Math.round(hash2(s, seed, 6) * 8);
      const at = k => ({ x: Math.round(bx + lean * k), y: by - k });
      for (let k = 0; k < len; k++) { const p = at(k); prDot(p, ST[k > len - 3 ? 1 : 3]); prDot({ x: p.x + 1, y: p.y }, ST[k > len - 3 ? 0 : 1]); }
      const g = at(len); for (let i = -3; i <= 3; i++) prDot({ x: g.x + i, y: g.y }, ST[0]);
      for (let k = 1; k < 10; k++) { const p = at(len + k); prDot(p, k % 3 === 0 ? (s === 1 ? LQ[3] : WD[3]) : WD[1]); prDot({ x: p.x + 1, y: p.y }, WD[0]); }
    }
    return sprKeep(st, true, null, A.rim);
  },
};

// One drying line across a scriptorium room, from post to post, with scrolls on it. Some are soaked in ink, black to
// half way up and shining; only those drip. It goes see-through while someone is close behind it.
class TmRack {
  constructor(x0, x1, y, seed) {
    Object.assign(this, { x0, x1, y, x: (x0 + x1) / 2, z: 0, r: 1, thing: true, noPool: true, seed, a: 1 });
    const R = seeded(seed + 11);
    this.scrolls = [];
    for (let x = x0 + 70; x < x1 - 60; x += 64 + R() * 46) {
      if (R() < 0.12) continue;
      this.scrolls.push({ x, w: 7 + Math.round(R() * 3), len: 34 + Math.round(R() * 18), wet: R() < 0.45, bead: 0, sway: R() * 9, seed: (R() * 999) | 0 });
    }
  }
  update(dt) {
    const p = G.player, by = e => e && !e.dead && e.y < this.y - 6 && e.y > this.y - 280 && e.x > this.x0 && e.x < this.x1;
    const want = by(p) || G.allies.some(by) || G.enemies.some(e => !e.hidden && by(e) && dist(e, p) < 500) ? 0.4 : 1;
    this.a = chase(this.a, want, 6, dt);
    const r = G.room;
    for (const s of this.scrolls) s.bead = s.wet ? Math.min(1, s.bead + dt * 0.6) : 0;
    if (r && r.drips) for (const d of r.drips) if (d.scroll && d.t < d.tell) d.scroll.bead = Math.max(d.scroll.bead, 0.6 + d.t / d.tell * 0.4);
  }
  draw(ctx) {
    const v = FloorArt.view(200);
    if (this.x1 < v.x0 || this.x0 > v.x1) return;
    const L = PixLayer.begin(ctx), S = ART_S, A = this.a, Z = TEMPLE.beam;
    const col = (h, a = A) => { const c = hexRGB(h); return packRGB(c[0], c[1], c[2], Math.round(a * 255)); };
    const WD = TM_WOOD.map(h => col(h, Math.max(A, 0.75))), PP = ['#8e877a', '#a69e8e', '#b8b0a0', '#c6bfae', '#d2ccbc'].map(h => col(h)), INK = INK_HEX.map(h => col(h)), RED = col(TM_LACQ[3]);
    const Y = Math.round(scrY(0, this.y, Z) * S), X0 = Math.round(this.x0 * S), X1 = Math.round(this.x1 * S);
    // the line: a pole of dark wood, lit along its top
    L.row(X0, Y - 1, X1 - X0, WD[4]); L.row(X0, Y, X1 - X0, WD[2]); L.row(X0, Y + 1, X1 - X0, WD[0]);
    for (const s of this.scrolls) {
      const cx = Math.round(s.x * S + Math.sin(G.time * 0.8 + s.sway) * 0.6), top = Y + 2, bot = top + s.len, wetFrom = top + Math.round(s.len * 0.45);
      for (let y = top; y < bot; y++) {
        const row = y - top;
        for (let x = -s.w; x <= s.w; x++) {
          let c;
          if (s.wet && y >= wetFrom + Math.round(Math.sin(x * 0.9 + s.seed) * 2)) c = Math.abs(x) === s.w ? INK[1] : x === -s.w + 2 && (y & 3) !== 0 ? INK[4] : INK[0];
          else if (Math.abs(x) === s.w) c = PP[1];
          else if (Math.abs(x) < 2 && row > 3 && row < s.len - 6 && hash2(s.seed, row >> 1, 3) > 0.45) c = INK[row % 5 === 0 ? 2 : 0];
          else if (!s.wet && row > s.len - 9 && row < s.len - 5 && x > 1 && x < 5 && s.seed % 3 === 0) c = RED;
          else c = PP[x < 0 ? 3 : 4];
          L.dot(cx + x, y, c);
        }
      }
      L.row(cx - s.w - 1, top, s.w * 2 + 3, WD[3]); L.row(cx - s.w - 1, bot, s.w * 2 + 3, WD[1]);
      // a drop gathering at the bottom of a soaked one
      if (s.wet && s.bead > 0.2) { const b = Math.round(s.bead * 2); L.row(cx - 1, bot + 1, 2, INK[0]); if (b > 1) { L.row(cx - 1, bot + 2, 2, INK[0]); L.dot(cx - 1, bot + 1, INK[6]); } }
    }
    const r = G.room;
    if (r && r.drips) for (const d of r.drips) if (d.scroll && this.scrolls.includes(d.scroll)) TmInk.drop(L, d);
    L.end();
  }
}

// ---------------------------------------------------------------- hooks

// The temple's floors look their own way
{ const base = floorLook; floorLook = (gate, n) => (gate === 'temple' ? TempleFloors.look(n) : base(gate, n)); }
// wet ink slows the hunter (as a web does: world/web.js)
{ const base = Web.drag; Web.drag = function (p) { return base.call(this, p) * (p === G.player && TmInk.until > G.simTime && (p.z || 0) < 12 ? TmInk.k : 1); }; }
// and once one is built, its furniture is changed and its drying lines hung
{
  const base = FloorArt.buildSteps;
  FloorArt.buildSteps = function* (r) { yield* base.call(this, r); if (r.look && r.look.temple) TempleFloors.after(r); };
}

window.addEventListener('load', () => {
  if (typeof TUT_FIGHT === 'undefined') return;
  const D = TEMPLE.drip;
  TUT_FIGHT.tmDrip = {
    title: 'WET INK', at: null,
    when: c => G.gate === 'temple' && !!c.r.floor && !!c.r.drips && c.r.drips.some(d => d.t < d.tell && dist(d, c.p) < 420),
    say: () => [`Ink-soaked scrolls hang on the drying lines and drip. A red circle shows where a drop lands, ${D.tell} second before it does.`,
      `Where it lands, wet black ink lies for ${D.live} seconds: it hits for ${Math.round(ROADS.temple.spike * D.hurt)} as it lands and slows you by ${Math.round((1 - D.slow) * 100)}% while you stand in it. Grey ink is dry and safe.`],
  };
});
