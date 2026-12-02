'use strict';
// Ground space. Every gameplay position is a point on the floor (x, y) plus a height z, in ground
// units. The camera faces the back wall and looks down at the floor: x runs across the screen, y
// runs toward the viewer and is foreshortened by TILT, height goes straight up the screen.
// Distances and angles are measured on the ground, so a circle on the ground is exactly the ellipse
// (r, r × TILT) drawn for it.
//   screen x = x,  screen y = y × TILT − z

const TILT = 0.62;
const scrX = (x, y) => x;
const scrY = (x, y, z = 0) => y * TILT - z;
const depthOf = e => e.y;                   // larger is nearer the viewer

// The ground point under screen point (sx, sy) (at height z).
const fromScr = (sx, sy, z = 0) => ({ x: sx, y: (sy + z) / TILT });

// Draw in ground coordinates around (x, y): the callback draws as if looking straight down.
function onGround(ctx, x, y, fn, z = 0) {
  ctx.save();
  ctx.translate(scrX(x, y), scrY(x, y, z));
  ctx.scale(1, TILT);
  fn();
  ctx.restore();
}

// Hit shapes. The same object is used to test a hit and to draw its telegraph, so what is drawn is
// exactly what hits. A target is hit when any part of its body circle (t.r) is inside the shape.
const Shape = {
  circle: (x, y, r) => ({ k: 'circle', x, y, r }),
  cone: (x, y, ang, span, r) => ({ k: 'cone', x, y, ang, span, r }),
  lane: (x, y, ang, len, w) => ({ k: 'lane', x, y, ang, len, w }),
  // part of a ring, from r0 out to r: standing nearer than r0 is safe (span TAU: the whole ring)
  band: (x, y, ang, span, r0, r) => ({ k: 'band', x, y, ang, span, r0, r }),

  hits(s, t) {
    // (something long, like the serpent, is hit anywhere along its body)
    if (t.segs) return t.segs.some(q => Shape.hits(s, q));
    const dx = t.x - s.x, dy = t.y - s.y, tr = t.r || 0;
    if (s.k === 'circle') return Math.hypot(dx, dy) < s.r + tr;
    if (s.k === 'cone') {
      const d = Math.hypot(dx, dy);
      if (d > s.r + tr) return false;
      if (d < tr + 4) return true;
      return Math.abs(angDiff(s.ang, Math.atan2(dy, dx))) < s.span / 2 + Math.asin(Math.min(1, tr / d));
    }
    if (s.k === 'band') {
      const d = Math.hypot(dx, dy);
      if (d > s.r + tr || d < s.r0 - tr) return false;
      return s.span >= TAU - 0.001 || Math.abs(angDiff(s.ang, Math.atan2(dy, dx))) < s.span / 2 + Math.asin(Math.min(1, tr / Math.max(1, d)));
    }
    if (s.k === 'lane') {
      const c = Math.cos(s.ang), n = Math.sin(s.ang);
      const along = dx * c + dy * n, perp = -dx * n + dy * c;
      // (how far the body's middle is outside the strip, so a body by one of its corners has to really reach it)
      const ex = Math.max(0, -along, along - s.len), ey = Math.max(0, Math.abs(perp) - s.w / 2);
      return tr > 0 ? Math.hypot(ex, ey) < tr : along > 0 && ex === 0 && ey < s.w / 2 && Math.abs(perp) < s.w / 2;
    }
    return false;
  },

  // k: wind-up progress 0..1. style 'solid' for the strike that lands next, 'next' for a faint
  // outline of the one after it.
  draw(ctx, s, k, color = '255,50,40', style = 'solid') {
    drawWarning(ctx, s, k, color, style);   // fx/marks.js
  },
};

// Length from (x, y) along a ground angle until the room's edge (minus a margin).
function rayToEdge(x, y, ang, margin = 0) {
  const c = Math.cos(ang), s = Math.sin(ang), R = G.room;
  let t = 1e9;
  if (c > 1e-6) t = Math.min(t, (R.W - margin - x) / c);
  if (c < -1e-6) t = Math.min(t, (margin - x) / c);
  if (s > 1e-6) t = Math.min(t, (R.H - margin - y) / s);
  if (s < -1e-6) t = Math.min(t, (margin + 10 - y) / s);
  return Math.max(0, t);
}
