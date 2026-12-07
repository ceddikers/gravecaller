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

// ---------------------------------------------------------------- every blow lands with something to see
// (user, 2026-12-07: "find any that lacks some sort of special effect and add one"). Most of his moves showed the warning
// fill and then little or nothing as it struck. Now, as any warning strikes, the shape itself is struck in light: a lane
// is cut along its length, a circle bursts, a cone is swept, a band flares. Each in the light of the sword he holds, so
// every sword's blows look like its own; his own night sword keeps his red. Under it, the floor is scorched a moment.
const DMI_SKIP = new Set(['stopcut', 'crownfall', 'spine', 'rdebt', 'burn']);   // (these already have their own landing)
function dmBlowCol(T) {
  const A = T.arms, w = A && A.swords.find(q => q.state === 'held' && VA_GLOW[q.id]);
  const id = w ? w.id : T.boss && VA_GLOW[T.boss.move] ? T.boss.move : null;
  return id ? hexRGB(VA_GLOW[id]) : DM_COL.hot;
}
function dmBlowFx(T, blow, shapes) {
  if (DMI_SKIP.has(blow) || !T.fx.addLive) return;
  const C = dmBlowCol(T), W = [255, 255, 255], D = DM_BLOWS[blow], q = clamp(((D && D.dmg) || 24) / 30, 0.7, 1.8);   // (q: harder blows land bigger)
  for (const s of shapes) {
    if (s.k === 'lane') {
      const c = Math.cos(s.ang), n = Math.sin(s.ang), x1 = s.x + c * s.len, y1 = s.y + n * s.len, hw = Math.max(2, Math.round(s.w * ART_S * 0.24 * q)), nx = -n, ny = c;
      for (let i = 1; i <= 3; i++) T.fx.spark({ x: lerp(s.x, x1, i / 4), y: lerp(s.y, y1, i / 4), u: 20 }, Math.round(3 * q), 0.8 * q);
      T.fx.addLive({ life: 1.0, blowFx: true,
        over(L, T2, h) {
          if (h.t > 0.4) return;
          const head = Math.min(1, h.t / 0.07), a = 1 - smooth(clamp((h.t - 0.07) / 0.33, 0, 1));
          const [X0, Y0] = dmScr(s.x, s.y, 24), [X1, Y1] = dmScr(lerp(s.x, x1, head), lerp(s.y, y1, head), 24), [XE, YE] = dmScr(x1, y1, 24);
          const sl = Math.hypot(XE - X0, YE - Y0) || 1, nX = -(YE - Y0) / sl, nY = (XE - X0) / sl;   // (thick across the lane as it is on screen)
          for (let j = -hw; j <= hw; j++) L.line(Math.round(X0 + nX * j), Math.round(Y0 + nY * j), Math.round(X1 + nX * j), Math.round(Y1 + nY * j), dmPx(Math.abs(j) <= hw / 3 ? W : C, a * (Math.abs(j) <= hw / 3 ? 1 : 0.7 * (1 - Math.abs(j) / (hw + 1)))));
          // a hard one throws the air out to both sides of it
          if (q > 1.15) { const o = (12 + 90 * smooth(clamp(h.t / 0.3, 0, 1))) * q; for (const sd of [-1, 1]) { const [P0, Q0] = dmScr(s.x + nx * o * sd, s.y + ny * o * sd, 10), [P1, Q1] = dmScr(x1 + nx * o * sd, y1 + ny * o * sd, 10); L.line(P0, Q0, P1, Q1, dmPx(C, a * 0.5), 4, Math.floor(h.t * 40)); } }
        },
        ground(L, T2, h) {
          const a = 1 - h.t, [X0, Y0] = dmScr(s.x, s.y), [X1, Y1] = dmScr(x1, y1);
          const sl = Math.hypot(X1 - X0, Y1 - Y0) || 1, nX = -(Y1 - Y0) / sl, nY = (X1 - X0) / sl; for (let j = 0; j < Math.max(1, Math.round(q * 1.5)); j++) L.line(Math.round(X0 + nX * j), Math.round(Y0 + nY * j), Math.round(X1 + nX * j), Math.round(Y1 + nY * j), dmPx(DM_COL.black, a * 0.7)); L.line(X0, Y0 - 1, X1, Y1 - 1, dmPx(C, a * a * 0.6));
        } });
    } else if (s.k === 'circle') {
      const rx = s.r * ART_S, cracks = [...Array(6)].map((_, i) => { const a = i / 6 * TAU + rand(-0.3, 0.3); return [a, s.r * rand(0.5, 0.9), rand(-0.4, 0.4)]; });
      T.fx.spark({ x: s.x, y: s.y, u: 10 }, Math.min(14, 4 + Math.round(s.r / 15)), 1.1);
      T.fx.addLive({ life: 1.1, blowFx: true,
        over(L, T2, h) {
          if (h.t > 0.45) return;
          const [X, Y] = dmScr(s.x, s.y), k = h.t / 0.45;
          if (h.t < 0.14) L.oval(X, Y, rx * (0.5 + h.t * 3), rx * TILT * (0.5 + h.t * 3), dmPx(h.t < 0.05 ? W : C, (1 - h.t / 0.14) * 0.75));
          const R = rx * (0.7 + 0.6 * smooth(k));
          for (let i = 0; i < 64; i++) { const t = i / 64 * TAU; L.dot(Math.round(X + Math.cos(t) * R), Math.round(Y + Math.sin(t) * R * TILT), dmPx(C, (1 - k) * 0.9)); }
        },
        ground(L, T2, h) {
          const a = 1 - h.t / 1.1, [X, Y] = dmScr(s.x, s.y);
          L.oval(X, Y, rx * 0.55, rx * 0.55 * TILT, dmPx(DM_COL.black, a * 0.35));
          for (const [ca, cr, bend] of cracks) {
            const [A0, B0] = dmScr(s.x + Math.cos(ca) * s.r * 0.15, s.y + Math.sin(ca) * s.r * 0.15), m = [s.x + Math.cos(ca + bend * 0.5) * cr * 0.6, s.y + Math.sin(ca + bend * 0.5) * cr * 0.6], [A1, B1] = dmScr(m[0], m[1]), [A2, B2] = dmScr(s.x + Math.cos(ca + bend) * cr, s.y + Math.sin(ca + bend) * cr);
            L.line(A0, B0, A1, B1, dmPx(DM_COL.black, a * 0.8)); L.line(A1, B1, A2, B2, dmPx(DM_COL.black, a * 0.6));
            L.line(A0, B0 - 1, A1, B1 - 1, dmPx(C, a * a * 0.7));
          }
        } });
    } else if (s.k === 'cone') {
      const a0 = s.ang - s.span / 2, a1 = s.ang + s.span / 2, side = rand() < 0.5;
      T.fx.spark({ x: s.x + Math.cos(s.ang) * s.r * 0.7, y: s.y + Math.sin(s.ang) * s.r * 0.7, u: 20 }, 6, 1);
      T.fx.addLive({ life: 0.9, blowFx: true,
        over(L, T2, h) {
          if (h.t > 0.38) return;
          const head = Math.min(1, h.t / 0.08), fade = 1 - smooth(clamp((h.t - 0.08) / 0.3, 0, 1)), n = Math.max(12, Math.round(s.span * s.r * ART_S / 2));
          for (let i = 0; i <= n * head; i++) {
            const f = i / n, a = side ? lerp(a0, a1, f) : lerp(a1, a0, f), tail = clamp(1 - (head - f) * 2.5, 0.25, 1);
            for (let r = 0.55; r <= 1.0; r += 0.09) { const [X, Y] = dmScr(s.x + Math.cos(a) * s.r * r, s.y + Math.sin(a) * s.r * r, 26); L.dot(X, Y, dmPx(r > 0.95 ? W : C, fade * tail * (0.25 + 0.75 * (r - 0.5) * 2))); }
          }
        },
        ground(L, T2, h) {
          const a = 1 - h.t / 0.9, n = Math.max(12, Math.round(s.span * s.r * ART_S / 2));
          for (let i = 0; i <= n; i++) { const t = lerp(a0, a1, i / n), [X, Y] = dmScr(s.x + Math.cos(t) * s.r * 0.97, s.y + Math.sin(t) * s.r * 0.97); L.dot(X, Y, dmPx(DM_COL.black, a * 0.7)); L.dot(X, Y - 1, dmPx(C, a * a * 0.6)); }
        } });
    } else if (s.k === 'band') {
      const full = s.span >= TAU - 0.001, a0 = full ? 0 : s.ang - s.span / 2, sp = full ? TAU : s.span, rm = (s.r0 + s.r) / 2;
      T.fx.addLive({ life: 0.4, blowFx: true,
        over(L, T2, h) {
          const k = h.t / 0.4, n = Math.max(24, Math.round(sp * rm * ART_S / 1.5));
          for (const [rr, col, al] of [[rm, W, 1], [s.r0 + 4, C, 0.6], [s.r - 4, C, 0.6]]) for (let i = 0; i <= n; i++) { const t = a0 + sp * i / n, [X, Y] = dmScr(s.x + Math.cos(t) * rr, s.y + Math.sin(t) * rr, 8); L.dot(X, Y, dmPx(col, (1 - k) * al)); }
        } });
    }
  }
}
{
  const hurt0 = DmFx.prototype.hurt;
  DmFx.prototype.hurt = function (blow, shapes, from) { try { dmBlowFx(this.T, blow, shapes); } catch (e) { /* (an effect never stops a blow) */ } return hurt0.call(this, blow, shapes, from); };
}

