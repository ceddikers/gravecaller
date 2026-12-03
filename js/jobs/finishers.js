'use strict';
// The jobs (docs/plan/07; made in tools/jobs): each crafted weapon's four-light heavy attack, one for each job (docs/plan/07 sections
// 9.3 and 9.4). jobs/jobs.js puts the worn weapon's in place of the job's own four-light heavy attack.
// Timings come from the base hunter's versions in the gear rework (js/data/gear.js WFIN); the looks are new.

const RED_SLASH = ['#1a0508', '#6a1020', '#d0303a', '#ffc0b0'];
const GOLD_SLASH = ['#120d06', '#5a4420', '#e0c070', '#fff4cc'];
const FIN = {
  gloam: {
    tooth: { id: 'GF_TOOTH', name: 'SHADOW MAW', wind: 0.14, hold: 0.04, active: 0.09, rec: 0.5, span: 0.9, range: 170, mult: 4.4, stagger: 16, kb: 10, tier: 4, step: 40, fx: 'f_maw' },
    // the user's (2026-12-02): he holds the sword above his head, shadows swoop in round it and it grows to twice
    // its size, then he slams it down in front of him
    clapper: { id: 'GF_CLAP', name: 'DARK TOLL', wind: 0.18, hold: 0.78, active: 0.1, rec: 0.62, span: 1.5, range: 230, mult: 8, stagger: 26, kb: 420, tier: 4, plant: true, shade: true, fx: 'f_toll' },
    oathless: { id: 'GF_OATH', name: 'BROKEN VOW', wind: 0.16, hold: 0.04, active: 0.1, rec: 0.46, span: 0.8, range: 190, mult: 7.2, stagger: 22, kb: 480, tier: 4, step: 50, fx: 'f_vow' },
    needle: { id: 'GF_NEED', name: 'BLACK SILK', wind: 0.14, hold: 0.05, active: 0.1, rec: 0.55, span: 0.6, range: 245, mult: 5.2, stagger: 20, kb: 60, tier: 4, step: 30, fx: 'f_silk' },
    watch: { id: 'GF_WATCH', name: 'LAMP EATER', wind: 0.2, hold: 0.06, active: 0.09, rec: 0.7, span: 1.7, range: 132, mult: 4, stagger: 16, kb: 200, tier: 4, step: 30, fx: 'f_lamp' },
    // the katana, black and burning: the same storm of cuts, in shadow fire, and it all goes up as he sheathes it
    katana: { id: 'GF_KAT', name: 'GLOAM MAELSTROM', wind: 0.14, hold: 0.04, active: 0.5, rec: 0.8, aoe: 175, mult: 1.2, stagger: 4, kb: 10, tier: 2, step: 55, fx: 'f_storm',
      storm: { ticks: 4, mult: 0.6, r: 175, stagger: 2, sheathe: 0.34, burst: 3.6, burstStagger: 14, style: 'dark' } },
    pinion: { id: 'GF_PIN', name: 'NIGHT WINGS', wind: 0.16, active: 0.24, rec: 0.4, span: TAU, range: 178, mult: 6.8, stagger: 20, kb: 420, tier: 4, move: 60, hitAt: 0.5, spin: true, fx: 'f_wings' },
  },
  mourn: {
    tooth: { id: 'MF_TOOTH', name: 'PACK HARVEST', wind: 0.12, active: 0.09, rec: 0.55, span: 2.4, range: 150, mult: 3.6, stagger: 14, kb: 30, tier: 4, step: 20, fx: 'f_pack' },
    clapper: { id: 'MF_CLAP', name: 'DEATH KNELL', wind: 0.24, hold: 0.08, active: 0.08, rec: 0.6, aoe: 170, mult: 6, stagger: 24, kb: 300, tier: 4, plant: true, fx: 'f_knell' },
    oathless: { id: 'MF_OATH', name: 'OATH UNMADE', wind: 0.18, hold: 0.04, active: 0.1, rec: 0.5, span: 2.9, range: 170, mult: 7.2, stagger: 22, kb: 300, tier: 4, step: 40, launch: true, fx: 'f_unmade' },
    needle: { id: 'MF_NEED', name: "SPINNER'S REEL", wind: 0.14, active: 0.2, rec: 0.45, span: TAU, range: 160, mult: 6.4, stagger: 20, kb: 200, tier: 4, move: 20, hitAt: 0.5, spin: true, fx: 'f_reel' },
    watch: { id: 'MF_WATCH', name: 'LANTERN SWEEP', wind: 0.2, hold: 0.05, active: 0.09, rec: 0.6, span: 2.6, range: 150, mult: 5, stagger: 16, kb: 300, tier: 4, step: 30, fx: 'f_lantern' },
    // the scythe can't be sheathed: its reaps hang round him as pale crescents, and open when he brings the haft down
    katana: { id: 'MF_KAT', name: 'REAPING HOUR', wind: 0.16, hold: 0.04, active: 0.55, rec: 0.8, aoe: 180, mult: 1.2, stagger: 4, kb: 10, tier: 2, step: 30, fx: 'f_storm',
      storm: { ticks: 4, mult: 0.6, r: 180, stagger: 2, sheathe: 0.3, burst: 3.6, burstStagger: 14, style: 'reap' } },
    pinion: { id: 'MF_PIN', name: 'RED SICKLE MOON', wind: 0.16, hold: 0.04, active: 0.09, rec: 0.5, span: 1.6, range: 150, mult: 4.6, stagger: 16, kb: 200, tier: 4, step: 20, fx: 'f_moon' },
  },
};

// The Living Edge, for each job (the user: "make them all new", with green to show the venom).
const VENOM_SLASH = ['#16300a', '#4c7a14', '#c2e84a', '#f8ffe0'];
// the Gloamblade throws a snake of shadow out of the blade along the floor; venom bursts on all it bites
FIN.gloam.fangblade = { id: 'GF_FANG', name: 'BLACK COIL', wind: 0.16, hold: 0.06, active: 0.1, rec: 0.5, span: 0.5, range: 300, mult: 5.4, stagger: 20, kb: 120, tier: 4, step: 20, fx: 'f_coil', burst: 0.5 };
// the Mourncaller reaps low and wide, and the ground he swept stays poisoned
FIN.mourn.fangblade = { id: 'MF_FANG', name: 'VENOM HARVEST', wind: 0.2, hold: 0.05, active: 0.1, rec: 0.55, span: 2.8, range: 185, mult: 4.6, stagger: 18, kb: 160, tier: 4, step: 20, fx: 'f_harvest', burst: 0.5, pool: { r: 150, life: 3.5, ahead: 70 } };

// Soft shadow (user, 2026-12-02): shadows that are not shadow flame (from his hand, off his shadows) are drawn
// soft: no outline, dithered at the edges as if see-through, and they break up into specks as they fade.
const SOFT_BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const SOFT_PAL = { dark: null, pale: null };
function softPal(name) {
  if (!SOFT_PAL.dark) { SOFT_PAL.dark = [packRGB(18, 7, 42), packRGB(36, 16, 88), packRGB(66, 32, 160), packRGB(112, 70, 232)]; SOFT_PAL.pale = [packRGB(34, 28, 52), packRGB(74, 64, 108), packRGB(140, 126, 186), packRGB(214, 204, 240)]; }
  return SOFT_PAL[name] || SOFT_PAL.dark;
}
function softDot(L, X, Y, al, pal, brk, fr) {
  if (brk) al *= 1 - brk * (0.4 + 0.9 * hash2(X >> 1, Y >> 1, fr >> 1));
  if (al <= 0 || al < (SOFT_BAYER[(Y & 3) * 4 + (X & 3)] + 0.5) / 16 * 0.9) return;
  L.dot(X, Y, pal[al > 0.85 ? 3 : al > 0.6 ? 2 : al > 0.35 ? 1 : 0]);
}
// pts: [[X, Y, halfWidth, alpha], ...] in art pixels; filled in between about every pixel
function softBand(L, pts, pal, brk = 0, fr = 0) {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [x0, y0, w0, a0] = pts[i], [x1, y1, w1, a1] = pts[i + 1], dx = x1 - x0, dy = y1 - y0, Ln = Math.hypot(dx, dy), n = Math.max(1, Math.ceil(Ln)), nx = Ln ? -dy / Ln : 0, ny = Ln ? dx / Ln : 1;
    for (let s = 0; s < n; s++) {
      const u = s / n, x = x0 + dx * u, y = y0 + dy * u, w = w0 + (w1 - w0) * u, al = a0 + (a1 - a0) * u;
      for (let j = -Math.ceil(w); j <= Math.ceil(w); j += 0.7) softDot(L, Math.round(x + nx * j), Math.round(y + ny * j), al * (1 - (j / (w + 0.6)) ** 2), pal, brk, fr);
    }
  }
}
function softBlob(L, X, Y, rx, ry, al, pal, brk = 0, fr = 0) {
  for (let j = -Math.ceil(ry); j <= Math.ceil(ry); j++) for (let i = -Math.ceil(rx); i <= Math.ceil(rx); i++) {
    const d = (i / rx) ** 2 + (j / ry) ** 2; if (d < 1) softDot(L, Math.round(X + i), Math.round(Y + j), al * (1 - d * d), pal, brk, fr);
  }
}

