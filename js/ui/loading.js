'use strict';
// The loading screen (the user asked for one, 2026-12-05). Building a gate's floor (its layout, its painted floor and
// walls, its light) takes a few seconds. Entering a gate or going down a floor now shows this card first, and the
// floor is painted a little each frame behind it (pixel/rooms.js bakeKennelSteps, pixel/floor-art.js buildSteps), so
// the page stays alive: a bar fills as each room is done, and the gate's motes on the card swirl round the portal and
// scatter from the mouse (the user's idea: something to play with while it loads). A click sends out a ripple.

const LOAD = { budget: 12, most: 400, motes: 70, push: 110, ring: 78 };   // budget: ms of building each frame

const Loading = {
  on: null,   // { title, sub, col, fn, f, job, motes, t, rip }

  // what: { title, sub, col }. fn: the work, started once the card has been drawn.
  go(what, fn) {
    this.on = { ...what, fn, f: 0, job: null, t: 0, rips: [], motes: this.motes(), last: performance.now() };
    G.toast = null;
  },
  // Work that goes on a little each frame (gen yields, and yields 'room' as each part is done); then finish
  work(gen, finish, total) { if (this.on) this.on.job = { gen, finish, total: Math.max(1, total), done: 0 }; },

  // Each frame, before anything else
  step() {
    const L = this.on;
    if (!L) return false;
    const now = performance.now(), dt = Math.min(0.1, (now - L.last) / 1000);
    L.last = now; L.t += dt;
    this.play(L, dt);
    if (L.job) {
      // as much building as fits in this frame
      // (and never more than `most` steps, should the clock not move: a headless check, a frozen tab)
      const t0 = performance.now();
      for (let n = 0; n < LOAD.most && performance.now() - t0 < LOAD.budget; n++) {
        const r = L.job.gen.next();
        if (r.done) { this.on = null; L.job.finish(); G.fade = 1; return true; }
        if (r.value === 'room') L.job.done++;
      }
      return true;
    }
    // two frames to put the card up, then the work: either all of it now, or a job that runs from the next frame
    if (++L.f < 3) return true;
    L.fn();
    if (this.on === L && !L.job) { this.on = null; G.fade = 1; }
    return true;
  },

  // ---------------------------------------------------------------- the card's motes

  motes() {
    const out = [];
    for (let i = 0; i < LOAD.motes; i++) {
      const a = Math.random() * TAU, r = LOAD.ring * (0.6 + Math.random() * 0.9);
      out.push({ x: Math.cos(a) * r, y: Math.sin(a) * r * 0.9, vx: 0, vy: 0, home: r, spin: (0.4 + Math.random() * 0.5) * (i % 5 ? 1 : -1), hot: i % 3 === 0 });
    }
    return out;
  },
  // Each mote circles the portal; the mouse pushes them away, and they drift back to their orbit
  play(L, dt) {
    const cx = VW / 2, cy = VH / 2 - 40, m = Input.mouse, mx = m.x - cx, my = m.y - cy;
    if (m.lp) { L.rips.push({ x: mx, y: my, t: 0 }); m.lp = false; Sfx.play('ui', 0.3); }
    for (const q of L.rips) q.t += dt;
    L.rips = L.rips.filter(q => q.t < 0.8);
    for (const p of L.motes) {
      const r = Math.hypot(p.x, p.y) || 1, a = Math.atan2(p.y, p.x);
      // round the ring, and pulled back to its own radius
      p.vx += (-Math.sin(a) * p.spin * 60 + Math.cos(a) * (p.home - r) * 2.2) * dt;
      p.vy += (Math.cos(a) * p.spin * 60 + Math.sin(a) * (p.home - r) * 2.2) * dt;
      // the mouse
      const dx = p.x - mx, dy = p.y - my, d = Math.hypot(dx, dy);
      if (d < LOAD.push && d > 0.1) { const k = (1 - d / LOAD.push) * 900 * dt; p.vx += dx / d * k; p.vy += dy / d * k; }
      // a click's ripple
      for (const q of L.rips) { const ex = p.x - q.x, ey = p.y - q.y, e = Math.hypot(ex, ey), front = q.t * 320; if (Math.abs(e - front) < 24 && e > 0.1) { p.vx += ex / e * 40; p.vy += ey / e * 40; } }
      p.vx *= Math.pow(0.12, dt); p.vy *= Math.pow(0.12, dt);
      p.x += p.vx * dt; p.y += p.vy * dt;
    }
  },

  // A gate as the card shows it
  gate(id, red) {
    const g = GATES[id], deep = !red && typeof deepOpen === 'function' && deepOpen(G.save, id) && !!G.settings.deep;
    return { title: (red ? 'RED ' : '') + g.name.toUpperCase(), sub: red ? 'RED GATE  -  ONE FLOOR, THEN ITS BOSS' : `${g.rank}  -  ${deep ? 'FLOOR 3' : 'FLOOR 1'}`, col: red ? RED.col : (ROADS[id] && ROADS[id].glow) || '#4a9cff' };
  },
  exam(id) { const E = EXAMS[id]; return { title: (E.place || E.name).toUpperCase(), sub: `${E.name.toUpperCase()}`, col: '#ffd27a' }; },

  draw() {
    const L = this.on;
    if (!L) return;
    uiStart();
    const cx = VW / 2, cy = VH / 2 - 40, m = Input.mouse, near = clamp(1 - (Math.hypot(m.x - cx, m.y - cy) - 60) / 260, 0, 1);
    box(0, 0, VW, VH, '#020309');
    // the gate's light, brighter as the mouse comes near it
    glow(ctx, cx, cy, 260, L.col, 0.2 + near * 0.08);
    glow(ctx, cx, cy, 80 + Math.sin(L.t * 2) * 6, L.col, 0.32 + near * 0.15);
    // ripples
    for (const q of L.rips) {
      const r = q.t * 320, a = 1 - q.t / 0.8;
      for (let i = 0; i < 32; i++) { const t = i / 32 * TAU; box(Math.round(cx + q.x + Math.cos(t) * r) - 2, Math.round(cy + q.y + Math.sin(t) * r * 0.9) - 2, 4, 4, `rgba(255,255,255,${(a * 0.9).toFixed(2)})`); }
    }
    // the motes, square, two sizes
    for (const p of L.motes) {
      const s = p.hot ? 4 : 2, fast = Math.min(1, Math.hypot(p.vx, p.vy) / 260);
      box(Math.round(cx + p.x) - s / 2, Math.round(cy + p.y) - s / 2, s, s, fast > 0.3 || p.hot ? '#ffffff' : L.col);
    }
    txt(L.title, cx, VH / 2 + 140, 28, '#ffffff', 'center', 800, 6);
    txt(L.sub, cx, VH / 2 + 172, 12, '#b8ccec', 'center', 700, 3);
    // how much of the floor is built
    const k = L.job ? L.job.done / L.job.total : 0, bw = 280, by = VH / 2 + 202;
    box(cx - bw / 2 - 2, by - 2, bw + 4, 10, '#0c1028');
    box(cx - bw / 2, by, Math.round(bw * k / 2) * 2, 6, L.col);
    txt(L.job ? 'BUILDING THE FLOOR' : 'ENTERING', cx, by + 34, 11, 'rgba(180,205,255,0.6)', 'center', 700, 4);
  },
};