// ---------------------------------------------------------------- the Flamberge's wall really burns
// (its fire was black flame on a black floor: you saw a red bar). Tongues of fire in the sword's own orange stand along
// the whole wall, flickering, and flare up each time it burns.
{
  const A = DM_ACTS.flame, e = A.ev.find(q => q[0] === 1.05), f = e[1];
  e[1] = T => {
    f(T);
    const L = T.wall; if (!L) return;
    const n = Math.round(L.len / 8), tongues = [...Array(n)].map((_, i) => ({ d: (i + rand(0.1, 0.9)) / n * L.len, o: rand(-18, 18), ph: rand(TAU), h: rand(38, 84) }));
    const HOT = [255, 236, 150], MID = [255, 140, 40], LOW = [230, 50, 16];
    T.fx.addLive({ life: 3.4, fragile: true,
      step(T2, dt, h) { if (Math.random() < dt * 30) { const k = tongues[Math.floor(rand(n))]; T2.fx.spark({ x: L.x + Math.cos(L.ang) * k.d, y: L.y + Math.sin(L.ang) * k.d, u: k.h * 0.8 }, 1, 0.6); } },
      over(Lr, T2, h) {
        const up = Math.min(1, h.t / 0.25), out = clamp((3.4 - h.t) / 0.5, 0, 1), flare = 1 + 0.6 * Math.max(0, 1 - ((h.t % 0.6) / 0.18));   // (it flares each time it burns)
        for (const k of tongues) {
          const x = L.x + Math.cos(L.ang) * k.d - Math.sin(L.ang) * k.o, y = L.y + Math.sin(L.ang) * k.d + Math.cos(L.ang) * k.o;
          const hh = k.h * up * out * flare * (0.7 + 0.3 * Math.sin(h.t * 13 + k.ph)), [X, Y] = dmScr(x, y), top = Math.round(hh * ART_S);
          for (let j = 0; j < top; j++) {
            const f2 = j / Math.max(1, top), w = Math.max(1, Math.round((1 - f2) * 5)), sway = Math.round(Math.sin(h.t * 9 + k.ph + f2 * 3) * f2 * 2);
            Lr.row(X - Math.floor(w / 2) + sway, Y - j, w, dmPx(f2 < 0.3 ? HOT : f2 < 0.65 ? MID : LOW, (1 - f2 * 0.8) * 0.85));
          }
        }
      },
      ground(Lr, T2, h) {
        // the floor under it glows and is left scorched
        const out = clamp((3.4 - h.t) / 0.5, 0, 1), [X0, Y0] = dmScr(L.x, L.y), [X1, Y1] = dmScr(L.x + Math.cos(L.ang) * L.len, L.y + Math.sin(L.ang) * L.len);
        for (let j = -3; j <= 3; j++) Lr.line(X0, Y0 + j, X1, Y1 + j, dmPx(Math.abs(j) < 2 ? MID : LOW, out * (0.35 - Math.abs(j) * 0.07)));
      } });
  };
}

