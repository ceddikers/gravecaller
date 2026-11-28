'use strict';
// Ground space. Every gameplay position is a point on the floor (x, y) plus a height z, in ground
// units. The screen shows the floor tilted: screen y = y × TILT − z. Distances and angles are
// measured on the ground, so a circle on the ground is exactly the ellipse drawn for it.

const TILT = 0.62;
const projY = (y, z = 0) => y * TILT - z;

// Draw in ground coordinates around (x, y): the callback draws as if looking straight down.
function onGround(ctx, x, y, fn, z = 0) {
  ctx.save();
  ctx.translate(x, y * TILT - z);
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

  hits(s, t) {
    const dx = t.x - s.x, dy = t.y - s.y, tr = t.r || 0;
    if (s.k === 'circle') return Math.hypot(dx, dy) < s.r + tr;
    if (s.k === 'cone') {
      const d = Math.hypot(dx, dy);
      if (d > s.r + tr) return false;
      if (d < tr + 4) return true;
      return Math.abs(angDiff(s.ang, Math.atan2(dy, dx))) < s.span / 2 + Math.asin(Math.min(1, tr / d));
    }
    if (s.k === 'lane') {
      const c = Math.cos(s.ang), n = Math.sin(s.ang);
      const along = dx * c + dy * n, perp = -dx * n + dy * c;
      return along > -tr && along < s.len + tr && Math.abs(perp) < s.w / 2 + tr;
    }
    return false;
  },

  // k: wind-up progress 0..1. style 'solid' for the strike that lands next, 'next' for a faint
  // outline of the one after it.
  draw(ctx, s, k, color = '255,50,40', style = 'solid') {
    onGround(ctx, s.x, s.y, () => {
      const path = r => {
        ctx.beginPath();
        if (s.k === 'circle') ctx.arc(0, 0, r, 0, TAU);
        else if (s.k === 'cone') { ctx.moveTo(0, 0); ctx.arc(0, 0, r, s.ang - s.span / 2, s.ang + s.span / 2); ctx.closePath(); }
        else ctx.rect(0, -s.w / 2, r, s.w);
      };
      const size = s.k === 'lane' ? s.len : s.r;
      if (s.k === 'lane') ctx.rotate(s.ang);
      if (style === 'next') {
        ctx.setLineDash([10, 8]);
        ctx.strokeStyle = `rgba(${color},0.35)`; ctx.lineWidth = 2;
        path(size); ctx.stroke();
        return;
      }
      ctx.fillStyle = `rgba(${color},0.13)`; path(size); ctx.fill();
      ctx.fillStyle = `rgba(${color},0.22)`; path(size * clamp(k, 0, 1)); ctx.fill();
      ctx.strokeStyle = `rgba(${color},0.8)`; ctx.lineWidth = 2.5; path(size); ctx.stroke();
    });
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
