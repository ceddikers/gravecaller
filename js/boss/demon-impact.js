'use strict';
// Three of Vorn's moves made clearer to look at (user, 2026-12-07: "idk the difference of crown and stop", "the sword
// should slam into the ground for sword spine and look impacted"). Loaded after demon-raid.js.
//
// - Sword Spine: the greatsword is driven deep into the floor, and the floor shows it: a crater with a lit far wall, red
//   cracks running out and cooling, rock thrown up, dust rolling out, a white flash where the point went in.
// - Time Stop: the world goes grey while time is stopped. He leaves a frozen afterimage at each place he cuts from, and
//   each cut hangs in the air white. When time starts again the colour comes back in a flash and all of it breaks at once.
// - Crown of Swords: the twelve swords come down as streaks of gold, a gold thread runs from each to him while it stands,
//   and he sits in a gold shell. Each sword you break snaps its thread; the shell shatters when the last one goes.

// ---------------------------------------------------------------- a crater and what is thrown out of it
const DMI = {
  // floor colours of the crater: the pit, the far wall (moonlit), the near wall (in shadow), the broken lip
  pit: [6, 3, 8], far: [82, 50, 64], near: [26, 12, 22], lip: [132, 96, 108], edge: [34, 16, 26], crack: [10, 4, 8],
};
function dmCrater(T, x, y, r, o = {}) {
  const rx = r * ART_S, ry = rx * TILT, seed = rand(99), px = [];
  for (let j = Math.floor(-ry * 1.3); j <= Math.ceil(ry * 1.3); j++) for (let i = Math.floor(-rx * 1.3); i <= Math.ceil(rx * 1.3); i++) {
    const a = Math.atan2(j / ry, i / rx), d = Math.hypot(i / rx, j / ry) + (hash2(i + 31, j + 31, seed) - 0.5) * 0.14 + Math.sin(a * 5 + seed) * 0.06;
    if (d > 1.1) continue;
    px.push([i, j, d < 0.42 ? 'pit' : d < 0.8 ? (j < 0 ? 'far' : 'near') : d < 1.0 ? 'lip' : 'edge']);
  }
  // cracks out across the floor: jagged, each with a branch or two, red-hot at first
  const cracks = [], n = o.cracks || 9;
  for (let c = 0; c < n; c++) {
    let a = c / n * TAU + rand(-0.25, 0.25), d = r * 0.9, X = Math.cos(a) * d, Y = Math.sin(a) * d;
    const pts = [[X, Y]], len = r * rand(1.6, 2.6);
    while (d < len) { a += rand(-0.35, 0.35); const s = rand(14, 26); X += Math.cos(a) * s; Y += Math.sin(a) * s; d += s; pts.push([X, Y]); if (rand() < 0.18) cracks.push({ pts: [[X, Y], [X + Math.cos(a + 0.8) * 30, Y + Math.sin(a + 0.8) * 30], [X + Math.cos(a + 0.5) * 52, Y + Math.sin(a + 0.5) * 52]], w: 0 }); }
    cracks.push({ pts, w: 1 });
  }
  // rock thrown up out of the pit, and dust rolling out over the floor
  const rocks = [...Array(o.rocks || 16)].map(() => { const a = rand(TAU), v = rand(120, 360); return { x: x + Math.cos(a) * r * 0.4, y: y + Math.sin(a) * r * 0.4, u: 4, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vu: rand(260, 560), s: rand() < 0.3 ? 3 : 2, down: -1 }; });
  const dust = [...Array(o.dust || 14)].map((_, i) => { const a = i / (o.dust || 14) * TAU + rand(-0.2, 0.2); return { a, v: rand(140, 240), r: rand(16, 26) }; });
  const life = o.life || 4.5;
  return T.fx.addLive({ life, crater: true,
    step(T2, dt, h) {
      for (const k of rocks) {
        if (k.down >= 0) { k.down += dt; continue; }
        k.vu -= 980 * dt; k.x += k.vx * dt; k.y += k.vy * dt; k.u += k.vu * dt;
        if (k.u <= 0) { k.u = 0; if (k.vu < -220) { k.vu *= -0.25; k.vx *= 0.4; k.vy *= 0.4; } else k.down = 0; }
      }
    },
    ground(L, T2, h) {
      const fade = clamp((life - h.t) / 1.0, 0, 1), [X, Y] = dmScr(x, y), C = { pit: DMI.pit, far: DMI.far, near: DMI.near, lip: DMI.lip, edge: DMI.edge };
      for (const [i, j, k] of px) L.dot(X + i, Y + j, dmPx(C[k], fade * (k === 'edge' ? 0.7 : 1)));
      // the cracks: black, with red light in them that cools to nothing
      const heat = Math.max(0, 1 - h.t / 2.4), grow = clamp(h.t / 0.12, 0, 1);
      for (const c of cracks) {
        const m = Math.max(1, Math.round(c.pts.length * grow));
        for (let q = 1; q < m; q++) {
          const [A0, B0] = dmScr(x + c.pts[q - 1][0], y + c.pts[q - 1][1]), [A1, B1] = dmScr(x + c.pts[q][0], y + c.pts[q][1]);
          L.line(A0, B0, A1, B1, dmPx(DMI.crack, fade));
          if (c.w) L.line(A0, B0 + 1, A1, B1 + 1, dmPx(DMI.crack, fade * 0.6));
          if (heat > 0) L.line(A0, B0 - 1, A1, B1 - 1, dmPx(q / m < heat ? DM_COL.hot : DM_COL.red, heat * (1 - q / c.pts.length * 0.6) * fade));
        }
      }
      // the bottom of the pit still glows a moment
      if (heat > 0) L.oval(X, Y, rx * 0.3, ry * 0.3, dmPx(DM_COL.red, heat * 0.55));
      // dust rolling out, low and wide
      const dk = clamp(h.t / 1.6, 0, 1);
      if (dk < 1) for (const p of dust) {
        const d = r * 0.6 + p.v * smooth(dk) * 1.2, [A, B] = dmScr(x + Math.cos(p.a) * d, y + Math.sin(p.a) * d, 8 + dk * 14);
        L.oval(A, B, p.r * (0.6 + dk) * ART_S * 0.5, p.r * (0.6 + dk) * ART_S * 0.3, dmPx(DM_COL.dust, (1 - dk) * 0.45));
      }
      // rock in the air and on the floor
      for (const k of rocks) {
        const a = k.down < 0 ? 1 : clamp(1 - (k.down - 1.5) / 0.8, 0, 1); if (a <= 0) continue;
        const [A, B] = dmScr(k.x, k.y, k.u);
        L.row(A - 1, B - 1, k.s, dmPx(DMI.lip, a)); L.row(A - 1, B, k.s, dmPx(DMI.near, a)); if (k.s > 2) L.row(A - 1, B + 1, k.s, dmPx(DMI.pit, a));
        if (k.u > 2) { const [S, Z] = dmScr(k.x, k.y); L.dot(S, Z, dmPx(DM_COL.black, a * 0.5)); }
      }
    },
    over(L, T2, h) {
      // the flash where it struck, and a ring of light thrown out low
      const [X, Y] = dmScr(x, y);
      if (h.t < 0.2) { const k = h.t / 0.2; L.oval(X, Y, rx * (0.6 + k * 0.6), ry * (0.6 + k * 0.6), dmPx(DM_COL.pale, (1 - k) * 0.9)); L.oval(X, Y - 6, 6, 14 * (1 - k) + 4, dmPx([255, 255, 255], 1 - k)); }
    } });
}