// poses, borrowed from the job's own moves where they fit, and two new ones
const RAISE_HAND = pz({ st: stn(10, -2, 2, 1, [8, -4], [-8, 4]), crouch: 8, leanF: 0.05, twist: 0.6, hR: { f: -8, s: 18, u: 46 }, hL: { f: 14, s: -8, u: 104 }, bYaw: 2.6, bPitch: -0.7 });
const LANTERN_UP = pz({ st: stn(10, -3, 2, 1, [8, -5], [-9, 5]), crouch: 10, leanF: 0.05, twist: 1.0, hR: { f: 2, s: 20, u: 64 }, hL: { f: 10, s: 8, u: 62 }, bYaw: 2.2, bPitch: -0.2 });
Object.assign(AP, {
  GF_TOOTH: { G: AP.GL2.G, S: AP.GL4.S, F: AP.GL4.F, E: AP.GL4.E },
  GF_CLAP: { G: mod(AP.HEAVY.G, { bPitch: 1.4, leanF: -0.1, twist: 0.25, crouch: 6, hR: { f: 0, s: 4, u: 110 }, hL: { f: 1, s: -1, u: 108 } }), S: mod(AP.HEAVY.S, { crouch: 20 }), F: mod(AP.HEAVY.F, { crouch: 22 }), E: AP.HEAVY.E },
  GF_OATH: { G: AP.GL2.S, S: AP.GL4.S, F: AP.GL4.F, E: AP.GL4.E },
  GF_NEED: { G: RAISE_HAND, S: AP.GL4.S, F: AP.GL4.F, E: AP.GL4.E },
  GF_WATCH: { G: mod(AP.GH0.G, { hL: { f: 10, s: 10, u: 60 } }), S: AP.GH0.S, F: AP.GH0.F, E: AP.GH0.E },
  GF_PIN: AP.GH2,
  // Black Coil: wound up like the strike itself, his shadow hand out along the line; the blade thrown flat
  GF_FANG: { G: mod(AP.LASH.G, { hL: { f: 30, s: -4, u: 76 }, crouch: 9 }), S: mod(AP.LASH.S, { hL: { f: -18, s: -22, u: 70 } }), F: mod(AP.LASH.F, { crouch: 17 }), E: AP.LASH.E },
  // Venom Harvest: the scythe drawn right back, then swept low across everything in front of him
  MF_FANG: { G: mod(AP.MH1.G, { crouch: 16, twist: 1.0 }), S: mod(AP.ML1.S, { crouch: 17, leanF: 0.4 }), F: mod(AP.ML1.F, { crouch: 15 }) },
  GF_KAT: { G: AP.IAI.G, S: AP.GL3.S, F: AP.IAI.F, flurry: [AP.GL3.S, AP.L5.S, AP.L3.S, AP.GL1.S, AP.RISING.S, AP.L2.F, AP.L5.G, AP.L1.F], sheathe: true },
  // the Mourncaller: the scythe goes round him every way, then its haft comes down
  MF_KAT: { G: AP.ML1.G, S: AP.ML2.S, F: AP.MH1.F, flurry: [AP.ML1.S, AP.ML2.S, AP.ML3.S, AP.MH0.S, AP.ML2.F, AP.ML1.F] },
  MF_TOOTH: AP.ML2,
  MF_CLAP: { G: AP.MH1.G, S: AP.MH1.S, F: AP.MH1.F },
  MF_OATH: { G: mod(AP.ML1.G, { crouch: 18 }), S: AP.ML2.S, F: AP.ML2.F },
  MF_NEED: AP.MH2,
  MF_WATCH: { G: LANTERN_UP, S: AP.ML1.S, F: AP.ML1.F },
  MF_PIN: AP.MH0,
});
Object.assign(SLASHES, {
  GF_TOOTH: { ...SLASHES.L4, cols: DARK_SLASH }, GF_CLAP: { ...SLASHES.HEAVY, w: 92, cols: DARK_SLASH }, GF_OATH: { ...SLASHES.L4, w: 30, cols: DARK_SLASH }, GF_NEED: { ...SLASHES.L4, cols: DARK_SLASH },
  GF_WATCH: { ...SLASHES.L1, a0: 1.6, a1: -1.7, w: 44, big: true, cols: DARK_SLASH }, GF_PIN: { ...SLASHES.REAP, w: 50, cols: DARK_SLASH },
  MF_TOOTH: { ...SLASHES.ML2, w: 40 }, MF_OATH: { ...SLASHES.RISING, w: 62, big: true, cols: GHOST_SLASH }, MF_NEED: { ...SLASHES.REAP, w: 54, cols: GHOST_SLASH },
  GF_FANG: { thrust: true, w: 10, len: 300, z: 22, life: 0.2, cols: VENOM_SLASH }, MF_FANG: { ...SLASHES.ML1, a0: 2.1, a1: -2.1, tilt: 0.04, w: 44, big: true, cols: VENOM_SLASH },
  MF_WATCH: { ...SLASHES.ML1, a0: 2, a1: -2, w: 46, big: true, cols: GOLD_SLASH }, MF_PIN: { ...SLASHES.MH0, cols: RED_SLASH },
});

