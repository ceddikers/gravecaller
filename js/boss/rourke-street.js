'use strict';
// Rourke's street: where the D-rank exam is now taken. An empty street at night, closed in by the fronts of
// shut-up shops: clapboard and posts, dark windows (a few still lit), doors, signboards with nothing left on them.
// The floor is packed dirt with two pairs of wagon ruts worn across it, hoof prints and pebbles. Lanterns hang on
// the walls. Warm, dusty light against his violet.

ROOM_ART.street = {
  floor: ['#1d1610', '#281e16', '#33271c', '#3f3123', '#4d3c2b', '#604c37'],
  wall: ['#140f0c', '#22190f', '#352718', '#4c3822', '#6a4f31', '#8f7250'],
  amb: [0.7, 0.64, 0.84], light: [255, 196, 128], rim: '#ffd9a8',
  flame: ['#8a4a1a', '#f0b060', '#fff2d0'], shaft: '#ffe0b0', mist: '#3e3450',
  moss: ['#2a2018', '#3a2c20', '#4a3a2a'], cloth: ['#0c0a08', '#1e1a14', '#383024'],
  gold: ['#2e1a08', '#6a4214', '#ad7a26', '#e2b04e', '#ffe08e'],
};

// smooth value noise, for the dirt
function rkNoise(x, y, s, k) {
  const X = Math.floor(x / s), Y = Math.floor(y / s), u = smooth(x / s - X), v = smooth(y / s - Y);
  return lerp(lerp(hash2(X, Y, k), hash2(X + 1, Y, k), u), lerp(hash2(X, Y + 1, k), hash2(X + 1, Y + 1, k), u), v);
}
const RK_LIT = ['#2a1608', '#4a2a10', '#7a4a1c', '#b07030'].map(h => packRGB(...hexRGB(h)));