// ---------------------------------------------------------------- Sword Spine: the plunge and the blade driven in
{
  const A = DM_ACTS.spine, ev = A.ev, last = ev.findIndex(e => e[0] === 3.0 && /stick/.test(String(e[1])));
  // a line of light down onto him as he falls, so you see him come
  ev.push([2.62, T => {
    T.fx.addLive({ life: 0.42, fragile: true,
      over(L, T2, h) {
        const k = h.t / 0.42, [X, Y] = dmScr(T2.x, T2.y, (T2.z || 0) + 80), [X1, Y1] = dmScr(T2.x, T2.y, (T2.z || 0) + 520);
        for (let j = -2; j <= 2; j++) L.line(X + j, Y, X1 + j, Y1, dmPx(j ? DM_COL.red : DM_COL.pale, (j ? 0.35 : 0.8) * (1 - Math.abs(j) / 3) * Math.min(1, k * 3)));
      } });
  }]);
  // the blow: the greatsword goes in point first and deep, shakes in the floor, and stays a while before it comes apart
  if (last >= 0) ev[last] = [3.0, T => {
    const w = dmHeld(T), C = { x: T.x + Math.cos(T.dir) * 26, y: T.y + Math.sin(T.dir) * 26 };
    dmCrater(T, C.x, C.y, 88, { cracks: 11, rocks: 22, dust: 18 });
    T.fx.ring(C.x, C.y, 20, 260, 0.5, 'pale'); T.fx.spark({ x: C.x, y: C.y, u: 10 }, 26, 1.6);
    dmShake(T, 12, 0.5); dmSnd(T, 'dmFall');
    if (!w) return;
    T.arms.stick(w, C, 0.06); w.u = w.L * 0.5;
    const d0 = { ...w.d };
    T.fx.addLive({ life: 2.4, fragile: false,
      step(T2, dt, h) { const k = Math.max(0, 1 - h.t / 0.7), q = Math.sin(h.t * 70) * 0.09 * k * k; w.d = vaUnit({ x: d0.x + q * Math.cos(T2.dir + 1.57), y: d0.y + q * Math.sin(T2.dir + 1.57), u: d0.u }); w.side = vaSide(w.d); } });
    T.arms.unmake(w, 2.3);
  }];
  ev.sort((a, b) => a[0] - b[0]);
}

