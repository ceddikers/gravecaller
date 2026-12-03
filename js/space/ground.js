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

// ---------------------------------------------------------------- where moves take bodies

// A move that carries someone (a step in, a spin across, a slip round, a leap, a lunge) takes its route from where its
// target really is, so nobody ends a move inside anybody. 'close' steps to striking distance and stops short of the
// body; 'through' carries on past it, close by its side, and comes out behind it; 'behind' curves round to its back and
// faces it; 'onto' lands at its edge; 'line' (or nobody there) goes straight, as far as the move goes.
// gap: kept between two bodies; cone: how far off the aim a target can be.
const POS = { gap: 8, cone: 0.8, off: false };   // (off: the old way, for comparing)
const Path = {
  // Whom a move from src aimed along ang is going at: the nearest body ahead within reach, out of list
  target(src, ang, reach, list, cone = POS.cone) {
    let best = null, bs = 1e9;
    for (const e of list) {
      if (!e || e === src || e.dead || e.hidden || e.stone || e.state === 'corpse' || (e.z || 0) > 70) continue;
      const d = dist(src, e) - (e.r || 0), off = Math.abs(angDiff(ang, angTo(src, e)));
      if (d > reach || off > cone) continue;
      const s = d + off * 140;
      if (s < bs) { bs = s; best = e; }
    }
    return best;
  },
  // The route: { x0, y0, cx, cy, x1, y1 } (a curve from where src stands, bent toward cx, cy), face: the way to face at
  // its end. len: how far the move goes on its own; reach: how far it strikes; most: the furthest it may carry.
  plan(src, mode, ang, len, e, reach = 100, most = 220) {
    const r0 = src.r || 20, R = { mode, x0: src.x, y0: src.y, face: ang, e };
    const end = (x, y, cx, cy) => {
      const q = { x, y, r: r0 };
      keepInRoom(q, 2);
      return Object.assign(R, { x1: q.x, y1: q.y, cx: cx === undefined ? (src.x + q.x) / 2 : cx, cy: cy === undefined ? (src.y + q.y) / 2 : cy });
    };
    if (!e || mode === 'line') return end(src.x + Math.cos(ang) * len, src.y + Math.sin(ang) * len);
    const d = dist(src, e), u = angTo(src, e), ux = Math.cos(u), uy = Math.sin(u), body = (e.r || 20) + r0 * 0.8 + POS.gap;
    R.face = u;
    if (mode === 'close' || mode === 'onto') {
      // into striking distance, never into the body (already that close: no more than a shuffle)
      const want = mode === 'onto' ? body : Math.max(body, Math.min(d, body + reach * 0.3)), go = clamp(d - want, 0, most);
      return end(src.x + ux * go, src.y + uy * go);
    }
    // past it on the side the aim leans to
    const side = Math.sign(angDiff(u, ang)) || (hash2(Math.round(src.x), Math.round(src.y), 3) < 0.5 ? 1 : -1), nx = -uy * side, ny = ux * side;
    if (mode === 'through') {
      const past = Math.min(most, Math.max(len, d + body + 24));
      return end(src.x + ux * past + nx * body * 0.3, src.y + uy * past + ny * body * 0.3, e.x + nx * body * 1.2, e.y + ny * body * 1.2);
    }
    // behind: round to its back
    end(e.x + ux * body, e.y + uy * body, e.x + nx * body * 2, e.y + ny * body * 2);
    R.face = Math.atan2(e.y - R.y1, e.x - R.x1);
    return R;
  },
  // A boss that has come to rest inside the hunter (or a decoy of his) eases back out, the way it came. While it is
  // still going fast it carries on through. Not while it holds him, or lands on him on purpose (b.pin), or lies
  // down, and not the serpent, whose long body has its own rules. (Shadows keep themselves out of bosses.)
  bossClear(b, dt) {
    if (POS.off || !b || b.dead || b.hidden || b.gone || b.staged || b.pin || (b.z || 0) > 40 || b.type === 'serpent') return;
    if (['intro', 'dying', 'corpse', 'turn', 'down', 'hold', 'show'].includes(b.state) || b.down) return;
    const P = G.player, B = b.body;
    if (P.wrap) return;
    const vx = (b.x - (b.px === undefined ? b.x : b.px)) / dt, vy = (b.y - (b.py === undefined ? b.y : b.py)) / dt;
    if (Math.hypot(vx, vy) > 260) return;
    for (const o of [P, ...G.decoys]) {
      if (!o || o.dead || o.hidden || (o.z || 0) > 40) continue;
      // (its r is its footprint: he's inside once his middle is in it)
      const dx = b.x - o.x, dy = b.y - o.y, d = Math.hypot(dx, dy), min = (b.r || 20) + (o.r || 16) * 0.5;
      if (d >= min) continue;
      // back the way it came, or straight away from him if it isn't going anywhere
      const v = Math.hypot(vx, vy), ax = v > 5 ? -vx / v : d > 0.01 ? dx / d : -Math.cos(b.ang || 0), ay = v > 5 ? -vy / v : d > 0.01 ? dy / d : -Math.sin(b.ang || 0);
      const k = Math.min(1, 10 * dt) * (min - d), mx = ax * k, my = ay * k;
      if (B && B.base) { B.x += mx; B.y += my; B.base.x += mx; B.base.y += my; if (b.sync) b.sync(); }
      else if (!B) { b.x += mx; b.y += my; }
    }
  },
  // A boss's step: how much of left (the distance it still has to go along dir, from at) it can take without ending
  // inside q. Something it passes beside doesn't stop it. (A move that is meant to go through, or to land on
  // somebody, doesn't ask.)
  keep(me, at, dir, q, left) {
    if (POS.off || !q || left <= 0) return 1e9;
    const dx = q.x - at.x, dy = q.y - at.y, c = Math.cos(dir), n = Math.sin(dir), along = dx * c + dy * n, lat = Math.abs(-dx * n + dy * c);
    const body = (q.r || 16) + (me.r || 20) * 0.75 + POS.gap;
    if (lat >= body || along <= 0) return 1e9;
    return Math.max(0, along - Math.sqrt(body * body - lat * lat)) / left;
  },
  at(R, k) { const a = (1 - k) * (1 - k), b = 2 * k * (1 - k), c = k * k; return { x: a * R.x0 + b * R.cx + c * R.x1, y: a * R.y0 + b * R.cy + c * R.y1 }; },
  dir(R, k) { const p = Path.at(R, Math.max(0, k - 0.03)), q = Path.at(R, Math.min(1, k + 0.03)); return Math.atan2(q.y - p.y, q.x - p.x); },

  // Keeps e from standing inside any of list (its opponents). Something going through one at speed carries on out of
  // the far side; anything else backs out the way it came. Smoothly, a little each step.
  spacing(e, list, dt) {
    if (POS.off || e.dead || e.hidden || (e.z || 0) > 40 || (e.def && e.def.rooted) || e.isBoss) return;
    const vx = (e.x - (e.px === undefined ? e.x : e.px)) / dt, vy = (e.y - (e.py === undefined ? e.y : e.py)) / dt, fast = Math.hypot(vx, vy) > 260;
    for (const o of list) {
      if (!o || o === e || o.dead || o.hidden || (o.z || 0) > 40 || o.state === 'corpse') continue;
      const dx = e.x - o.x, dy = e.y - o.y, d = Math.hypot(dx, dy), min = ((e.r || 20) + (o.r || 20)) * 0.72;
      if (d >= min) continue;
      const k = Math.min(1, 14 * dt) * (min - d);
      // past its middle while going fast: out the far side; otherwise back out
      const through = fast && (dx * vx + dy * vy) > 0, ax = d > 0.01 ? dx / d : Math.cos(e.ang || 0), ay = d > 0.01 ? dy / d : Math.sin(e.ang || 0);
      if (through) { const v = Math.hypot(vx, vy); e.x += vx / v * k * 1.4; e.y += vy / v * k * 1.4; }
      else { e.x += ax * k; e.y += ay * k; }
    }
  },
};
