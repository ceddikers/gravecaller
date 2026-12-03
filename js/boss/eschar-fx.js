'use strict';
// What Eschar's crystal sword leaves behind, and what its halo does to the floor.
//
// Crystal: nothing just appears. Chips fly off the sword and stick in the floor, frost and cracks run out
// from wherever one lands, and crystals push up out of them, each in its own time. They lean the way
// the cut went. Before they break, they strain.
// Light: cracks of light creep out along the floor first. Then shafts of it stand up out of them, one
// after another, thin out, and lift away.

const ES_ICE = [
  ['#081e28', '#14505c', '#3d9c98', '#8fdccc', '#f2fffa'],
  ['#0a2430', '#1d6470', '#5ab8ac', '#b4eee0', '#ffffff'],
  ['#050f18', '#0c2c3a', '#1c5860', '#4a988f', '#c4f4e6'],   // deep in the clump
  ['#1c1428', '#4a3458', '#8c6c98', '#ccb0d4', '#fff0fa'],   // a few have its fire in them
];
const ES_RAY = { dark: '#5c3426', gold: '#c88a50', pale: '#f2cf94', white: '#fff8e8' };

Object.assign(EsBody.prototype, {
  fxReset() { this.seams = []; this.broken = []; this.beams = []; this.seamN = 0; },

  // ---------------------------------------------------------------- crystal

  // f, s: where the line starts, forward and right of where the move began. a: which way it runs. hold: how
  // long until it breaks, so that it can strain first. shard: one clump round one chip, not a line.
  seam(f, s, a, len, hold = 1.7, shard = false) {
    if (!shard) len *= this.iceLen;
    const p = this.spot(f, s), A = this.dir + a, cx = Math.cos(A), cy = Math.sin(A), seed = this.seamN++ * 37 + 5, J = this.rig.J, h = J.aL[2], k = 70 * AU;
    const from = { x: h.x + J.v.x * k, y: h.y + J.v.y * k, z: Math.max(14, h.u + J.v.u * k) }, S = { ...p, a: A, len, t: 0, hold, seed, nodes: [], cr: [], lines: [], frost: [] };
    const at = (u, v) => ({ x: p.x + cx * u - cy * v, y: p.y + cy * u + cx * v }), H = (i, j) => hash2(i, j, seed);
    // where the chips land: not evenly spaced, not in a straight line, and not all the same size
    const spots = [];
    if (shard) { spots.push([len / 2, 0, 1.25]); for (let i = 0; i < 4; i++) { const g = H(i, 1) * TAU, r = 22 + H(i, 2) * 24; spots.push([len / 2 + Math.cos(g) * r, Math.sin(g) * r, 0.3 + H(i, 3) * 0.35]); } }
    else for (let u = 10, i = 0; u < len - 4; i++) { const big = H(i, 3); spots.push([u, (H(i, 4) - 0.5) * 46, 0.2 + big ** 2.6 * 1.45]); u += 9 + H(i, 5) ** 1.6 * 62; }
    spots.forEach(([u, v, size], i) => {
      const q = at(u, v), d = Math.hypot(q.x - from.x, q.y - from.y), fly = 0.07 + d / 2600 + H(i, 6) * 0.07, t0 = fly;
      S.nodes.push({ ...q, u, v, size, t0 });
      if (!shard || i < 1 || i % 2) this.add({ kind: 'chip', ...from, x0: from.x, y0: from.y, z0: from.z, x1: q.x, y1: q.y, up: 20 + H(i, 7) * 50, big: size > 0.8, life: fly });
      // the clump: tall ones in the middle, and small ones pushed out sideways round them
      const n = Math.round(1.5 + size * 5);
      for (let c = 0; c < n; c++) {
        const g = H(i * 9 + c, 11) * TAU, r = c ? (3 + H(i * 9 + c, 12) * 19) * (0.55 + size * 0.6) : 0, o = { x: q.x + Math.cos(g) * r, y: q.y + Math.sin(g) * r * 0.9 };
        const tall = (c ? 3.5 + H(i * 9 + c, 13) ** 2.2 * 24 : 13 + H(i, 13) * 18) * (0.42 + size * 0.72), out = scrX(Math.cos(g), 0) * (c ? 0.35 + H(i * 9 + c, 14) * 0.95 : 0.15) + (cx * 0.4 + (H(i * 9 + c, 15) - 0.5) * 0.75);
        S.cr.push({ ...o, node: i, h: tall, w: (0.9 + tall * 0.1) * (0.6 + H(i * 9 + c, 16) * 0.85), lean: out * tall, t0: t0 + 0.03 + r * 0.007 + H(i * 9 + c, 17) ** 2 * 0.5, dur: 0.1 + H(i * 9 + c, 18) * 0.3, tone: H(i * 9 + c, 19) < 0.07 ? 3 : c && H(i * 9 + c, 25) < 0.5 ? 2 : c % 2, flip: H(i * 9 + c, 20) < 0.5 ? -1 : 1, id: i * 9 + c });
      }
      for (let c = 0; c < 4 + size * 5; c++) { const g = H(i * 13 + c, 21) * TAU, r = H(i * 13 + c, 22) * (12 + size * 20); S.frost.push({ x: q.x + Math.cos(g) * r, y: q.y + Math.sin(g) * r, r: 1.5 + H(i * 13 + c, 23) * (2.5 + size * 4), t0: t0 + r * 0.006, light: H(i * 13 + c, 24) < 0.4 }); }
      // forks of the crack, running off to either side
      for (let c = 0; c < 2 + size * 2.4; c++) {
        let g = A + (c % 2 ? 1 : -1) * (0.5 + H(i * 7 + c, 31) * 1.2) + (shard ? c * 1.9 : 0), w = { ...q }; const pts = [w], L = 12 + H(i * 7 + c, 32) * 22 * (0.6 + size);
        for (let m = 1; m <= 4; m++) { g += (H(i * 7 + c, 40 + m) - 0.5) * 1.3; w = { x: w.x + Math.cos(g) * L / 4, y: w.y + Math.sin(g) * L / 4 }; pts.push(w); }
        S.lines.push({ pts, t0: t0 + 0.02, dur: 0.14, thin: true });
      }
    });
    // the crack that joins them up
    if (!shard) for (let i = 0; i < S.nodes.length - 1; i++) {
      const a0 = S.nodes[i], a1 = S.nodes[i + 1], pts = [a0];
      for (let m = 1; m < 5; m++) { const q = m / 5; pts.push({ x: lerp(a0.x, a1.x, q) + (H(i, 50 + m) - 0.5) * 13, y: lerp(a0.y, a1.y, q) + (H(i, 60 + m) - 0.5) * 13 }); }
      pts.push(a1); S.lines.push({ pts, t0: Math.min(a0.t0, a1.t0) + 0.03, dur: 0.16 });
    }
    S.cr.sort((m, n) => m.y - n.y);
    this.seams.push(S);
    return S;
  },
  // Breaks one line, or all of them. It goes along the line, not all at once.
  pop(i = 0) { const S = this.seams[i]; if (!S) return; this.seams.splice(i, 1); S.snap = 0; S.gone = new Set(); this.broken.push(S); },
  shatter() { while (this.seams.length) this.pop(0); },
  burst(c, S) {
    const n = Math.min(5, 1 + Math.round(c.h / 8)), T = ES_ICE[c.tone];
    for (let i = 0; i < n; i++) {
      const g = rand(TAU), v = rand(60, 300), up = (i + 0.5) / n;
      this.add({ kind: 'chunk', x: c.x, y: c.y, z: c.h * AU * up * 0.8 + 3, vx: Math.cos(g) * v + Math.cos(S.a) * rand(0, 130), vy: Math.sin(g) * v + Math.sin(S.a) * rand(0, 130), vz: rand(50, 330), size: rand(1.4, 2.2 + c.w * 0.7), rot: rand(TAU), vr: rand(-16, 16), life: rand(0.6, 1.15), T });
    }
    if (c.h > 14) { for (let i = 0; i < 4; i++) this.add({ kind: 'spark', x: c.x, y: c.y, z: rand(8, c.h * AU), vx: rand(-260, 260), vy: rand(-180, 180), vz: rand(20, 320), life: rand(0.15, 0.4), col: '#8fdccc' }); FX.dust(c.x, c.y, 2, null, { color: 'rgba(168,220,212,0.3)', speed: 150, up: 90, size: 12, life: 0.8 }); }
  },

  drawIce(L, at, S, front) {
    const strain = S.snap === undefined ? clamp((S.t - S.hold + 0.55) / 0.55, 0, 1) : 1, tk = Math.floor(G.time * 22);
    for (const c of S.cr) {
      if ((Depth.on ? !Depth.here(c.y) : (c.y > this.y) !== front) || S.t < c.t0) continue;
      const q = (S.t - c.t0) / c.dur, T = ES_ICE[c.tone];
      // it forces its way up in two pushes, a little too far, and settles
      let g = q < 1 ? (q < 0.45 ? 0.5 * easeOut(q / 0.45) : 0.5 + 0.58 * smooth((q - 0.45) / 0.55)) : 1 + 0.08 * Math.exp(-(q - 1) * 5);
      let stump = false;
      if (S.gone && S.gone.has(c.node)) { stump = true; g = 0.24 * clamp(1 - (S.snap - 0.35) * 1.5, 0, 1) * (0.5 + hash2(c.id, 3, S.seed)); }
      const h = c.h * g; if (h < 1.5) continue;
      const jx = strain > 0.15 && !stump ? Math.round((hash2(c.id, tk, 7) - 0.5) * 2.4 * strain) : 0, [x0, y] = at(c.x, c.y, 0), x = x0 + jx, ln = c.lean * g, w = c.w * (0.7 + 0.3 * Math.min(1, g));
      const s = c.flip, tipX = x + ln, tipY = y - h, mx = x + ln * 0.62, my = y - h * 0.6, nx = x + ln * 0.74, ny = y - h * 0.74, base = y + 1;
      const tip = stump ? [[mx - w, my + 1], [mx + w * 0.2, my - 1], [mx + w, my + 2]] : [[mx - w * 1.1 * s, my], [tipX, tipY], [nx + w * 0.8 * s, ny]];
      L.poly([[x - (w * 0.8 + 1) * s, base], [tip[0][0] - s, tip[0][1]], [tip[1][0], tip[1][1] - 2], [tip[2][0] + s, tip[2][1]], [x + (w * 0.9 + 1) * s, base]], PK(T[0]));
      L.poly([[x - w * 0.8 * s, base], tip[0], tip[1], tip[2], [x + w * 0.9 * s, base]], PK(T[1]));
      // a lit face, a middle one, and the hard edge between them
      const rx = mx - w * 0.12 * s, ry = my + h * 0.06;
      if (w > 1.2) L.poly([[x - w * 0.75 * s, base], tip[0], tip[1], [rx, ry], [x - w * 0.1 * s, base]], PK(T[3]));
      if (w > 1.9) { L.poly([[x - w * 0.1 * s, base], [rx, ry], tip[1], [rx + w * 0.42 * s, ry + h * 0.04], [x + w * 0.36 * s, base]], PK(T[2])); L.line(rx, ry, tip[1][0], tip[1][1] + 1, PK(T[4])); }
      if (h > 9 && !stump) L.dot(Math.round(tipX), Math.round(tipY), PK(T[4]));
      // (and there is darkness down at its root)
      if (w > 1.6) L.row(Math.round(x - w * 0.7), Math.round(base) - 1, Math.max(1, Math.round(w * 1.5)), PK(T[1]));
      if (strain > 0.3 && !stump && h > 8 && hash2(c.id, 5) < strain) { const a0 = y - h * 0.2, n = 3; let px = x + ln * 0.2, py = a0; for (let m = 1; m <= n; m++) { const f = 0.2 + m * 0.2, nxp = x + ln * f + (hash2(c.id, m, 8) - 0.5) * w * 1.3, nyp = y - h * f; L.line(px, py, nxp, nyp, PK(tk % 3 ? '#ffffff' : '#ff92b8')); px = nxp; py = nyp; } }
    }
  },

  // ---------------------------------------------------------------- light

  // kind: 'lane' (len, and wide), 'petal' (len, and span across) or 'disc' (len out from the middle).
  // lead: how long its cracks creep along the floor before the light comes up.
  light(kind, x, y, a, len, wide, lead = 0.8, n = 50) {
    const B = { kind, x, y, a, len, wide, lead, t: -lead, lines: [], rays: [], seed: rand(99) }, at = (u, v) => (kind === 'lane' ? { x: x + Math.cos(a) * u - Math.sin(a) * v, y: y + Math.sin(a) * u + Math.cos(a) * v } : { x: x + Math.cos(a + v) * u, y: y + Math.sin(a + v) * u });
    // how far to one side it goes, at u along it
    const half = u => (kind === 'lane' ? wide / 2 : kind === 'petal' ? wide / 2 * Math.sin(Math.PI * Math.min(0.94, 0.12 + 0.8 * (u / len))) : Math.PI);
    const vein = (u0, v0, u1, v1, t0, t1, thin) => { const pts = [], m = Math.max(5, Math.round(Math.abs(u1 - u0) / 9)), k = kind === 'lane' ? 1 : 0.0045, sd = Math.sign(v1 - v0) || 1, ph = rand(TAU), amp = (thin ? 2.5 : 9) * k, curl = thin ? 1.7 : 1; for (let i = 0; i <= m; i++) { const q = i / m; pts.push(at(lerp(u0, u1, thin ? Math.sin(q * 1.45) : q), lerp(v0, v1, thin ? q ** curl : q) + (Math.sin(q * (thin ? 4 : 9) + ph) - Math.sin(ph) * (1 - q)) * amp + (thin ? sd * Math.sin(q * Math.PI) * 4 * k : 0))); } B.lines.push({ pts, t0, t1, thin }); };
    const small = kind === 'disc' && len < 120, main = small ? 5 : kind === 'disc' ? 11 : 1;
    for (let k = 0; k < main; k++) {
      const v0 = kind === 'disc' ? (k + rand(-0.3, 0.3)) / main * TAU : 0, far = len * (kind === 'disc' ? rand(0.6, 0.98) : 0.97);
      vein(8, v0, far, v0, 0, 0.8);
      // smaller ones leave it on both sides, like the veins of a leaf
      for (let i = 1; i < (small ? 3 : 7); i++) { const u = far * (i + rand(-0.3, 0.3)) / 7.5, sd = i % 2 ? 1 : -1, w = small ? 0.7 : kind === 'disc' ? 0.22 : half(Math.min(len, u + len * 0.12)) * 0.85; vein(u, v0, Math.min(len * 0.98, u + len * rand(0.08, 0.15)), v0 + sd * w * rand(0.6, 1), u / len * 0.8, u / len * 0.8 + 0.28, true); }
    }
    for (let i = 0; i < n; i++) {
      // most stand on the cracks, and the rest fill in round them
      let p, d;
      if (i % 5 < 3) { const l = B.lines[Math.floor(Math.random() * B.lines.length)], m = Math.floor(Math.random() * (l.pts.length - 1)), q = Math.random(); p = { x: lerp(l.pts[m].x, l.pts[m + 1].x, q), y: lerp(l.pts[m].y, l.pts[m + 1].y, q) }; d = dist(p, B) / len; } else { const u = len * (kind === 'lane' ? Math.random() : Math.sqrt(Math.random())), v = (Math.random() * 2 - 1) * half(u) * 0.88; p = at(u, v); d = u / len; }
      const big = Math.random() ** 2.4;
      B.rays.push({ ...p, t0: d * (kind === 'disc' ? 0.4 : 0.2) + rand(0.05), h: 22 + big * 92 + rand(22), w: 0.6 + big * 3, life: rand(0.35, 0.6) + big * 0.4 });
    }
    B.rays.sort((p, q) => p.y - q.y);
    B.end = Math.max(...B.rays.map(r => r.t0 + r.life)) + 0.25;
    // its outline, for the glow on the floor
    B.edge = []; const M = 14;
    if (kind === 'disc') for (let i = 0; i < 28; i++) B.edge.push(at(len, i / 28 * TAU)); else { for (let i = 0; i <= M; i++) B.edge.push(at(Math.max(6, len * i / M), half(len * i / M))); for (let i = M; i >= 0; i--) B.edge.push(at(Math.max(6, len * i / M), -half(len * i / M))); }
    this.beams.push(B);
    return B;
  },
  drawLightFloor(L, X, Y) {
    for (const B of this.beams) {
      const p = B.t < 0 ? 1 + B.t / B.lead : 1, up = B.t > 0, old = up ? clamp((B.t - 0.35) / (B.end - 0.4), 0, 1) : 0, tk = Math.floor(G.time * 12);
      for (const [pass, c] of [[0, ES_RAY.dark], [1, up ? ES_RAY.pale : ES_RAY.gold], [2, ES_RAY.white]]) for (const l of B.lines) {
        const go = clamp((p * 1.08 - l.t0) / Math.max(0.01, l.t1 - l.t0), 0, 1) * (l.pts.length - 1), wide = l.thin ? 0 : 1;
        if (go <= 0 || (old > 0.5 && l.thin) || old > 0.92) continue;
        if (pass === 2 && (!up && p < 0.75 || old > 0.45 || (l.thin && !up))) continue;
        for (let i = 0; i < go; i++) {
          const a0 = l.pts[i], a1 = l.pts[i + 1], q = Math.min(1, go - i), x0 = X(a0.x), y0 = Y(a0.y), x1 = lerp(x0, X(a1.x), q), y1 = lerp(y0, Y(a1.y), q);
          if (pass === 1 && !up && hash2(i >> 2, tk >> 1, l.t0 * 99) < 0.07) continue;
          L.line(x0, y0, x1, y1, PK(c));
          const fat = pass === 0 ? wide + 1 : pass === 1 ? (up && old < 0.5 ? wide : 0) : 0;
          for (let m = 1; m <= fat; m++) { L.line(x0, y0 + m, x1, y1 + m, PK(c)); if (pass === 0) L.line(x0, y0 - m, x1, y1 - m, PK(c)); }
        }
      }
    }
  },
  drawLightGlow(g) {
    g.save(); g.globalCompositeOperation = 'lighter';
    for (const B of this.beams) {
      if (B.t < 0) continue;
      const a = easeOut(clamp(B.t / 0.1, 0, 1)) * (1 - smooth(clamp((B.t - 0.15) / 0.75, 0, 1))); if (a < 0.02) continue; const soft = B.len > 300 && B.kind === 'disc' ? 0.4 : 1;
      let mx = 0, my = 0; for (const p of B.edge) { mx += p.x; my += p.y; } mx /= B.edge.length; my /= B.edge.length;
      for (const [k, al] of [[1, 0.17], [0.8, 0.13], [0.52, 0.13]]) { g.fillStyle = `rgba(228,158,104,${(al * a * soft).toFixed(3)})`; g.beginPath(); B.edge.forEach((p, i) => { const x = Math.round(scrX(lerp(mx, p.x, k), 0) * ART_S) * AU, y = Math.round(scrY(0, lerp(my, p.y, k), 0) * ART_S) * AU; if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.fill(); }
    }
    g.restore();
  },
  // Shafts of light: soft, but built from whole pixels and a few flat steps, like the rest of the game.
  drawRays(g, front) {
    if (!this.beams.some(B => B.t > -0.1)) return;
    g.save(); g.globalCompositeOperation = 'lighter';
    const px = AU, snap = v => Math.round(v * ART_S) * AU;
    for (const B of this.beams) for (const r of B.rays) {
      const t = B.t - r.t0; if (t < 0 || t > r.life || (Depth.on ? !Depth.here(r.y) : (r.y > this.y) !== front)) continue;
      const q = t / r.life, grow = easeOut(clamp(t / 0.09, 0, 1)), fade = 1 - smooth(clamp((q - 0.3) / 0.7, 0, 1)), thin = 0.25 + 0.75 * fade, lift = smooth(clamp((q - 0.45) / 0.55, 0, 1)) * r.h * 0.5;
      const x = scrX(r.x, r.y), y = scrY(r.x, r.y, 0), h = r.h * grow;
      for (const [w, col, al, tall] of [[r.w * 2.6 + 2, '206,120,96', 0.075, 0.7], [r.w * 1.15 + 0.5, '240,186,124', 0.13, 0.88], [r.w * 0.34, '255,240,214', 0.36, 1]]) {
        const W = Math.max(1, Math.round(w * thin * 2)), N = 7;
        for (let j = 0; j < N; j++) {
          // brightest at the floor, and gone by the top, where it is narrower
          const y0 = Math.round(lift + h * tall * j / N), y1 = Math.round(lift + h * tall * (j + 1) / N), Wj = Math.max(1, Math.round(W * (1 - j / N * 0.8)));
          if (y1 <= y0) continue;
          g.fillStyle = `rgba(${col},${(al * fade * (1 - j / N) ** 1.25).toFixed(3)})`;
          g.fillRect(snap(x) - Math.floor(Wj / 2) * px, snap(y) - y1 * px, Wj * px, (y1 - y0) * px);
        }
      }
    }
    g.restore();
  },

  fxWorld(dt) {
    for (const S of this.seams) if (S.t > S.hold - 0.5 && Math.random() < dt * 26) { const c = S.cr[Math.floor(Math.random() * S.cr.length)]; this.add({ kind: 'chunk', x: c.x, y: c.y, z: rand(4, c.h * AU * 0.8), vx: rand(-60, 60), vy: rand(-40, 40), vz: rand(10, 120), size: 1, rot: rand(TAU), vr: rand(-9, 9), life: 0.5, T: ES_ICE[c.tone] }); }
    for (const S of this.broken) {
      S.t += dt; S.snap += dt;
      S.nodes.forEach((n, i) => { if (!S.gone.has(i) && S.snap >= n.u / S.len * 0.14) { S.gone.add(i); for (const c of S.cr) if (c.node === i) this.burst(c, S); } });
    }
    this.broken = this.broken.filter(S => S.snap < 1.15);
    for (const B of this.beams) {
      const was = B.t; B.t += dt;
      if (was < 0 && B.t >= 0) for (let i = 0; i < Math.min(40, B.rays.length * 0.5); i++) { const r = B.rays[Math.floor(Math.random() * B.rays.length)]; this.add({ kind: 'glow', x: r.x, y: r.y, z: rand(2, 40), vx: rand(-24, 24), vy: rand(-16, 16), vz: rand(50, 260), life: rand(0.6, 1.5) }); if (i % 6 === 0) { this.plume(r.x, r.y, rand(6, 40)); this.bits[this.bits.length - 1].vz = rand(90, 260); } if (i % 3 === 0) this.petal(r.x, r.y, 5, true, true); }
    }
    this.beams = this.beams.filter(B => B.t < B.end);
  },
  // what one of its loose pieces does. True if that is all of it
  fxBit(b, dt) {
    if (b.kind === 'chip') { const q = Math.min(1, b.t / b.life); b.x = lerp(b.x0, b.x1, q); b.y = lerp(b.y0, b.y1, q); b.z = lerp(b.z0, 0, q * q) + Math.sin(q * Math.PI) * b.up; if (b.t >= b.life) FX.dust(b.x1, b.y1, b.big ? 3 : 1, null, { color: 'rgba(168,220,212,0.35)', speed: 90, size: 8 }); return true; }
    if (b.kind === 'chunk') { b.rot += b.vr * dt; b.vz -= 760 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.z < 0) { b.z = 0; b.vz = b.vz < -90 ? b.vz * -0.34 : 0; b.vx *= 0.5; b.vy *= 0.5; b.vr *= 0.4; } return true; }
    if (b.kind === 'glow') { const d = Math.exp(-1.3 * dt); b.vz *= d; b.x += (b.vx + Math.sin(b.t * 5 + b.seed) * 16) * dt; b.y += b.vy * dt; b.z += b.vz * dt; return true; }
    return false;
  },
  fxBitDraw(L, at, b) {
    const [x, y] = at(b.x, b.y, b.z), old = b.t / b.life;
    if (b.kind === 'chip') { const k = 0.02, q = Math.min(1, b.t / b.life), [x2, y2] = at(b.x - (b.x1 - b.x0) * k * 2, b.y - (b.y1 - b.y0) * k * 2, b.z + b.z0 * q * k * 4); L.line(x2, y2, x, y, PK('#8fdccc')); L.row(x, y, b.big ? 2 : 1, PK('#ffffff')); if (b.big) { L.row(x - 1, y + 1, 3, PK('#3d9c98')); } return true; }
    if (b.kind === 'chunk') {
      const s = b.size * (old > 0.7 ? (1 - old) / 0.3 : 1), c = Math.cos(b.rot), n = Math.sin(b.rot);
      if (s < 0.5) return true;
      if (s < 1.3) { L.row(x, y, s > 0.9 ? 2 : 1, PK(b.T[n > 0 ? 4 : 3])); return true; }
      const P = (u, v) => [x + (u * c - v * n) * s, y + (u * n + v * c) * s];
      L.poly([P(-1.2, -0.9), P(2, -0.3), P(0.8, 1.3), P(-1.5, 0.7)], PK(b.T[0])); L.poly([P(-0.8, -0.5), P(1.6, -0.15), P(-1, 0.4)], PK(b.T[n > 0 ? 4 : 2])); L.poly([P(-1, 0.4), P(1.6, -0.15), P(0.6, 0.9)], PK(b.T[n > 0 ? 2 : 3]));
      return true;
    }
    if (b.kind === 'glow') { if (old < 0.9 || Math.floor(b.t * 20) % 2) { L.row(x, y, old < 0.35 ? 2 : 1, PK(old < 0.4 ? ES_RAY.white : old < 0.75 ? ES_RAY.pale : ES_RAY.gold)); if (old < 0.25) L.row(x, y - 1, 1, PK(ES_RAY.pale)); } return true; }
    return false;
  },
  fxGround(L, X, Y) {
    for (const S of [...this.seams, ...this.broken]) {
      const gone = S.snap === undefined ? 0 : clamp((S.snap - 0.2) / 0.9, 0, 1);
      for (const [c, k] of [['#1a2c3a', 1.25], ['#2c5460', 0.8]]) for (const f of S.frost) { const g = easeOut(clamp((S.t - f.t0) / 0.35, 0, 1)) * (1 - gone); if (g > 0.05 && (k > 1 || f.light)) L.oval(X(f.x), Y(f.y), Math.max(0.6, f.r * g * k), Math.max(0.5, f.r * 0.55 * g * k), PK(c)); }
      for (const l of S.lines) {
        const go = clamp((S.t - l.t0) / l.dur, 0, 1) * (l.pts.length - 1); if (go <= 0 || gone > (l.thin ? 0.4 : 0.8)) continue;
        for (let i = 0; i < go; i++) { const a0 = l.pts[i], a1 = l.pts[i + 1], q = Math.min(1, go - i), x0 = X(a0.x), y0 = Y(a0.y), x1 = lerp(x0, X(a1.x), q), y1 = lerp(y0, Y(a1.y), q); L.line(x0, y0 + 1, x1, y1 + 1, PK('#0a141e')); L.line(x0, y0, x1, y1, PK(q < 1 || S.t - l.t0 < l.dur + 0.1 ? '#f2fffa' : l.thin ? '#3d8c90' : '#8fdccc')); }
      }
    }
    this.drawLightFloor(L, X, Y);
  },
  fxDraw(g, front) {
    if (this.seams.length || this.broken.length) { const L = PixLayer.begin(g), at = (x, y, z) => [Math.round(scrX(x, y) * ART_S), Math.round(scrY(x, y, z) * ART_S)]; for (const S of [...this.seams, ...this.broken]) this.drawIce(L, at, S, front); L.end(); }
    this.drawRays(g, front);
  },
});