// ---------------------------------------------------------------- Time Stop: grey world, frozen afterimages, white cuts
{
  const A = DM_ACTS.stop;
  const S0 = A.stop[0], S1 = A.stop[1];
  // how the picture is graded through it: drained to grey as time stops, back in a flash when it starts again
  Vorn.prototype.lens = function () {
    if (this.state !== 'move' || this.move !== 'stop' || this.staged) return undefined;
    const t = this.body.t;
    if (t < S0 - 0.12) return undefined;
    if (t < S0 + 0.05) { const k = (t - (S0 - 0.12)) / 0.17; return { sat: lerp(1.12, 0.1, smooth(k)), dim: 1 + 0.55 * Math.sin(Math.PI * k) }; }
    if (t < S1) return { sat: 0.1, dim: 0.86 };
    if (t < S1 + 0.45) { const k = (t - S1) / 0.45; return { sat: lerp(1.7, 1.12, k), dim: lerp(1.9, 1, smooth(k)) }; }
    return undefined;
  };
  DM_WARN.pale = '235,240,255';
  // the moment time stops: a ring of white thrown out across the floor
  A.ev.push([S0 - 0.08, T => { T.fx.ring(T.x, T.y, 20, 1100, 0.45, 'pale'); T.fx.ring(T.x, T.y, 10, 620, 0.35, 'pale'); T.frozen = []; }]);
  // each cut: what he was is left where he stood, the cut and its warning hang white
  for (const e of A.ev) {
    if (!(e[0] >= 0.7 && e[0] < S1 - 0.2)) continue;
    const f = e[1];
    e[1] = T => {
      if (T.rig && T.rig.J) (T.frozen || (T.frozen = [])).push({ J: dmCopyJ(T.rig.J, 0, 0), m: { ...T.m }, ang: T.ang, x: T.x, y: T.y });
      const nl = T.fx.lines.length, nm = T.fx.marks.length;
      f(T);
      for (const l of T.fx.lines.slice(nl)) l.pale = true;
      for (const k of T.fx.marks.slice(nm)) k.col = 'pale';
      T.fx.slash(T.x, T.y, 40, T.dir - 1.2, T.dir + 1.2, 120, { w: 16, life: 0.3, col: 'pale' });
    };
  }
  // time starts again: every afterimage breaks apart
  A.ev.push([S1, T => {
    for (const q of T.frozen || []) { T.fx.spark({ x: q.x, y: q.y, u: 50 }, 22, 1.4); T.fx.burst(q.x, q.y, 40, 12, 0.8); T.fx.ring(q.x, q.y, 10, 90, 0.35, 'pale'); }
    T.frozen = null;
  }]);
  A.ev.sort((a, b) => a[0] - b[0]);
  // the afterimages, pale and still, drawn with his other bodies
  const b0 = DmFx.prototype.bodies;
  DmFx.prototype.bodies = function (g) {
    b0.call(this, g);
    const T = this.T; if (!T || !T.frozen || !T.rig.J) return;
    T.frozen.forEach((q, i) => pixMon(g, q.J, 'A', T.art, { rig: dmOwnRig(T.rig, q), yaw: q.ang, m: q.m, alpha: 0.78, tint: { color: '#14101c', a: 0.3 }, cue: 'frozen' + i, fast: true }));
  };
  // a frozen cut: white, with light running along it
  const draw0 = dmLineDraw;
  dmLineDraw = function (L, l) {
    if (!l.pale || l.cut) return draw0(L, l);
    const g = Math.min(1, l.t / l.grow), [X0, Y0] = dmScr(l.x0, l.y0, l.u), [X1, Y1] = dmScr(lerp(l.x0, l.x1, g), lerp(l.y0, l.y1, g), l.u);
    L.line(X0, Y0 - 1, X1, Y1 - 1, dmPx(DM_COL.pale, 0.35)); L.line(X0, Y0, X1, Y1, dmPx([255, 255, 255], 0.95)); L.line(X0, Y0 + 1, X1, Y1 + 1, dmPx(DM_COL.pale, 0.35));
    const s = (l.t * 0.8) % 1, [SX, SY] = [Math.round(lerp(X0, X1, s)), Math.round(lerp(Y0, Y1, s))];
    L.oval(SX, SY, 3, 2, dmPx([255, 255, 255], 0.9));
  };
}

