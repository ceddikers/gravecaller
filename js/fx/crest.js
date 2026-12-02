'use strict';
// Rings that run out along the floor: from a bell, from a blade. Each hits whatever its crest passes
// over, once. An enemy's is marked in red for as long as it runs, with the same shapes that hit.

// Whether a point is on the floor, at least m from its edge.
const onFloor = (x, y, m = 4) => (G.room.floor ? Floor.inWalk(x, y, m) : G.room.pit ? (x - PIT.cx) ** 2 + (y - PIT.cy) ** 2 < (PIT.R - m) ** 2 : x > m && y > m + 6 && x < G.room.W - m && y < G.room.H - m);

const CREST = { foe: ['#f4fffa', '#8ff0d8', '#2c9c94', '#12505c'], ally: ['#f4ecff', '#a88cff', '#4a24c0', '#12083a'] };

class FloorRing {
  // o: team, x, y, r (where it starts), far (where it stops), speed, w (how far either side of the crest
  // it hits), tall (the crest, in art pixels), gap (an angle it leaves open), span (how wide), blow(t)
  // (hits one target, and returns whether it landed), each(ring, dt)
  constructor(o) {
    Object.assign(this, { z: 0, t: 0, dead: false, hits: new Set(), w: 19, tall: 4, gap: null, gapW: 0.36, light: o.team === 'ally' ? [90, 70, 200] : [60, 170, 150] }, o);
    this.shapes = this.bands();
  }
  // Only the parts of it that are on the floor.
  bands() {
    const N = 60, on = [], out = [], half = TAU / N / 2;
    for (let i = 0; i < N; i++) {
      const a = i / N * TAU;
      on.push(onFloor(this.x + Math.cos(a) * this.r, this.y + Math.sin(a) * this.r) && (this.gap === null || Math.abs(angDiff(this.gap, a)) > this.gapW));
    }
    const band = (a, span) => Shape.band(this.x, this.y, a, span, Math.max(1, this.r - this.w), this.r + this.w), s0 = on.indexOf(false);
    if (s0 < 0) return [band(0, TAU)];
    for (let i = 1, run = 0; i <= N; i++) {
      if (on[(s0 + i) % N]) run++; else if (run) { out.push(band((s0 + i - 1 - (run - 1) / 2) / N * TAU, run * half * 2)); run = 0; }
    }
    return out;
  }
  update(dt) {
    this.t += dt; this.r += this.speed * dt;
    if (this.r > this.far) { this.dead = true; return; }
    const B = this.shapes = this.bands();
    for (const t of hostilesOf(this.team)) {
      if (t.dead || this.hits.has(t) || (t.z || 0) > (this.high || 60) || Math.abs(dist(this, t) - this.r) > this.w + t.r) continue;
      const at = { x: t.x, y: t.y, r: t.r * 0.45 };      // only its feet count: a ring is thin
      if (B.some(s => Shape.hits(s, at)) && this.blow(t)) this.hits.add(t);
    }
    if (this.each) this.each(this, dt);
    if (Math.random() < dt * 30) {
      const a = rand(TAU), x = this.x + Math.cos(a) * this.r, y = this.y + Math.sin(a) * this.r;
      if (onFloor(x, y)) FX.bit(x, y, { z: 6, vx: Math.cos(a) * 60, vy: Math.sin(a) * 60, vz: rand(40, 130), grav: 500, life: 0.4, cols: (this.cols || CREST[this.team]).slice(0, 3) });
    }
  }
  drawMark(ctx) {
    if (this.team !== 'ally') for (const s of this.shapes) Shape.draw(ctx, s, 1);
    this.crest(ctx);
  }
  draw() {}
  // A low wall of water with foam along the top, or of black flame. It is drawn with the floor, so it
  // never crosses anyone's body.
  crest(ctx) {
    const L = PixLayer.begin(ctx), al = this.team === 'ally', tick = Math.floor(G.time * 14), C = (this.cols || CREST[this.team]).map(PK), up = Water.on ? Water.height : 0;
    const low = al ? clamp((this.far - this.r) / (this.far * 0.3), 0.25, 1) : 1;
    for (const s of this.shapes) {
      const n = Math.max(2, Math.ceil(s.span * this.r * ART_S / 2));
      for (let i = 0; i <= n; i++) {
        const a = s.ang - s.span / 2 + s.span * i / n, X = Math.round(scrX(this.x + Math.cos(a) * this.r, 0) * ART_S), Y = Math.round(scrY(0, this.y + Math.sin(a) * this.r, up) * ART_S);
        if (al) {
          // tongues: dark at the heart, light at the edge
          const q = hash2(Math.round(a * 46), tick >> 1, 3), h = Math.round((this.tall * (0.45 + q * q * 1.5) + Math.sin(a * 17 + tick * 0.6)) * low);
          for (let j = -1; j <= h; j++) L.row(X - 1, Y - j, j > h * 0.7 ? 1 : 2, C[j >= h ? 1 : j > h * 0.65 ? 2 : j < 0 ? 0 : 3]);
        } else {
          const h = Math.round(this.tall + Math.sin(a * 22 + tick * 0.5) * 1.4 + hash2(Math.round(a * 40), tick >> 1) * 2.6);
          for (let j = -1; j <= h; j++) L.row(X - 1, Y - j, 2, C[j >= h ? 0 : j >= h - 1 ? 1 : j > h * 0.4 ? 2 : 3]);
        }
      }
    }
    L.end();
  }
}