// ---------------------------------------------------------------- what they draw
{
  // Dark Toll's tornado: bands of shadow wind circling the raised blade, narrow at his hands and wide at the top,
  // climbing as they turn. It grows as he holds the sword up. Drawn with the fires so it wraps round him.
  const fires0 = JobFX.drawFires.bind(JobFX);
  JobFX.drawFires = function (g, front, py) {
    fires0(g, front, py);
    const L = PixLayer.begin(g), cols = [packRGB(140, 96, 255), packRGB(90, 46, 210), packRGB(52, 22, 128), packRGB(28, 10, 66)];
    // breaths of shadow (user, 2026-12-02: "like breaths of air ... wispy objects that dissipate and reappear"):
    // soft bands of dark smoke with no outline, see-through at the edges (a dither pattern stands in for
    // transparency), that swirl round the blade, fade in, then thin out into specks and are gone
    const BAYER = SOFT_BAYER;
    for (const q of JobFX.list) {
      if (q.kind !== 'breath' || q.t < 0) continue;
      const k = q.t / q.life, env = Math.pow(Math.sin(Math.PI * Math.min(1, k)), 1.1), brk = k > 0.55 ? (k - 0.55) / 0.45 : 0, BC = softPal(q.pal);
      const r = Math.max(2, q.r0 + q.dr * k), a0 = q.a + q.spin * q.speed * q.t, z0 = q.z + q.vz * q.t, ns = Math.max(8, Math.round(r * q.span * ART_S * 1.2)), fr = Math.floor(G.simTime * 30);
      for (let i = 0; i <= ns; i++) {
        const u = i / ns, a = a0 + q.spin * q.span * u, x = q.cx + Math.cos(a) * r, y = q.cy + Math.sin(a) * r;
        if (!JobFX.inBand(y, front, py)) continue;
        const z = z0 + Math.sin(u * 5 + q.seed + q.t * 4) * 3 + (u - 0.5) * q.climb, X = Math.round(scrX(x, y) * ART_S), Y = Math.round(scrY(x, y, z) * ART_S);
        const along = Math.pow(Math.sin(Math.PI * u), 0.8), w = q.w * (0.5 + 0.5 * along);
        for (let j = -Math.ceil(w); j <= Math.ceil(w); j++) {
          let al = env * along * (1 - (j / (w + 0.5)) ** 2) * q.dense;
          if (brk) al *= 1 - brk * (0.4 + 0.9 * hash2(X >> 1, (Y + j) >> 1, fr >> 1));
          if (al <= 0) continue;
          const th = (BAYER[((Y + j) & 3) * 4 + (X & 3)] + 0.5) / 16;
          if (al < th * 0.9) continue;
          L.dot(X, Y + j, BC[al > 0.85 ? 3 : al > 0.6 ? 2 : al > 0.35 ? 1 : 0]);
        }
      }
    }
    for (const q of JobFX.list) {
      if (q.kind !== 'drift' || q.t < 0) continue;
      const k = q.t / q.life, env = Math.pow(Math.sin(Math.PI * Math.min(1, k)), 1.1), brk = k > 0.55 ? (k - 0.55) / 0.45 : 0, fr = Math.floor(G.simTime * 30);
      const e = 1 - (1 - k) * (1 - k), head = Math.min(1, e * (1 + q.len)), tail = Math.max(0, head - q.len), pts = [];
      const my = q.y0 + (q.y1 - q.y0) * (head + tail) / 2;
      if (!JobFX.inBand(my, front, py)) continue;
      for (let i = 0; i <= 8; i++) {
        const u = tail + (head - tail) * i / 8, x = q.x0 + (q.x1 - q.x0) * u, y = q.y0 + (q.y1 - q.y0) * u, z = q.z0 + (q.z1 - q.z0) * u + Math.sin(u * 12 + q.seed + q.t * 6) * q.wave;
        pts.push([scrX(x, y) * ART_S, scrY(x, y, z) * ART_S, q.w * Math.sin(Math.PI * i / 8) + 0.4, env * q.dense * Math.sin(Math.PI * i / 8)]);
      }
      softBand(L, pts, softPal(q.pal), brk, fr);
    }
    // flame wisps: little tongues of black fire on the air, spinning round the blade as they close on it, each one
    // trailing a tapering tail that licks like a flame
    const W = { edge: packRGB(104, 48, 226), body: packRGB(16, 6, 36), heart: packRGB(58, 24, 146), hot: packRGB(170, 130, 255) };
    const disc = (X, Y, R, c) => { const n = Math.ceil(R); for (let j = -n; j <= n; j++) { if (R * R - j * j < 0) continue; const w = Math.round(Math.sqrt(R * R - j * j)); L.row(Math.round(X) - w, Math.round(Y) + j, w * 2 + 1, c); } };
    for (const q of JobFX.list) {
      if (q.kind !== 'fwisp' || q.t < 0) continue;
      const p = q.src, k = q.t / q.life;
      const at = u => { const e = q.out ? Math.sqrt(u) : u * u * (3 - 2 * u), r = q.r0 + (q.r1 - q.r0) * e, a = q.a + q.spin * q.turns * u, z = q.z0 + (q.zt - q.z0) * e + Math.sin(u * 9 + q.seed) * 4 * (1 - e);
        const x = q.cx + Math.cos(a) * r, y = q.cy + Math.sin(a) * r; return [scrX(x, y) * ART_S, scrY(x, y, z) * ART_S, y]; };
      const head = at(k);
      if (!JobFX.inBand(head[2], front, py)) continue;
      // one tongue of black flame: round at the head, drawn back along its path into a point that flickers
      const fade = q.out ? 1 - k : Math.min(1, k / 0.15) * (k > 0.9 ? 1 - (k - 0.9) / 0.1 : 1), n = 12, pts = [];
      for (let i = 0; i < n; i++) { const [X, Y] = at(Math.max(0, k - i * 0.022)); pts.push([X, Y - i * 0.5]); }
      const R0 = 3.2 * fade * q.size, side = (o) => {
        const L1 = [], R1 = [];
        for (let i = 0; i < n; i++) {
          const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], Ln = Math.hypot(dx, dy) || 1, nx = -dy / Ln, ny = dx / Ln;
          const w = Math.max(0, R0 * Math.pow(1 - i / n, 1.3) * (1 + 0.3 * Math.sin(i * 1.7 + q.t * 30 + q.seed)) + o), lick = i > 4 ? Math.sin(q.t * 24 + i + q.seed) * 0.8 : 0;
          L1.push([pts[i][0] + nx * (w + lick), pts[i][1] + ny * (w + lick)]); R1.push([pts[i][0] - nx * w, pts[i][1] - ny * w]);
        }
        const hd = pts[0], b0 = pts[1], dx = hd[0] - b0[0], dy = hd[1] - b0[1], Ln = Math.hypot(dx, dy) || 1;
        return [[hd[0] + dx / Ln * (R0 * 0.9 + o), hd[1] + dy / Ln * (R0 * 0.9 + o)], ...L1, ...R1.reverse()];
      };
      if (R0 < 0.6) continue;
      L.poly(side(1), W.edge); L.poly(side(0), W.body);
      // a violet heart low in the head, and a hot spark
      const [hx, hy] = pts[1]; if (R0 > 1.6) { L.line(pts[0][0], pts[0][1], pts[4][0], pts[4][1], W.heart); L.dot(Math.round(hx), Math.round(hy), W.hot); }
    }
    L.end();
  };
}
{
  const draw0 = JobFX.draw.bind(JobFX);
  JobFX.draw = function (g) {
    draw0(g);
    const L = PixLayer.begin(g), P = (x, y, z = 0) => [scrX(x, y) * ART_S, scrY(x, y, z) * ART_S];
    const C = { line: packRGB(4, 1, 10), body: packRGB(16, 6, 36), rim: packRGB(104, 48, 226), hot: packRGB(170, 130, 255), white: packRGB(230, 222, 255),
      ghost: packRGB(150, 128, 200), pale: packRGB(224, 214, 246), gold: packRGB(240, 214, 140), goldD: packRGB(150, 110, 50), red: packRGB(200, 40, 56), redD: packRGB(90, 12, 26), redL: packRGB(255, 150, 140) };
    // a tapering stroke from a to b, w wide at a, outlined
    const stroke = (a, b, w, tw, fill, edge) => {
      const dx = b[0] - a[0], dy = b[1] - a[1], Ln = Math.hypot(dx, dy) || 1, nx = -dy / Ln, ny = dx / Ln, pts = (k) => [[a[0] + nx * (w + k), a[1] + ny * (w + k)], [b[0] + nx * (tw + k), b[1] + ny * (tw + k)], [b[0] - nx * (tw + k), b[1] - ny * (tw + k)], [a[0] - nx * (w + k), a[1] - ny * (w + k)]];
      L.poly(pts(1), edge); L.poly(pts(0), fill);
    };
    for (const q of JobFX.list) {
      if (q.t < 0) continue;
      const k = q.t / q.life, p = q.src;
      if (q.kind === 'maw') {
        // the shadow arm thrown out as a wolf's head of smoke: it lunges, and its jaws snap three times
        const e = q.e, reach = Math.min(1, k / 0.15), fade = k > 0.8 ? 1 - (k - 0.8) / 0.2 : 1;
        const A = P(p.x + Math.cos(q.a) * 14, p.y + Math.sin(q.a) * 14, 34), dd = Math.min(q.claw ? 160 : 105, Math.max(50, dist(p, e) - e.r * 0.6)), ex = p.x + Math.cos(q.a) * dd, ey = p.y + Math.sin(q.a) * dd;
        const H = P(p.x + (ex - p.x) * reach, p.y + (ey - p.y) * reach, 30 + 6 * Math.sin(k * 20));
        const fr = Math.floor(G.simTime * 30), brk = k > 0.7 ? (k - 0.7) / 0.3 : 0, DK = softPal('dark');
        // the arm, a stream of smoke from his hand, thickening toward the head
        softBand(L, [[A[0], A[1], 1.6, 0.8], [(A[0] + H[0]) / 2, (A[1] + H[1]) / 2 - 2 + Math.sin(k * 30) * 2, 2.6, 0.95], [H[0], H[1], 4.5 * fade, 1]], DK, brk, fr);
        const bite = Math.abs(Math.sin(k * Math.PI * 3.6)), dir = Math.sign(H[0] - A[0]) || 1, gap = 1 + bite * 8, len = 17 * fade;
        if (q.claw) {
          // a hand of smoke: three long fingers that open as it reaches and close as it grabs
          const op = k < 0.5 ? 1 : 1 - (k - 0.5) * 2;
          softBlob(L, H[0], H[1], 5, 4, 1, DK, brk, fr);
          for (const f of [-1, 0, 1]) { const T = [H[0] + dir * (10 - Math.abs(f) * 2), H[1] + f * (2 + 5 * op) - 1]; softBand(L, [[H[0], H[1], 1.8, 1], [T[0], T[1], 0.8, 0.9]], DK, brk, fr); L.dot(Math.round(T[0]), Math.round(T[1]), C.hot); }
          continue;
        }
        softBlob(L, H[0] - dir * 2, H[1], 7 * fade + 1, 5 * fade + 1, 1, DK, brk, fr);
        softBand(L, [[H[0] - dir * 3, H[1] - 3, 1.6, 1], [H[0] - dir * 8, H[1] - 11, 0.5, 0.8]], DK, brk, fr);
        // upper jaw, lower jaw, ears, an eye
        softBand(L, [[H[0] - dir * 2, H[1] - 2, 2.2, 1], [H[0] + dir * len, H[1] - gap - 1, 0.8, 0.9]], DK, brk, fr);
        softBand(L, [[H[0] - dir * 2, H[1] + 2, 2, 1], [H[0] + dir * len * 0.8, H[1] + gap, 0.7, 0.9]], DK, brk, fr);
        L.line(H[0] - dir * 1, H[1] - 3, H[0] + dir * len, H[1] - gap - 1, C.rim); L.line(H[0] - dir * 1, H[1] + 3, H[0] + dir * len * 0.8, H[1] + gap, C.rim);
        for (let i = 1; i < 4; i++) { L.dot(Math.round(H[0] + dir * len * i / 4), Math.round(H[1] - gap * i / 4), C.white); L.dot(Math.round(H[0] + dir * len * 0.8 * i / 4), Math.round(H[1] + gap * i / 4), C.white); }
        L.row(Math.round(H[0] + dir * 1) - 1, Math.round(H[1] - 3), 2, C.hot); L.dot(Math.round(H[0] + dir * 1), Math.round(H[1] - 4), C.white);
      } else if (q.kind === 'silk') {
        // the arm unravels into threads, one to each thing it catches; they sag, then go taut and pull
        const A = P(p.x + Math.cos(q.a) * 14, p.y + Math.sin(q.a) * 14, 34), taut = Math.min(1, Math.max(0, (k - 0.3) / 0.15)), fade = k > 0.75 ? 1 - (k - 0.75) / 0.25 : 1;
        if (fade <= 0) continue;
        for (const e of q.es) {
          const B = P(e.x, e.y, e.r * 1.2), reach = Math.min(1, k / 0.25), Bx = A[0] + (B[0] - A[0]) * reach, By = A[1] + (B[1] - A[1]) * reach;
          let prev = A;
          for (let i = 1; i <= 8; i++) {
            const u = i / 8, sag = Math.sin(Math.PI * u) * 8 * (1 - taut), cur = [A[0] + (Bx - A[0]) * u, A[1] + (By - A[1]) * u + sag];
            L.line(prev[0], prev[1] + 1, cur[0], cur[1] + 1, C.line); L.line(prev[0], prev[1] - 1, cur[0], cur[1] - 1, C.line); L.line(prev[0], prev[1], cur[0], cur[1], (i + Math.floor(q.t * 30)) % 3 ? C.rim : C.hot); prev = cur;
          }
          if (reach >= 1) { L.dot(Math.round(Bx), Math.round(By), C.hot); L.dot(Math.round(Bx) + 1, Math.round(By), C.rim); }
        }
      } else if (q.kind === 'snuff') {
        // the blade's lantern light, and the shadow hand closing on it until it goes out
        const X = P(p.x + Math.cos(q.a) * 30, p.y + Math.sin(q.a) * 30, 40), r = 7 * (1 - k) + 0.5;
        L.oval(X[0], X[1], r + 2, r + 2, C.goldD); L.oval(X[0], X[1], r, r, C.gold); L.oval(X[0], X[1], r * 0.4, r * 0.4, packRGB(255, 250, 230));
        const cl = Math.min(1, k * 1.6);
        for (const sd of [-1, 1]) for (let f = 0; f < 3; f++) { const a = sd * (1.4 - cl * 1.1) + (f - 1) * 0.35, b = [X[0] + Math.cos(a + (sd < 0 ? Math.PI : 0)) * (r + 8), X[1] - 3 + Math.sin(a) * (r + 5)]; softBand(L, [[b[0], b[1], 2, 0.9], [X[0], X[1], 0.8, 1]], softPal('dark')); }
      } else if (q.kind === 'wings') {
        // two wings of shadow from his back, sweeping round with him: long black feathers rimmed in violet, red at the tips
        const fade = k > 0.75 ? 1 - (k - 0.75) / 0.25 : 1, open = Math.min(1, k / 0.18), turn = q.a0 + q.dir * TAU * Math.min(1, k / 0.6) * 1.05, fr = Math.floor(G.simTime * 30), brk = k > 0.6 ? (k - 0.6) / 0.4 : 0;
        for (const sd of [-1, 1]) {
          const base = turn + sd * Math.PI / 2, S = P(p.x, p.y, 44);
          // the wings stand up off his back: the top feathers rise high, the lower ones reach out level
          for (let f = 0; f < 6; f++) {
            const fa = base - q.dir * f * 0.12, len = (26 + f * 9) * open * fade, lift = (78 - f * 12) * open * fade;
            const T = P(p.x + Math.cos(fa) * len, p.y + Math.sin(fa) * len, 46 + lift);
            softBand(L, [[S[0], S[1], 1.2, 1], [(S[0] + T[0]) / 2, (S[1] + T[1]) / 2, 3.2, 1], [T[0], T[1], 1, 0.9]], softPal('dark'), brk, fr);
            L.dot(Math.round(T[0]), Math.round(T[1]), C.red); L.dot(Math.round(T[0]), Math.round(T[1]) - 1, C.redL);
          }
        }
      } else if (q.kind === 'reel') {
        // grave threads drawn taut from each threaded enemy back to the scythe
        const A = P(p.x + Math.cos(q.a) * 20, p.y + Math.sin(q.a) * 20, 44), fade = k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1;
        if (fade <= 0) continue;
        for (const e of q.es) { const B = P(e.x, e.y, e.r * 1.4); L.line(A[0], A[1], B[0], B[1], k < 0.4 ? C.pale : C.ghost); L.line(A[0], A[1] + 1, B[0], B[1] + 1, packRGB(60, 50, 90)); L.dot(Math.round(B[0]), Math.round(B[1]), C.white); }
      } else if (q.kind === 'lightwave') {
        // a wave of lantern light running out along the floor: bright arcs at its front, warm motes behind
        const d = 40 + 400 * Math.min(1, k / 0.7), fade = k > 0.6 ? 1 - (k - 0.6) / 0.4 : 1;
        for (let band = 0; band < 3; band++) {
          const r = d - band * 16;
          if (r < 30) continue;
          let prev = null;
          for (let i = 0; i <= 18; i++) {
            const a = q.a - 0.62 + 1.24 * i / 18, cur = P(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, 1);
            if (prev && fade > 0.15 * band) L.line(prev[0], prev[1], cur[0], cur[1], band === 0 ? packRGB(255, 246, 210) : band === 1 ? C.gold : C.goldD);
            prev = cur;
          }
        }
        for (let i = 0; i < 10; i++) { const a = q.a - 0.6 + 1.2 * hash2(i, 3, 1), r = d * hash2(i, 5, 2), M = P(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, 4 + 20 * hash2(i, 7, (q.t * 6) | 0)); if (fade > 0.2) L.dot(Math.round(M[0]), Math.round(M[1]), C.gold); }
      } else if (q.kind === 'swoop') {
        // a gust of shadow: a long thin wisp of dark wind spiralling in on the blade, waving as it goes, its tail
        // breaking up into nothing
        const at = u => { const r = q.r0 * Math.pow(1 - u, 1.1), a = q.a + q.curl * u, z = q.z0 + (q.zt - q.z0) * u * u, wv = Math.sin(u * 11 + q.seed) * 3 * (1 - u);
          return P(p.x + q.bx + Math.cos(a) * r - Math.sin(a) * wv, p.y + q.by + (Math.sin(a) * r + Math.cos(a) * wv) * 0.8, z + Math.sin(u * Math.PI) * 18); };
        const fade = k > 0.85 ? 1 - (k - 0.85) / 0.15 : 1, n = 14, pts = [];
        for (let i = 0; i < n; i++) pts.push(at(Math.max(0, k - i * 0.035)));
        for (let i = 0; i + 1 < n; i++) {
          if (i > 8 && i % 2) continue;                   // the tail breaks up
          if (fade < 1 && i > n * fade) break;
          const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], col = i < 2 ? packRGB(120, 70, 240) : i < 6 ? packRGB(64, 30, 150) : packRGB(34, 14, 80);
          L.line(x0, y0, x1, y1, col);
          if (i < 4) L.line(x0, y0 + 1, x1, y1 + 1, i < 2 ? packRGB(64, 30, 150) : packRGB(22, 8, 52));
        }
      } else if (q.kind === 'spear') {
        // a spear of darkness driven through and out the far side
        const reach = Math.min(1, k / 0.2), fade = k > 0.5 ? 1 - (k - 0.5) / 0.5 : 1, A = P(p.x + Math.cos(q.a) * 20, p.y + Math.sin(q.a) * 20, 36), B = P(p.x + Math.cos(q.a) * (20 + q.len * reach), p.y + Math.sin(q.a) * (20 + q.len * reach), 36);
        stroke(A, B, 5 * fade + 0.5, 0.5, C.body, C.rim); L.line(A[0], A[1] - 1, B[0], B[1] - 1, C.hot); L.dot(Math.round(B[0]), Math.round(B[1]), C.white);
        for (const sd of [-1, 1]) { const M = [A[0] + (B[0] - A[0]) * 0.7, A[1] + (B[1] - A[1]) * 0.7], dx = B[0] - A[0], dy = B[1] - A[1], Ln = Math.hypot(dx, dy) || 1; stroke(M, [M[0] - dx / Ln * 10 + (-dy / Ln) * sd * 9 * fade, M[1] - dy / Ln * 10 + (dx / Ln) * sd * 9 * fade], 1.5, 0.3, C.body, C.rim); }
      } else if (q.kind === 'moon') {
        // a red sickle moon, thrown: it spins out, hangs, and comes back to his hand, shedding red feathers
        const out = k < 0.45 ? k / 0.45 : k < 0.55 ? 1 : 1 - (k - 0.55) / 0.45, d = 40 + q.reach * Math.sin(out * Math.PI / 2);
        const cx = p.x + Math.cos(q.a) * d, cy = p.y + Math.sin(q.a) * d, M = P(cx, cy, 34), spin = q.t * 26, R = 12;
        q.x = cx; q.y = cy;
        const arc = (r, off) => { const pts = []; for (let i = 0; i <= 10; i++) { const a = spin + Math.PI * i / 10 * 1.4; pts.push([M[0] + Math.cos(a) * r + off * Math.cos(spin + 0.7), M[1] + Math.sin(a) * r * 0.55 + off * Math.sin(spin + 0.7) * 0.55]); } return pts; };
        const outer = arc(R, 0), inner = arc(R * 0.72, R * 0.32).reverse();
        L.poly([...outer.map(([x, y]) => [x, y + 1]), ...inner.map(([x, y]) => [x, y + 1])], C.redD);
        L.poly([...outer, ...inner], C.red);
        for (let i = 0; i + 1 < outer.length; i++) L.line(outer[i][0], outer[i][1], outer[i + 1][0], outer[i + 1][1], C.redL);
      }
    }
    L.end();
  };
}

