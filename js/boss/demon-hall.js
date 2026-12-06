'use strict';
// The Moon Hall, where Vorn fights (docs/plan/15, section 4): a round hall of black stone under a broken roof, cold
// moonlight from the left, and six tall pillars whose long shadows lie across the floor. The shadows are his doors: he
// can go into any shadow and come out of any other. In his second form he cuts pillars down (each fallen pillar is gone
// as a shadow and lies on the floor as cover). In his third, the domain: the walls fall away, the floor is a red lake
// under a blood moon, and everything has a reflection.

ROOM_ART.moon = {
  floor: ['#15161d', '#1d1f28', '#262934', '#2f3340', '#393e4d', '#444a5a'],
  wall: ['#08080c', '#101118', '#191b24', '#242733', '#323646', '#444a5c'],
  amb: [0.66, 0.7, 0.9], light: [190, 206, 255], rim: '#dfe6ff', empty: true,
  flame: ['#3a1a2a', '#a04050', '#ffd0c0'], shaft: '#d8e0ff', mist: '#22243a',
  moss: ['#16171c', '#1d1f26', '#262a32'], cloth: ['#0c0a10', '#1a1620', '#2a2430'],
};
// the halls on the way in: the same black stone, darker, the moon only through cracks
ROOM_ART.moonway = {
  floor: ['#101117', '#17181f', '#1f2129', '#272a34', '#30343f', '#3a3f4c'],
  wall: ['#060609', '#0c0d12', '#14151c', '#1d1f28', '#292c38', '#393d4c'],
  amb: [0.52, 0.55, 0.74], light: [180, 196, 255], rim: '#c8d2f0', empty: true,
  flame: ['#3a1a2a', '#a04050', '#ffd0c0'], shaft: '#c8d0f0', mist: '#1c1e30',
  moss: ['#16171c', '#1d1f26', '#262a32'], cloth: ['#0c0a10', '#1a1620', '#2a2430'],
};

ROUND_LOOK.moon = {
  // black stone in big courses, a tall narrow window every so often (moonlight in the left ones), and a pilaster between
  wall(u, z, top) {
    const W = 260, n = Math.floor(u / W), m = modp(u, W) - W / 2, am = Math.abs(m);
    const arch = 96 + Math.sqrt(Math.max(0, 1 - (m / 12) ** 2)) * 18;
    if (am < 12 && z > 26 && z < arch) return z > arch - 2 || am > 10 ? 0.7 : 0.12 + (hash2(n, z >> 3, 3) > 0.7 ? 0.12 : 0) + (z < 40 ? -0.05 : 0);
    if (am > W / 2 - 14) return 0.5 + (m > 0 ? -0.12 : 0.14) + (hash2(u, z >> 2, 4) > 0.93 ? -0.2 : 0);
    return coursed(u, z, 77, 19, 46) * 0.8;
  },
  // great square slabs, each its own tone, worn smooth; a ring of darker slabs where the pillars stand
  floor({ gx, gy, d, px, py }) {
    const S = 74, i = Math.floor((gx + 4000) / S), j = Math.floor((gy + 4000) / (S * 0.9)), fx = modp(gx + 4000, S), fy = modp(gy + 4000, S * 0.9);
    if (fx < 1.6 || fy < 1.6) return 0.04;
    let v = 0.36 + (hash2(i, j, 21) - 0.5) * 0.2 + (hash2(px >> 1, py >> 1, 9) - 0.5) * 0.06;
    if (fx < 4 || fy < 4) v += 0.1; else if (fx > S - 3 || fy > S * 0.9 - 3) v -= 0.08;
    if (hash2(px >> 2, py >> 1, 31) > 0.97) v -= 0.12;
    // moonlight across the floor from the left, in long bands from the windows
    v += Math.max(0, Math.sin(gx * 0.006 - gy * 0.004 + 0.4)) * 0.05;
    return v;
  },
  kinds: [['crack', 24], ['rubble', 14], ['blood', 10]],
};

// where the moon throws the pillars' shadows: down and to the right, long
const DM_SUN = 0.38;
const DM_HALL_K = { r: 30, high: 300, shadow: 330, shadowW: 62, hp: 6 };
// the six pillars: three down each side, leaving the line from his stair to the middle of the hall clear
const DM_PILLARS = [[-400, -300], [400, -300], [-500, 20], [500, 20], [-330, 330], [330, 330]];