ROUND_LOOK.street = {
  // shop fronts between posts: clapboard, a window (some lit) or a door, and a blank signboard over each
  wall(u, z, top) {
    const W = 104, n = Math.floor(u / W), m = modp(u, W) - W / 2, am = Math.abs(m), kind = hash2(n, 5);
    // the posts, square, lit down one side
    if (am > 46) return z < 6 ? 0.2 : 0.5 + (m > 0 ? 0.16 - (am - 46) * 0.02 : -0.12 + (am - 46) * 0.02) + (hash2(u, z >> 3, 4) > 0.94 ? -0.12 : 0);
    // the boardwalk's edge along the foot of the wall
    if (z < 7) return z === 6 ? 0.62 : 0.16 + (modp(u, 23) < 1 ? -0.1 : 0);
    // the signboard, and the shadow of the awning under it
    const sb = top - 26, st = top - 13;
    if (z >= sb && z <= st && am < 40) return z === sb || z === st || am > 38 ? 0.2 : 0.56 + (hash2(n, z >> 2, 9) - 0.5) * 0.1 + (modp(m + 40, 19) < 1 ? -0.16 : 0);
    if (z > sb - 4 && z < sb) return 0.08;
    // a window, a door, or boards nailed over where a window was
    if (kind < 0.55 && am < 23 && z > 26 && z < 58) {
      if (am > 20 || z < 29 || z > 55) return 0.66 - (z > 55 ? 0.1 : 0);
      if (Math.abs(m) < 1.2 || Math.abs(z - 42) < 1.2) return 0.58;
      if (hash2(n, 6) > 0.62) { const k = clamp(Math.floor((1 - Math.hypot(m / 24, (z - 40) / 20)) * 4.6 + hash2(u, z, 3) * 0.6), 0, 3); return [RK_LIT[k]]; }
      return 0.03 + (z > 50 ? 0.04 : 0) + (hash2(u, z, 2) > 0.985 ? 0.2 : 0);
    }
    if (kind >= 0.55 && kind < 0.82 && am < 15 && z < 52) {
      if (am > 12 || z > 49) return 0.64;
      const panel = (z > 10 && z < 26) || (z > 30 && z < 46);
      return panel && am < 9 ? (am > 7.6 || z === 11 || z === 31 ? 0.14 : 0.3) : 0.24 + (am === 9 ? 0.1 : 0);
    }
    if (kind >= 0.82 && am < 24 && z > 24 && z < 60) {
      const b = Math.floor((z - 24) / 9);
      if ((z - 24) % 9 === 0) return 0.06;
      return 0.46 + (hash2(n, b, 7) - 0.5) * 0.16 + (Math.abs(m - (b % 2 ? 9 : -11)) < 1 ? -0.2 : 0);
    }
    // clapboard: long boards laid one over the next, each lit along its lower lip
    const row = Math.floor(z / 6), fz = z % 6;
    if (fz === 0) return 0.1;
    return 0.33 + (fz === 1 ? 0.12 : 0) + (hash2(n, row, 3) - 0.5) * 0.1 + (hash2(u >> 1, row, 8) > 0.93 ? -0.08 : 0) + (modp(u + row * 37, 61) < 1 ? -0.14 : 0);
  },
  // packed dirt: two pairs of wagon ruts across it, hoof prints and pebbles
  floor({ gx, gy, px, py }) {
    let v = 0.36 + rkNoise(gx, gy * 1.6, 70, 5) * 0.14 + rkNoise(gx, gy * 1.6, 18, 6) * 0.08 + (hash2(px, py, 7) - 0.5) * 0.06;
    for (const r of [-158, -126, 126, 158]) {
      const dd = Math.abs(gy - r - Math.sin(gx / 150 + r) * 7);
      if (dd < 5) v -= 0.18 * (1 - dd / 5); else if (dd < 8) v += 0.06;
    }
    const n = hash2(px, py, 8);
    if (n > 0.982) v += 0.2; else if (n < 0.02) v -= 0.16;
    // hoof prints: small dark crescents along the street
    const hx = Math.round(gx / 46), hy = Math.round(gy / 38), hp = hash2(hx, hy, 12);
    if (hp > 0.78) { const ex = gx - hx * 46 - (hp - 0.9) * 40, ey = gy - hy * 38, e = Math.hypot(ex / 7, ey / 5); if (e < 1 && ey > -2) v -= 0.12; }
    return v;
  },
  kinds: [['rubble', 16], ['crack', 12], ['tuft', 12], ['bone', 4], ['skull', 2]],
};

// ---- High Noon (his last stand): the same street at midday. Sun-bleached dirt and boards, the windows dark glass
// with the sun on them, the lanterns out. When the bell goes the sun spreads out across the street from its middle,
// pixel by pixel, over the street at night; when it's over the night comes back in over it the same way.
ROOM_ART.streetNoon = {
  ...ROOM_ART.street,
  floor: ['#4e3b28', '#6c543b', '#8b7052', '#a98d6a', '#c6aa85', '#e6cfa6'],
  wall: ['#2a1e14', '#4a3623', '#6e5237', '#947352', '#bb9a71', '#e6ca9e'],
  amb: [1.0, 0.95, 0.86], light: [255, 240, 210], rim: '#fff2d2', shaft: '#fff4dc', mist: '#b8a080',
};
ROUND_LOOK.streetNoon = {
  ...ROUND_LOOK.street,
  // no lamp in any window by day: dark glass, with the sun caught in a corner of some
  wall(u, z, top, s1) {
    const v = ROUND_LOOK.street.wall(u, z, top, s1);
    if (!Array.isArray(v)) return v;
    const m = modp(u, 104) - 52;
    return 0.1 + (z > 50 ? 0.05 : 0) + (Math.abs(m + 13 - (z - 30) * 0.5) < 1.6 && z < 50 ? 0.62 : 0);
  },
};