// ---------------------------------------------------------------- speed leaves a mark
// whenever he moves faster than a hard run (a lunge, a charge, a dash in or out), he leaves afterimages and, on the
// ground, kicks dust from his feet; the moves that already ask for a trail keep theirs
{
  const step0 = DmFx.prototype.step;
  DmFx.prototype.step = function (dt) {
    step0.call(this, dt);
    const T = this.T; if (!T || !T.rig || !T.rig.J || dt <= 0) return;
    const last = this.lastAt, now = { x: T.x, y: T.y }; this.lastAt = now;
    if (!last) return;
    const v = Math.hypot(now.x - last.x, now.y - last.y) / dt;
    if (v < 520 || v > 6000 || T.trailOn) return;   // (a jump of thousands is a teleport, not speed)
    if ((this.speedAcc = (this.speedAcc || 0) + dt) > 0.045) { this.speedAcc = 0; this.trail.push({ J: dmCopyJ(T.rig.J, 0, 0), t: 0, m: { ...T.m }, ang: T.ang, a: 0.5, tint: { color: '#c0182c', a: 0.55 } }); }
    if (!(T.z > 4) && Math.random() < dt * 30) FX.dust && T.real && FX.dust(T.x, T.y, 1, Math.atan2(last.y - now.y, last.x - now.x), { speed: 140 });
  };
}