const DmHall = {
  pillars: [], domain: 0, domainTo: 0, cracked: 0, t: 0, room: null,
  // the hall made ready as his arena
  plant(room) {
    setupPit(room);
    room.cages = []; room.torches = [];
    for (const a of [-1.1, 1.1]) room.torches.push(pitTorch(PIT_BACK + a));
    this.room = room; this.domain = this.domainTo = 0; this.cracked = 0; this.t = 0;
    this.pillars = DM_PILLARS.map(([x, y], i) => new DmPillar(PIT.cx + x, PIT.cy + y, i));
    room.things.push(...this.pillars);
    room.goal = { ground: g => this.drawGround(g), marks: g => this.drawMarks(g), over: g => this.drawOver(g), lights: add => this.lights(add) };
  },
  // the shadows he can use now: { k: 'lane', ... } on the floor, with the pillar that throws it
  shadows() { return this.domain > 0.5 ? [] : this.pillars.filter(p => !p.fallen).map(p => p.shadow()); },
  // the nearest standing pillar to a point
  nearest(q, live = true) { let best = null, bd = 1e9; for (const p of this.pillars) { if (live && p.fallen) continue; const d = dist(p, q); if (d < bd) { bd = d; best = p; } } return best; },
  // a point inside a shadow (along it from the pillar)
  inShadow(L, along = 0.6) { return { x: L.x + Math.cos(L.ang) * L.len * along, y: L.y + Math.sin(L.ang) * L.len * along }; },
  update(dt) {
    this.t += dt;
    this.domain = chase(this.domain, this.domainTo, 0.9, dt);
    for (const p of this.pillars) p.step(dt);
    // nobody walks through a pillar, standing or fallen
    const B = G.boss, list = [G.player, ...G.allies, ...G.enemies].filter(e => e && !e.dead && !e.absent && (e.z || 0) < 40);
    for (const e of list) for (const p of this.pillars) p.push(e, e === B || (B && e === B.body));
  },
  // a lane he cuts or rolls along, stopped short at the first fallen pillar in its way (they are cover)
  clip(L) {
    let len = L.len;
    const c = Math.cos(L.ang), n = Math.sin(L.ang);
    for (const p of this.pillars) {
      if (!p.fallen || p.t < p.fallT) continue;
      for (let f = 0; f < len; f += 12) {
        const x = L.x + c * f, y = L.y + n * f;
        if (p.blocks(x, y, 4)) { len = Math.max(40, f); break; }
      }
    }
    return { ...L, len };
  },
  drawGround(g) {
    // the pillars' shadows lie on the floor first (and go as the domain floods the hall)
    const L = PixLayer.begin(g), a = 1 - this.domain;
    if (a > 0.02) for (const p of this.pillars) p.drawShadow(L, a);
    if (this.domain > 0.01) dmLake(L, this.domain, this.t);
    L.end();
    if (this.domain > 0.01) dmSky(g, this.domain, this.t);
    const b = G.boss;
    if (b && b.type === 'demon' && b.drawReflections) b.drawReflections(g);
  },
  drawMarks(g) { const b = G.boss; if (b && b.type === 'demon') b.body.fx.ground(g); },
  drawOver(g) { const b = G.boss; if (b && b.type === 'demon') { b.body.fx.over(g); b.drawOver(g); } },
  lights(add) { if (this.domain > 0.2) add({ x: PIT.cx, y: PIT.cy - 600, z: 200, r: 1400, col: [255, 60, 70], a: 0.2 * this.domain }); },
};