// ---------------------------------------------------------------- what they do
{
  // the blade grows while he holds it up, stays big through the slam, and shrinks back as he recovers
  const upd0 = Player.prototype.updateAttack, start0 = Player.prototype.startAttack;
  Player.prototype.updateAttack = function (dt) {
    const a0 = this.atk, before = this.slashed;
    upd0.call(this, dt);
    if (JOB.on === 'gloam' && a0 && !before && this.slashed && ['claw', 'claw2', 'lance', 'whip'].includes(a0.fx)) {
      const hx = this.x + Math.cos(this.atkAng) * 14, hy = this.y + Math.sin(this.atkAng) * 14;
      for (let i = 0; i < 6; i++) JobFX.add('breath', { cx: hx, cy: hy, a: rand(TAU), spin: Math.random() < 0.5 ? -1 : 1, speed: rand(2, 4), span: rand(1, 1.8), seed: rand(TAU), r0: rand(2, 6), dr: rand(20, 40), z: 34 + rand(-6, 6), vz: rand(10, 40), climb: rand(-6, 10), w: rand(1.4, 2.2), dense: 1, life: rand(0.3, 0.45) });
    }
    const a = this.atk;
    window.JOB_BLADE_K = 1;
    if (!a || !a.shade) { window.JOB_SHADE = window.JOB_SHADE_FORCE || 0; return; }
    // the shadow blade forms as the wisps arrive, holds through the slam, and comes apart as he recovers
    const T = atkTimes(a), t = this.t, sm = x => x * x * (3 - 2 * x), c = x => Math.max(0, Math.min(1, x));
    const up = sm(c((t - T.w - (T.h - T.w) * 0.25) / ((T.h - T.w) * 0.65))), down = sm(c((t - T.act - a.rec * 0.4) / (a.rec * 0.45)));
    window.JOB_SHADE = window.JOB_SHADE_FORCE != null ? window.JOB_SHADE_FORCE : up * (1 - down);
  };
  Player.prototype.startAttack = function (a, kind, moving) {
    start0.call(this, a, kind, moving);
    if (!JOB.on || !a || a.fx !== 'f_toll') return;
    const p = this, T = atkTimes(a), ang = this.atkAng, bx = -Math.cos(ang) * 4, by = -Math.sin(ang) * 4;
    // shadows swoop in from all round onto the raised blade, and black fire climbs it
    const spin = Math.random() < 0.5 ? -1 : 1;
    JobFX.add('emit', { life: T.h, tick: (q) => {
      if (q.done || q.t < T.w + (T.h - T.w) * 0.76) return; q.done = true;
      for (let i = 0; i < 3; i++) JobFX.add('bolt', { x0: p.x + bx, y0: p.y + by, z0: 62, x1: p.x + bx + rand(-10, 10), y1: p.y + by, z1: rand(150, 190), life: 0.22, t: -i * 0.05, seed: (Math.random() * 1000) | 0 });
      for (let i = 0; i < 10; i++) JobFX.add('breath', { cx: p.x + bx, cy: p.y + by, a: rand(TAU), spin, speed: rand(3, 6), span: rand(1, 1.8), seed: rand(TAU), r0: 8, dr: rand(60, 110), z: rand(70, 170), vz: rand(10, 40), climb: rand(-8, 8), w: rand(2.4, 3.6), dense: 1.2, life: rand(0.3, 0.45) });
      for (let i = 0; i < 8; i++) JobFX.add('twinkle', { x: p.x + rand(-40, 40), y: p.y + rand(-24, 24), z: rand(80, 190), life: 0.5 });
    } });
    JobFX.add('emit', { life: T.h, acc: 0, spin, tick: (q, dt) => {
      if (q.t < T.w * 0.6) return;
      q.acc += dt;
      while (q.acc >= 1 / 30) {
        q.acc -= 1 / 30;
        const build = Math.max(0, Math.min(1, (q.t - T.w * 0.6) / (T.h - T.w * 0.6))), SH = window.JOB_SHADE || 0;
        // the wisps build: a few at first, then more and more, all turning the same way round the blade, and each
        // one ends on the blade (higher up as the shadow blade grows)
        const n = (Math.random() < 0.4 + build * 0.6 ? 1 : 0) + (build > 0.35 ? Math.floor(build * 2.6 + Math.random()) : 0);
        for (let i = 0; i < n + 1; i++) {
          // the breaths come from further out at first and wind tighter and faster as it builds; some rise off the floor
          const r0 = (115 - 88 * build) * rand(0.7, 1.2), low = Math.random() < 0.3;
          JobFX.add('breath', { cx: p.x + bx, cy: p.y + by, a: rand(TAU), spin: q.spin, speed: rand(5, 8) + build * 7, span: rand(1.2, 2.2), seed: rand(TAU), r0, dr: -r0 * rand(0.35, 0.7),
            z: low ? rand(4, 24) : rand(50, 96 + 70 * SH), vz: low ? rand(70, 120) : rand(10, 40), climb: rand(-10, 24), w: rand(2.2, 3.8) * (0.8 + 0.4 * build), dense: rand(0.9, 1.25), life: rand(0.5, 0.8) });
        }
        if (Math.random() < 0.25) JobFX.add('twinkle', { x: p.x + rand(-30, 30), y: p.y + rand(-20, 20), z: rand(60, 150), life: 0.4 });
      }
    } });
  };
  const doHit0 = Player.prototype.doHit;
  const near = (p, ang, reach, arc = 0.9) => G.enemies.filter(e => !e.dead && dist(p, e) < reach + e.r && Math.abs(angDiff(ang, angTo(p, e))) < arc).sort((a, b) => dist(p, a) - dist(p, b))[0] || null;
  const allies = () => G.allies.filter(a => !a.dead);
  const later = (d, fn) => JobFX.add('emit', { life: d + 0.03, tick: q => { if (!q.done && q.t >= d) { q.done = true; fn(); } } });
  const emit = (life, fn) => JobFX.add('emit', { life, acc: 0, tick: (q, dt) => { q.acc += dt; while (q.acc >= 1 / 30) { q.acc -= 1 / 30; fn(q.t); } } });
  const bolt = (x0, y0, z0, x1, y1, z1, life = 0.3, delay = 0) => JobFX.add('bolt', { x0, y0, z0, x1, y1, z1, life, t: -delay, seed: (Math.random() * 1000) | 0 });
  const blaze = (x, y, h, w, life) => { JobFX.fire(x, y, h, w, life); const s1 = Math.random() < 0.5 ? -1 : 1; JobFX.fire(x + s1 * w * 0.7, y, h * rand(0.55, 0.75), w * 0.8, life * 0.9); JobFX.fire(x - s1 * w * 0.6, y, h * rand(0.35, 0.5), w * 0.7, life * 0.8); };
  // breaths of shadow radiating off his hand (or anywhere): small, soft, gone in a moment
  const breathAt = (x, y, z, n, o = {}) => { for (let i = 0; i < n; i++) JobFX.add('breath', { cx: x, cy: y, a: rand(TAU), spin: Math.random() < 0.5 ? -1 : 1, speed: rand(2, 4), span: rand(1, 1.8), seed: rand(TAU), r0: rand(2, 6), dr: rand(24, 46), z: z + rand(-6, 6), vz: rand(10, 40), climb: rand(-6, 10), w: rand(1.4, 2.4), dense: rand(0.85, 1.1), life: rand(0.3, 0.5), ...o, t: -(o.delay || 0) * Math.random() }); };
  const hand = (p, ang) => [p.x + Math.cos(ang) * 14, p.y + Math.sin(ang) * 14];
  const drift = (x0, y0, z0, x1, y1, z1, o = {}) => JobFX.add('drift', { x0, y0, z0, x1, y1, z1, len: 0.35, w: 2.2, wave: 4, dense: 1, seed: rand(TAU), life: 0.5, ...o });
  const pull = (e, to, v) => { const a = angTo(e, to); e.kx = Math.cos(a) * v; e.ky = Math.sin(a) * v; };
  const send = (a, e, delay = 0) => later(delay, () => {
    if (a.dead || e.dead) return;
    if (dist(a, e) > 150) { const g = angTo(e, a); a.x = e.x + Math.cos(g) * 90; a.y = e.y + Math.sin(g) * 90; if (a.rig && a.rig.warp) a.rig.warp(a.x, a.y); for (let i = 0; i < 5; i++) FX.flame(a.x + rand(-14, 14), a.y + rand(-8, 8), { h: 22, w: 7, life: 0.5 }); }
    a.startWindup(e, 'lunge');
  });
  Player.prototype.doHit = function (a) {
    doHit0.call(this, a);
    if (!JOB.on || !a.fx || a.fx.slice(0, 2) !== 'f_') return;
    const p = this, ang = this.atkAng, hit = (e, m, o = {}) => { if (!e.dead) p.strike(e, p.atkP * m, { kb: 60, stagger: 6, tier: 3, ...o }, true); };
    const foes = (r) => G.enemies.filter(e => !e.dead && dist(p, e) < r + e.r);

    // ---- the Gloamblade
    if (a.fx === 'f_storm') G.projectiles.push(new Maelstrom(p, a));
    if (a.fx === 'f_coil') {
      // the shadow snake goes out along the line; whatever it reached has its venom burst
      G.projectiles.push(new ShadowCoil(p, ang, a.range));
      const lane = Shape.lane(p.x, p.y, ang, a.range, 70);
      later(0.12, () => { p.venomBurst(G.enemies.filter(e => !e.dead && (e.z || 0) < 70 && Shape.hits(lane, e)), a.burst); FX.ring(p.x + Math.cos(ang) * a.range, p.y + Math.sin(ang) * a.range, 8, 60, '#b8e03c', 0.3, 5); });
      Sfx.play('widowLine');
    }
    if (a.fx === 'f_harvest') {
      // venom thrown off the scythe all along its sweep, and a pool of it left on the ground in front of him
      const P0 = a.pool, cx = p.x + Math.cos(ang) * P0.ahead, cy = p.y + Math.sin(ang) * P0.ahead;
      for (let i = 0; i < 9; i++) { const q = ang - 1.3 + 2.6 * i / 8; FX.cut(p.x + Math.cos(q) * a.range * 0.8, p.y + Math.sin(q) * a.range * 0.8, 20, Math.atan2(Math.sin(q) * TILT, Math.cos(q)), 46, 2.2, { c: '#b8e03c', dark: '#16300a', life: 0.22 + i * 0.015 }); }
      FX.bitBurst(cx, cy, 14, 26, { speed: 300, up: 220, life: 0.8, cols: VENOM_BITS });
      G.projectiles.push(new VenomPool(cx, cy, P0.r, P0.life));
      p.venomBurst(foes(a.range + 10).filter(e => Math.abs(angDiff(ang, angTo(p, e))) < a.span / 2 + 0.2), a.burst);
      Sfx.play('slam');
    }
    if (a.fx === 'f_maw') {
      const e = near(p, ang, 260) || foes(300)[0];
      if (e) {
        JobFX.add('maw', { src: p, e, a: ang, life: 0.75 });
        const [hx, hy] = hand(p, ang); breathAt(hx, hy, 34, 8); emit(0.6, () => { if (Math.random() < 0.6) breathAt(hx, hy, 34, 1); });
        pull(e, { x: p.x + Math.cos(ang) * 105, y: p.y + Math.sin(ang) * 105 }, Math.max(0, dist(p, e) - 105) * 6);
        for (const d of [0.14, 0.32, 0.5]) later(d, () => { hit(e, 1.2, { kb: 40 }); FX.burst(e.x, e.y, 10, '#c0182a', { z: e.r * 1.2, speed: 180 }); FX.burst(e.x, e.y, 4, '#7a5cff', { z: e.r * 1.3, speed: 120 }); });
      }
    }
    if (a.fx === 'f_peal') {
      // three rings of darkness, like a bell struck three times; where each passes an enemy it leaves an echo,
      // and darkness rises from every echo a moment later
      for (let i = 0; i < 3; i++) later(i * 0.24, () => {
        const R = a.aoe + i * 40;
        FX.ring(p.x, p.y, 20, R, i === 2 ? '#b49cff' : '#7a5cff', 0.45, 8 - i * 2);
        emit(0.3, t => { const r = 24 + (R - 24) * Math.min(1, t / 0.28); for (let j = 0; j < 3; j++) { const q = rand(TAU); JobFX.fire(p.x + Math.cos(q) * r, p.y + Math.sin(q) * r, rand(26, 40), rand(8, 10), 0.3); } });
        for (const e of foes(R)) later(0.36, () => { JobFX.add('pool', { x: e.x, y: e.y, r: 22, life: 0.6, seed: rand(9) }); blaze(e.x, e.y, rand(60, 80), 10, 0.5); bolt(e.x, e.y, 0, e.x + rand(-8, 8), e.y, 70, 0.22); if (i) hit(e, 1.0, { kb: 120 }); });
      });
    }
    if (a.fx === 'f_vow') {
      // the shadow hand grabs what is in front of him and drags it onto the point of a reverse thrust
      const e = near(p, ang, 280);
      JobFX.add('maw', { src: p, e: e || { x: p.x + Math.cos(ang) * 130, y: p.y + Math.sin(ang) * 130, r: 10 }, a: ang, life: 0.3, claw: true });
      { const [hx, hy] = hand(p, ang); breathAt(hx, hy, 34, 10); if (e) later(0.12, () => breathAt(e.x, e.y, e.r * 1.2, 8, { dr: rand(30, 60) })); }
      if (e) { pull(e, p, 520); later(0.12, () => { JobFX.add('spear', { src: p, a: ang, len: 230, life: 0.45 }); FX.crack(e.x, e.y, 46, 1); bolt(p.x, p.y, 36, e.x + Math.cos(ang) * 60, e.y + Math.sin(ang) * 60, 30, 0.2); hit(e, 1.5, { kb: 520 }); }); }
    }
    if (a.fx === 'f_silk') {
      // threads to every enemy near him, then one pull draws them all onto the point
      const es = foes(300), pt = { x: p.x + Math.cos(ang) * 70, y: p.y + Math.sin(ang) * 70 };
      JobFX.add('silk', { src: p, a: ang, es, life: 0.85 });
      { const [hx, hy] = hand(p, ang); breathAt(hx, hy, 34, 10); es.forEach((e, i) => drift(hx, hy, 34, e.x, e.y, e.r * 1.2, { t: -i * 0.04, life: 0.35, len: 0.3 })); }
      later(0.3, () => es.forEach(e => pull(e, pt, Math.min(900, dist(e, pt) * 5))));
      later(0.5, () => { JobFX.add('lance', { x: p.x, y: p.y, z: 36, a: ang, len: 200, life: 0.3 }); es.forEach((e, i) => later(i * 0.03, () => { hit(e, 1.4, { kb: 300 }); FX.burst(e.x, e.y, 6, '#7a5cff', { z: e.r, speed: 150 }); })); });
    }
    if (a.fx === 'f_lamp') {
      // he snuffs the blade's lantern light in his shadow hand, and darkness runs out along the floor and back
      JobFX.add('snuff', { src: p, a: ang, life: 0.22 });
      breathAt(p.x + Math.cos(ang) * 30, p.y + Math.sin(ang) * 30, 40, 10, { dr: rand(20, 40) });
      const done = new Map();
      later(0.16, () => emit(0.8, t => {
        const k = t / 0.8, d = 40 + 380 * (k < 0.5 ? k / 0.5 : 1 - (k - 0.5) / 0.5), back = k >= 0.5;
        for (let j = -2; j <= 2; j++) if (Math.random() < 0.7) { const s = j * 18 + rand(-6, 6); blaze(p.x + Math.cos(ang) * d - Math.sin(ang) * s, p.y + Math.sin(ang) * d + Math.cos(ang) * s, rand(36, 52), 8, 0.32); }
        for (const e of G.enemies) {
          if (e.dead) continue;
          const f = (e.x - p.x) * Math.cos(ang) + (e.y - p.y) * Math.sin(ang), s = Math.abs(-(e.x - p.x) * Math.sin(ang) + (e.y - p.y) * Math.cos(ang)), key = back ? 2 : 1;
          if (s < 50 + e.r && Math.abs(f - d) < 26 && (done.get(e) || 0) < key) { done.set(e, key); hit(e, 1.4, { kb: back ? -160 : 160 }); FX.burst(e.x, e.y, 6, '#7a5cff', { z: e.r, speed: 140 }); }
        }
      }));
    }
    if (a.fx === 'f_wings') {
      JobFX.add('wings', { src: p, a0: ang + Math.PI, dir: -1, life: 0.6 });
      breathAt(p.x, p.y, 50, 16, { dr: rand(50, 100), life: rand(0.4, 0.6) });
      const n = foes(a.range).length;
      for (let i = 0; i < 14; i++) FX.burst(p.x + rand(-60, 60), p.y + rand(-40, 40), 1, Math.random() < 0.3 ? '#c0182a' : '#1a0e2c', { z: rand(30, 70), speed: 120 });
      if (n) later(0.3, () => { FX.text(p.x, p.y, '+' + n * 4, '#e05070', 18, 90); FX.burst(p.x, p.y, 10, '#e05070', { z: 50, speed: 90 }); });
    }

    if (a.fx === 'f_toll') {
      // the slam: the floor breaks where the giant blade lands, black fire erupts in a fan in front of him, and
      // one ring of darkness runs out like a bell struck once
      const x = p.x + Math.cos(ang) * 120, y = p.y + Math.sin(ang) * 120;
      // the fire that wrapped the raised blade goes down with it
      JobFX.fires = JobFX.fires.filter(f => !(f.z0 > 50)); JobFX.puffs = JobFX.puffs.filter(u => !(u.z0 > 50));
      JobFX.list = JobFX.list.filter(o => !(o.kind === 'breath' && o.dr < 0));
      JobFX.add('pool', { x, y, r: 60, life: 1.1, seed: rand(9) });
      FX.crack(x, y, 90, 1.6); FX.ring(x, y, 20, 200, '#7a5cff', 0.45, 10);
      if (typeof Cam !== 'undefined' && Cam.shake) Cam.shake(10, 0.35);
      for (let i = 0; i < 4; i++) blaze(x + rand(-24, 24), y + rand(-14, 14), rand(80, 104), rand(11, 13), rand(0.5, 0.65));
      for (let row = 1; row <= 2; row++) later(row * 0.08, () => { const d = 130 + row * 65; for (let j = -row; j <= row; j++) { const q = ang + j * 0.26; blaze(p.x + Math.cos(q) * d, p.y + Math.sin(q) * d, rand(70, 96) - row * 8, rand(10, 12), rand(0.45, 0.6)); } });
      for (let i = 0; i < 5; i++) { const q = ang + rand(-0.6, 0.6); bolt(x, y, 2, x + Math.cos(q) * rand(120, 200), y + Math.sin(q) * rand(120, 200), 2, 0.28, i * 0.04); }
      for (let i = 0; i < 12; i++) JobFX.add('breath', { cx: x, cy: y, a: rand(TAU), spin: Math.random() < 0.5 ? -1 : 1, speed: rand(1, 3), span: rand(0.6, 1.2), seed: rand(TAU), r0: 16, dr: rand(110, 170), z: rand(6, 30), vz: rand(20, 60), climb: rand(-6, 10), w: rand(2, 3.2), dense: rand(0.9, 1.2), life: rand(0.45, 0.7) });
      later(0.1, () => { const R = 240; emit(0.3, t => { const r = 30 + (R - 30) * Math.min(1, t / 0.28); for (let j = 0; j < 3; j++) { const q = rand(TAU); JobFX.fire(x + Math.cos(q) * r, y + Math.sin(q) * r, rand(26, 40), rand(8, 10), 0.3); } }); });
      for (const e of G.enemies) if (!e.dead && dist(e, { x, y }) < 260 + e.r) later(0.08, () => hit(e, 1.5, { kb: 420 }));
    }

    // ---- the Mourncaller
    if (a.fx === 'f_pack') {
      // the hook drags the target in, and the pack falls on it: his shadows, and pale jaws out of the dark
      const e = near(p, ang, 230, 1.4);
      if (e) {
        pull(e, p, 420);
        allies().forEach((s, i) => send(s, e, 0.12 + i * 0.08));
        // shadow circles it before the pack falls on it
        for (let i = 0; i < 10; i++) JobFX.add('breath', { cx: e.x, cy: e.y, a: rand(TAU), spin: 1, speed: rand(6, 9), span: rand(1.2, 2), seed: rand(TAU), r0: rand(30, 46), dr: -rand(14, 24), z: rand(6, 40), vz: rand(10, 30), climb: rand(-4, 10), w: rand(1.8, 2.8), dense: 1.05, life: rand(0.45, 0.65), t: -i * 0.03 });
        for (const d of [0.18, 0.3, 0.42, 0.54]) later(d, () => { FX.bite(e.x + rand(-10, 10), e.y + rand(-6, 6), e.r * rand(0.8, 1.4) + 10, 34, '#d6c8f0'); hit(e, 0.9, { kb: 30 }); FX.burst(e.x, e.y, 9, '#c0182a', { z: e.r, speed: 170 }); });
      }
    }
    if (a.fx === 'f_knell') {
      // he plants the scythe and strikes the blade like a bell: pale rings, and every shadow strikes again
      for (let i = 0; i < 3; i++) later(i * 0.2, () => FX.ring(p.x, p.y, 16, 160 + i * 90, i ? '#bfaee0' : '#f6f0ff', 0.5, 7 - i * 2));
      FX.crack(p.x, p.y, 60, 1.2);
      breathAt(p.x, p.y, 20, 14, { pal: 'pale', dr: rand(80, 140), vz: rand(20, 60), life: rand(0.45, 0.65) });
      allies().forEach(s => breathAt(s.x, s.y, 8, 6, { vz: rand(70, 110), dr: rand(10, 24), w: rand(1.8, 2.8) }));
      allies().forEach((s, i) => { later(0.15 + i * 0.05, () => FX.ring(s.x, s.y, 6, 50, '#d6c8f0', 0.3, 4)); const e = G.enemies.filter(q => !q.dead).sort((q1, q2) => dist(s, q1) - dist(s, q2))[0]; if (e) send(s, e, 0.2 + i * 0.05); });
    }
    if (a.fx === 'f_unmade') {
      // a huge rising backswing: a pale crescent goes up, and grave-light comes up along its line
      for (let i = 0; i < 7; i++) { const d = 40 + i * 22; later(i * 0.025, () => FX.flame(p.x + Math.cos(ang) * d, p.y + Math.sin(ang) * d, { h: 50 + i * 6, w: 9, life: 0.5 })); }
      FX.slash({ src: p, ang, z: 40, r: 120, ...SLASHES.MF_OATH, a0: -1.6, a1: 1.6, life: 0.3 });
      for (let i = 0; i < 9; i++) { const s2 = rand(-30, 30); drift(p.x + Math.cos(ang) * 30, p.y + Math.sin(ang) * 30, 20, p.x + Math.cos(ang) * 190 - Math.sin(ang) * s2, p.y + Math.sin(ang) * 190 + Math.cos(ang) * s2, rand(110, 160), { pal: i % 3 ? 'dark' : 'pale', t: -i * 0.03, life: rand(0.45, 0.6), w: rand(2, 3) }); }
      for (const e of foes(190)) if (Math.abs(angDiff(ang, angTo(p, e))) < 1.5 && e.vz !== undefined) e.vz = Math.max(e.vz || 0, 380);
    }
    if (a.fx === 'f_reel') {
      // every threaded enemy is reeled in on its grave thread, and the turn cuts them all
      let es = [...JOB.threads.keys()].filter(e => !e.dead);
      if (!es.length) es = foes(320);
      JobFX.add('reel', { src: p, a: ang, es, life: 0.5 });
      es.forEach(e => { for (let i = 0; i < 3; i++) drift(e.x, e.y, e.r * 1.4, p.x, p.y, 44, { pal: i ? 'dark' : 'pale', t: -i * 0.06, life: 0.4, len: 0.3 }); });
      es.forEach(e => pull(e, p, Math.min(900, Math.max(0, dist(e, p) - 50) * 6)));
      later(0.22, () => { FX.slash({ src: p, ang, z: 34, r: 130, ...SLASHES.MF_NEED, a0: 0, a1: -TAU, life: 0.24 }); es.forEach(e => { hit(e, 1.6, { kb: 260 }); FX.burst(e.x, e.y, 8, '#d6c8f0', { z: e.r * 1.4, speed: 200 }); JOB.threads.delete(e); }); });
    }
    if (a.fx === 'f_lantern') {
      // the sweep sends lantern light running out along the floor, and his shadows run with it
      JobFX.add('lightwave', { src: p, a: ang, life: 0.75 });
      // his shadows run behind the light as breaths of dark along the floor
      for (let i = 0; i < 10; i++) { const q = ang + rand(-0.55, 0.55); drift(p.x + Math.cos(q) * 30, p.y + Math.sin(q) * 30, 10, p.x + Math.cos(q) * 400, p.y + Math.sin(q) * 400, rand(8, 30), { t: -0.1 - i * 0.03, life: rand(0.6, 0.8), len: 0.25, w: rand(2, 3) }); }
      const es = G.enemies.filter(e => !e.dead && dist(p, e) < 440 && Math.abs(angDiff(ang, angTo(p, e))) < 0.7);
      es.forEach(e => later(dist(p, e) / 600, () => { hit(e, 1.2, { kb: 200 }); FX.burst(e.x, e.y, 6, '#f0d68c', { z: e.r, speed: 140 }); }));
      allies().forEach((s, i) => { const e = es[i % Math.max(1, es.length)]; if (e) send(s, e, 0.15 + i * 0.1); });
    }
    if (a.fx === 'f_moon') {
      // he throws the scythe's red moon: it spins out and back, cutting what it meets, healing him a little for
      // each shadow it passes through
      const q = JobFX.add('moon', { src: p, a: ang, reach: 260, life: 0.9 }), done = new Set();
      emit(0.9, () => {
        const m = JobFX.list.find(o => o.kind === 'moon' && o.src === p);
        if (!m || m.x === undefined) return;
        if (Math.random() < 0.6) FX.burst(m.x, m.y, 1, Math.random() < 0.5 ? '#c0182a' : '#ff9a8a', { z: 34, speed: 60 });
        if (Math.random() < 0.7) breathAt(m.x, m.y, 34, 1, { dr: rand(10, 24), life: rand(0.25, 0.4) });
        for (const e of [...G.enemies, ...allies()]) {
          if (e.dead || done.has(e) || dist(e, m) > 26 + e.r) continue;
          done.add(e);
          if (e.team === 'ally') { FX.text(p.x, p.y, '+3', '#e05070', 16, 90); FX.burst(e.x, e.y, 8, '#e05070', { z: 30, speed: 80 }); }
          else { hit(e, 1.2, { kb: 120 }); FX.burst(e.x, e.y, 8, '#c0182a', { z: e.r, speed: 160 }); }
        }
      });
      void q;
    }
  };
}
