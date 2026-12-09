'use strict';
// Camera: follow, zoom punch (a spring), screen shake. Works in projected screen space.

const BASE_ZOOM = 1.05;

const Cam = {
  x: 0, y: 0, zoom: BASE_ZOOM, want: BASE_ZOOM,
  loose: false,                    // past the top or bottom of the room, or on its way back
  pz: 0, pv: 0,                     // zoom punch spring (fraction of zoom)
  sa: 0, st: 0, sd: 1, ox: 0, oy: 0, // shake amplitude, time left, duration, current offset
  jx: 0, jy: 0, jt: 0,              // the shake's jitter, held a moment (picked 40 times a second, not every frame)
  kx: 0, ky: 0, kvx: 0, kvy: 0,     // the kick: a spring pushed along the line of a blow, which settles back

  // Linear decay over `dur`. A weaker shake never cuts a stronger one short.
  shake(a, dur = 0.3) {
    a *= G.settings ? clamp((G.settings.shake ?? 100) / 100, 0, 1) : 1;   // (SCREEN SHAKE in Options)
    const cur = this.st > 0 ? this.sa * this.st / this.sd : 0;
    if (a >= cur) { this.sa = a; this.st = this.sd = dur; }
  },

  // Kick the view along a blow (ang: its direction on the ground, the way the struck thing is driven), about a pixels
  // at most; it springs back in about a tenth of a second.
  kick(ang, a) {
    a *= G.settings ? clamp((G.settings.shake ?? 100) / 100, 0, 1) : 1;
    this.kvx += Math.cos(ang) * a * 24; this.kvy += Math.sin(ang) * TILT * a * 24;
  },

  // Kick the zoom spring. The peak is roughly `a` (0.03 = 3% closer).
  punch(a) { this.pv += a * 16; },

  snap(x, y, zoom = BASE_ZOOM) {
    this.kx = this.ky = this.kvx = this.kvy = 0;
    this.x = x; this.y = y; this.zoom = this.want = zoom; this.pz = this.pv = 0; this.loose = false;
  },

  // tx, ty: the screen-space point to follow. room: clamp to its floor and back wall when given (only
  // to its sides, with freeY).
  update(rdt, tx, ty, zoom, room, freeY = false) {
    this.pv += (-110 * this.pz - 14 * this.pv) * rdt;
    this.pz += this.pv * rdt;
    this.want = chase(this.want, zoom, 5, rdt);
    this.zoom = this.want * (1 + this.pz);
    const k = 1 - Math.exp(-7.5 * rdt);
    this.x += (tx - this.x) * k;
    if (!room) this.y += (ty - this.y) * k;
    else {
      // the floor and its back wall, with a little of what lies around them
      const hw = VW / 2 / this.zoom, hh = VH / 2 / this.zoom, y1 = room.H * TILT;
      const minX = hw - 130, maxX = room.W + 130 - hw, minY = hh - 290, maxY = y1 + 110 - hh;
      this.x = minX > maxX ? room.W / 2 : clamp(this.x, minX, maxX);
      const inY = v => (minY > maxY ? (y1 - 140) / 2 : clamp(v, minY, maxY));
      // it glides back inside, instead of jumping
      this.y += ((this.loose && !freeY ? inY(ty) : ty) - this.y) * k;
      if (freeY) this.loose = true;
      else if (this.loose) this.loose = Math.abs(inY(this.y) - this.y) > 0.5;
      if (!this.loose) this.y = inY(this.y);
    }
    this.st = Math.max(0, this.st - rdt);
    const a = this.st > 0 ? this.sa * this.st / this.sd : 0;
    if ((this.jt -= rdt) <= 0) { this.jt = 1 / 40; this.jx = rand(-1, 1); this.jy = rand(-1, 1); }
    this.kvx += (-420 * this.kx - 30 * this.kvx) * rdt; this.kx += this.kvx * rdt;
    this.kvy += (-420 * this.ky - 30 * this.kvy) * rdt; this.ky += this.kvy * rdt;
    this.ox = this.jx * a + this.kx;
    this.oy = this.jy * a + this.ky;
  },

  apply(ctx) {
    ctx.translate(VW / 2 + this.ox, VH / 2 + this.oy);
    ctx.scale(this.zoom, this.zoom);
    ctx.translate(-this.x, -this.y);
  },

  // A point in the logical view (mouse) to the ground point under it.
  toGround(mx, my) {
    const sx = (mx - VW / 2) / this.zoom + this.x, sy = (my - VH / 2) / this.zoom + this.y;
    return fromScr(sx, sy);
  },
};