const RkNoon = {
  k: 0, to: 0, time: 1.4, room: null,
  // Paints the street at midday beside the street at night, and works out the order the sun spreads in (nearest the
  // middle first, the walls last, with a ragged edge). Done as the fight is set up, so the bell never hitches.
  prep(room) {
    this.room = null;
    if (!room.def || room.def.art !== 'street' || !room.pit) return;
    // (every street is the same street, so it's painted once and kept for the next fight)
    if (this.baked) room.set = this.baked;
    else {
      const { K } = (this.baked = roomArt(room)), day = bakeRound(room, ROOM_ART.streetNoon, ROUND_LOOK.streetNoon).K, w = K.w, h = K.h;
      this.K = K; this.img = K.g.getImageData(0, 0, w, h); this.px = new Uint32Array(this.img.data.buffer);
      this.night = this.px.slice(); this.day = new Uint32Array(day.g.getImageData(0, 0, w, h).data.buffer);
      const D = (this.D = 320), R = 1250, when = new Uint16Array(w * h), count = new Uint32Array(D + 2);
      for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
        const gx = (px + K.ox + 0.5) / ART_S - PIT.cx, gy = (py + K.oy + 0.5) / ART_S / TILT - PIT.cy;
        const d = Math.hypot(gx, gy) + (rkNoise(px, py * 1.6, 34, 21) - 0.5) * 130 + (rkNoise(px, py * 1.6, 10, 22) - 0.5) * 40 + (hash2(px, py, 23) - 0.5) * 14;
        const k = clamp(Math.floor(Math.max(0, d) / R * D), 0, D); when[py * w + px] = k; count[k + 1]++;
      }
      for (let k = 1; k < D + 2; k++) count[k] += count[k - 1];
      this.first = count.slice(); this.order = new Uint32Array(w * h);
      const next = count.slice(); for (let i = 0; i < w * h; i++) this.order[next[when[i]]++] = i;
    }
    room.art = { ...ROOM_ART.street, amb: [...ROOM_ART.street.amb], light: [...ROOM_ART.street.light] };
    this.room = room; this.reset();
  },
  // the sun comes out (to 1) or goes in (to 0), over sec seconds
  set(to, sec = 1.4) { this.to = to; this.time = sec; },
  get on() { return !!this.room && this.k > 0; },
  update(dt) {
    const r = this.room;
    if (!r || r !== G.room) return;
    if (this.k !== this.to) this.k = this.to > this.k ? Math.min(this.to, this.k + dt / this.time) : Math.max(this.to, this.k - dt / this.time);
    // (buckets up to `want` show the day)
    const want = this.k >= 1 ? this.D : Math.floor(easeOut(this.k) * this.D) - 1, P = this.px, O = this.order, F = this.first;
    if (want > this.done) for (let n = F[this.done + 1]; n < F[want + 1]; n++) { const i = O[n]; P[i] = this.day[i]; }
    else if (want < this.done) for (let n = F[want + 1]; n < F[this.done + 1]; n++) { const i = O[n]; P[i] = this.night[i]; }
    if (want !== this.done) { this.done = want; this.K.g.putImageData(this.img, 0, 0); }
    // the light keeps up with it: the street brightens to white-gold, and the lanterns gutter out
    const s = smooth(clamp(easeOut(this.k) * 1.2, 0, 1)), A = r.art, N = ROOM_ART.street, Y = ROOM_ART.streetNoon;
    A.amb = N.amb.map((v, i) => lerp(v, Y.amb[i], s)); A.light = N.light.map((v, i) => lerp(v, Y.light[i], s));
    for (const n of ['rim', 'shaft', 'mist']) A[n] = s > 0.5 ? Y[n] : N[n];
    for (const t of r.torches) t.lit = clamp(1 - this.k * 1.8, 0, 1);
  },
  // back to night at once (the fight starting again)
  reset() {
    const r = this.room;
    if (!r) return;
    this.k = this.to = 0; this.done = -1; this.px.set(this.night); this.K.g.putImageData(this.img, 0, 0);
    Object.assign(r.art, { amb: [...ROOM_ART.street.amb], light: [...ROOM_ART.street.light], rim: ROOM_ART.street.rim, shaft: ROOM_ART.street.shaft, mist: ROOM_ART.street.mist });
    for (const t of r.torches) t.lit = 1;
  },
};