class DmPillar {
  constructor(x, y, i) { Object.assign(this, { x, y, i, r: DM_HALL_K.r, z: 0, thing: true, fallen: false, fallT: 0.9, t: 0, fa: 0, hp: DM_HALL_K.hp, noPool: true, team: 'prop' }); }
  update() {}
  step(dt) { if (this.fallen) this.t += dt; }
  shadow() { return { k: 'lane', x: this.x, y: this.y, ang: DM_SUN, len: DM_HALL_K.shadow, w: DM_HALL_K.shadowW, pillar: this }; }
  // falling the way it's cut (the angle along the floor)
  fall(ang) { if (this.fallen) return; this.fallen = true; this.fa = ang; this.t = 0; }
  // where it lies once down: a lane from its base the length of the pillar
  lying() { return { k: 'lane', x: this.x, y: this.y, ang: this.fa, len: DM_HALL_K.high * 0.95, w: this.r * 1.6 }; }
  blocks(x, y, r = 0) { return Shape.hits(this.lying(), { x, y, r }); }
  // keeps a body out of it
  push(e, big) {
    const r = (e.r || 16) * (big ? 0.7 : 1);
    if (!this.fallen || this.t < this.fallT) {
      const dx = e.x - this.x, dy = e.y - this.y, d = Math.hypot(dx, dy), m = this.r + r;
      if (d < m && d > 0.01) { e.x = this.x + dx / d * m; e.y = this.y + dy / d * m; }
      return;
    }
    const L = this.lying(), c = Math.cos(L.ang), n = Math.sin(L.ang), dx = e.x - L.x, dy = e.y - L.y, along = dx * c + dy * n, perp = -dx * n + dy * c, m = L.w / 2 + r;
    if (along > -r && along < L.len + r && Math.abs(perp) < m) { const s = perp >= 0 ? 1 : -1, k = m - Math.abs(perp); e.x += -n * s * k; e.y += c * s * k; }
  }
  drawShadow(L, a) {
    if (this.fallen) return;
    const s = this.shadow(), c = Math.cos(s.ang), n = Math.sin(s.ang), P = (f, q) => dmScr(s.x + c * f - n * q, s.y + n * f + c * q), w = s.w / 2;
    const col = dmPx([4, 4, 10], 0.42 * a), soft = dmPx([4, 4, 10], 0.22 * a);
    L.poly([P(0, -w * 0.9), P(s.len, -w * 1.08), P(s.len, w * 1.08), P(0, w * 0.9)], soft);
    L.poly([P(0, -w * 0.72), P(s.len * 0.97, -w * 0.9), P(s.len * 0.97, w * 0.9), P(0, w * 0.72)], col);
  }
  draw(ctx) {
    const L = PixLayer.begin(ctx), [X, Y] = dmScr(this.x, this.y), R = Math.round(this.r * ART_S), H = Math.round(DM_HALL_K.high * ART_S);
    // (see-through while the hunter, the boss or a shadow is behind it)
    const by = e => e && !e.dead && e.y < this.y - 4 && Math.abs(e.x - this.x) < this.r + 46 && (this.y - e.y) * TILT < DM_HALL_K.high * 0.95;
    const seen = !this.fallen && (by(G.player) || by(G.boss) || G.allies.some(by)), A = seen ? 0.38 : 1;
    const S = ['#07070b', '#0e0f15', '#171922', '#222532', '#303446', '#454b62', '#5f6680'].map(h => dmPx(hexRGB(h), A));
    const crack = DmHall.cracked, hot = DmHall.room && G.boss && G.boss.type === 'demon' && G.boss.act >= 2;
    // the plinth
    L.oval(X, Y + 2, R + 6, (R + 6) * TILT, S[0]); L.oval(X, Y, R + 5, (R + 5) * TILT, S[2]); L.oval(X, Y - 3, R + 4, (R + 4) * TILT, S[3]);
    if (!this.fallen || this.t < this.fallT) {
      // standing, or on its way down: the shaft from its base to its top, which tips over along fa
      const k = this.fallen ? smooth(clamp(this.t / this.fallT, 0, 1)) * (Math.PI / 2) * 0.98 : 0, tx = Math.cos(this.fa) * Math.sin(k), ty = Math.sin(this.fa) * Math.sin(k), tu = Math.cos(k);
      const top = dmScr(this.x + tx * DM_HALL_K.high, this.y + ty * DM_HALL_K.high, tu * DM_HALL_K.high), n = Math.max(1, Math.round(Math.hypot(top[0] - X, top[1] - (Y - 4)))), cut = this.fallen ? 0.06 : 0;
      for (let i = 0; i <= n; i++) {
        const f = i / n, x = Math.round(lerp(X, top[0], f)), y = Math.round(lerp(Y - 4, top[1], f));
        if (f < cut) continue;
        // lit from the left by the moon: a bright edge, then the body going dark to the right
        for (let j = -R; j <= R; j++) {
          const q = j / R, v = q < -0.82 ? 5 : q < -0.55 ? 4 : q < -0.1 ? 3 : q < 0.5 ? 2 : q < 0.85 ? 1 : 0;
          const fl = Math.abs(j) % 9 === 0 && q > -0.8 ? -1 : 0;
          L.dot(x + j, y, S[clamp(v + fl, 0, 6)]);
        }
        // the cracks from his transformation, glowing a little
        if (crack > 0 && hot && hash2(this.i, Math.floor(f * 40), 7) > 0.86) { const cx = x + Math.round((hash2(this.i, Math.floor(f * 12), 3) - 0.5) * R * 1.4); L.dot(cx, y, dmPx(DM_COL.red, crack * 0.8)); }
      }
      L.end();
      return;
    }
    // down: lying along the floor, broken in three, with the top a little apart
    const Lg = this.lying(), c = Math.cos(Lg.ang), nn = Math.sin(Lg.ang), w = Lg.w / 2;
    for (let f = 0; f < Lg.len; f += 2) {
      if (f > Lg.len * 0.38 && f < Lg.len * 0.4 || f > Lg.len * 0.72 && f < Lg.len * 0.75) continue;
      const [x, y] = dmScr(this.x + c * f, this.y + nn * f, w * 0.9);
      for (let j = -Math.round(w * TILT * ART_S); j <= w * ART_S * 0.9; j++) L.dot(x, y + j, S[j < -2 ? 4 : j < 3 ? 3 : j < 8 ? 2 : 1]);
    }
    L.end();
  }
}