// ---------------------------------------------------------------- Crown of Swords: gold falling, gold threads, a gold shell
{
  const A = DM_ACTS.crown, i0 = A.ev.findIndex(e => e[0] === 0.9);
  const f = A.ev[i0][1];
  A.ev[i0][1] = T => {
    f(T);
    const h = (T.fx.live || []).filter(q => q.crown).pop(); if (!h) return;
    const { spots, sw, up } = h, step0 = h.step, over0 = h.over, was = up.slice();
    h.step = function (T2, dt, q) {
      step0.call(this, T2, dt, q);
      // each sword landing: a ring of gold and a shower of it
      if (!q.landed && q.t >= 0.6) { q.landed = true; for (const p of spots) { T2.fx.ring(p.x, p.y, 6, 70, 0.35, 'pale'); T2.fx.spark({ x: p.x, y: p.y, u: 6 }, 6, 0.9); } dmShake(T2, 7, 0.3); }
      // a broken one: its thread snaps back to it, shards fly
      up.forEach((u, i) => { if (was[i] && !u) { was[i] = false; T2.fx.spark({ ...spots[i], u: 50 }, 18, 1.3); T2.fx.ring(spots[i].x, spots[i].y, 4, 60, 0.3, 'pale'); } });
      // the last one: the shell breaks
      if (q.dead || !up.some(Boolean)) { if (!q.shattered) { q.shattered = true; T2.fx.ring(T2.x, T2.y, 20, 240, 0.5, 'pale'); T2.fx.spark({ x: T2.x, y: T2.y, u: (T2.z || 0) + 50 }, 40, 1.8); } }
    };
    const GOLD = [255, 206, 96], GLOW = [255, 244, 196];
    h.over = function (L, T2, q, g) {
      // falling: a column of gold light down onto each spot, the sword riding down it
      if (q.t < 0.75) for (let i = 0; i < spots.length; i++) {
        const p = spots[i], k = clamp(q.t / 0.6, 0, 1), fade = q.t < 0.6 ? 1 : 1 - (q.t - 0.6) / 0.15, [X, Y] = dmScr(p.x, p.y), [X1, Y1] = dmScr(p.x, p.y, 520);
        for (let j = -2; j <= 2; j++) L.line(X + j, Y, X1 + j, Y1, dmPx(j ? GOLD : GLOW, fade * (j ? 0.32 - Math.abs(j) * 0.08 : 0.75) * (0.4 + 0.6 * k)));
        if (q.t >= 0.6) L.oval(X, Y, 14 * (1 + (q.t - 0.6) * 8), 6 * (1 + (q.t - 0.6) * 8), dmPx(GLOW, fade * 0.8));
      }
      if (over0) over0.call(this, L, T2, q, g);
      if (q.t < 0.6) return;
      const n = up.filter(Boolean).length / spots.length, fl = 0.75 + 0.25 * Math.sin(q.t * 9), H = (T2.z || 0);
      // threads of gold from each standing sword to him, with beads of light running along them toward him
      const [CX, CY] = dmScr(T2.x, T2.y, H + 110);
      for (let i = 0; i < spots.length; i++) {
        if (!up[i]) continue;
        const p = spots[i], [X, Y] = dmScr(p.x, p.y, 50), [BX, BY] = dmScr(p.x, p.y);
        L.line(X, Y, CX, CY, dmPx(GLOW, fl * 0.7)); L.line(X, Y + 1, CX, CY + 1, dmPx(GOLD, fl * 0.4));
        for (let b = 0; b < 2; b++) { const s = (q.t * 1.1 + i / spots.length + b * 0.5) % 1; L.oval(Math.round(lerp(X, CX, s)), Math.round(lerp(Y, CY, s)), 2, 1.5, dmPx(GLOW, 0.95)); }
        // a gold glow round its foot: these are the ones to break
        const pu = 0.6 + 0.4 * Math.sin(q.t * 6 + i);
        L.oval(BX, BY, 12, 5, dmPx(GOLD, 0.35 * pu)); L.oval(BX, BY, 6, 2.5, dmPx(GLOW, 0.5 * pu));
      }
      if (!n) return;
      // the shell round him: three bright rings, one above the other, turning
      const R = 58 * ART_S;
      for (const [hu, rr] of [[40, 0.75], [105, 1], [170, 0.75]]) {
        const [BX, BY] = dmScr(T2.x, T2.y, H + hu);
        for (let k = 0; k < 90; k++) {
          const a = k / 90 * TAU, sh = 0.5 + 0.5 * Math.sin(a * 3 - q.t * 4 + hu);
          L.dot(Math.round(BX + Math.cos(a) * R * rr), Math.round(BY + Math.sin(a) * R * rr * TILT), dmPx(sh > 0.7 ? GLOW : GOLD, (0.2 + 0.6 * sh) * (0.35 + 0.65 * n)));
        }
      }
      // and a crown of gold over his head, a point for each sword still standing
      const [KX, KY] = dmScr(T2.x, T2.y, H + 196), kr = 22 * ART_S;
      for (let k = 0; k < 60; k++) { const a = k / 60 * TAU; L.dot(Math.round(KX + Math.cos(a) * kr), Math.round(KY + Math.sin(a) * kr * 0.32), dmPx(GOLD, 0.9)); }
      for (let i = 0; i < spots.length; i++) {
        if (!up[i]) continue;
        const a = i / spots.length * TAU + q.t * 0.8, x = Math.round(KX + Math.cos(a) * kr), y = Math.round(KY + Math.sin(a) * kr * 0.32), front = Math.sin(a) > 0;
        L.line(x, y, x, y - 11, dmPx(front ? GLOW : GOLD, front ? 1 : 0.55)); L.line(x + 1, y, x + 1, y - 7, dmPx(GOLD, front ? 0.8 : 0.4)); L.dot(x, y - 12, dmPx(GLOW, front ? 1 : 0.5));
      }
    };
  };
}