// the red lake: the floor goes under it, darkest far off, rippling, with the moon's road across it
function dmLake(L, k, t) {
  const x0 = Math.round((PIT.cx - PIT.R - 40) * ART_S), x1 = Math.round((PIT.cx + PIT.R + 40) * ART_S);
  for (let X = x0; X < x1; X++) {
    const gx = X / ART_S - PIT.cx, half = Math.sqrt(Math.max(0, (PIT.R + 30) ** 2 - gx * gx));
    const Y0 = Math.round(scrY(0, PIT.cy - half) * ART_S), Y1 = Math.round(scrY(0, PIT.cy + half) * ART_S);
    for (let Y = Y0; Y <= Y1; Y++) {
      const f = (Y - Y0) / Math.max(1, Y1 - Y0), wave = Math.sin(X * 0.11 + Y * 0.6 + t * 1.6) + Math.sin(X * 0.05 - Y * 0.3 - t * 1.1);
      // the moon's reflection: flat glints straight down from where it hangs, as wide as the safe road of his last
      // cut across the lake (29 a side), broken into short streaks that drift, with a faint glow either side
      const dx = Math.abs(X - PIT.cx * ART_S) / ART_S, streak = Math.sin(Y * 1.7 + t * 2.4 + Math.sin(X * 0.21 + t) * 0.8);
      const road = dx < 29 * (0.82 + 0.18 * Math.sin(Y * 0.43 + t * 1.3)) && streak > -0.35, glow = !road && dx < 46 && streak > 0.4;
      const c = road ? (dx < 12 && streak > 0.5 ? [255, 120, 110] : [205, 44, 56]) : glow ? [120, 16, 30] : wave > 1.3 ? [90, 10, 22] : [40 + f * 20, 4, 10 + f * 4];
      L.dot(X, Y, dmPx(c, k * (road ? 0.78 : 0.82)));
    }
  }
}
// the sky where the walls were: black going to red at the horizon, the blood moon, and eyes that open
function dmSky(g, k, t) {
  const L = PixLayer.begin(g), cx = Math.round(PIT.cx * ART_S), horizon = Math.round(scrY(0, PIT.cy - PIT.R) * ART_S), top = horizon - Math.round(260 * ART_S);
  for (let Y = top; Y < horizon; Y++) {
    const f = (Y - top) / (horizon - top), c = [10 + f * 70, 2, 8 + f * 10];
    L.row(Math.round((PIT.cx - PIT.R - 60) * ART_S), Y, Math.round((PIT.R * 2 + 120) * ART_S), dmPx(c, k));
  }
  // the moon, huge and low, behind the far edge of the lake
  const MR = Math.round(110 * ART_S * (0.6 + 0.4 * k)), MY = horizon - Math.round(70 * ART_S);
  for (let y = -MR; y <= MR; y++) {
    const w = Math.round(Math.sqrt(MR * MR - y * y));
    for (let x = -w; x <= w; x++) {
      if (MY + y >= horizon) continue;
      const d = Math.hypot(x, y) / MR, spot = hash2((x + 400) >> 2, (y + 400) >> 2, 5) > 0.82;
      L.dot(cx + x, MY + y, dmPx(d > 0.94 ? [255, 120, 110] : spot ? [170, 20, 34] : [214 - d * 40, 34, 44], k));
    }
  }
  // eyes across the sky, opening slowly
  for (const e of DmHall.eyes || []) {
    const o = smooth(clamp(e.open, 0, 1)), X = cx + Math.round(e.x * ART_S), Y = top + Math.round(e.y * ART_S), W = Math.round(e.w * ART_S), H = Math.max(0, Math.round(W * 0.35 * o));
    for (let y = -H; y <= H; y++) { const w = Math.round(W * Math.sqrt(1 - (y / (H + 0.5)) ** 2)); L.row(X - w, Y + y, w * 2 + 1, dmPx([255, 210, 120], k * o)); }
    if (H > 1) { const px = X + Math.round(Math.cos(e.look || 0) * W * 0.3), py = Y + Math.round(Math.sin(e.look || 0) * H * 0.3); L.oval(px, py, Math.max(1, W * 0.18), Math.max(1, H * 0.7), dmPx([20, 4, 6], k)); }
  }
  L.end();
}
