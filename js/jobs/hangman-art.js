'use strict';
// How Hale and Hollow's gear and skills look (what they do: jobs/hangman.js). Loaded after the jobs.
//   The Verdict      an executioner's sword: broad, straight, with a squared-off end and a hole near it; bone-white
//   Hangman's Coat   a long dark coat with a high stiff collar, rope wound round the forearms and coiled on the
//                    sword shoulder, and a coil at the hip; the scarf stays. Each job wears it its own way
//   The Drop, Headsman and Gallows Hook: a pose for each, and each job's own version

// ---------------------------------------------------------------- The Verdict
BLADES.verdict = {
  half: [[0, 1.2, 1.2], [0.04, 1.5, 1.5], [0.1, 5.6, 5.6], [0.125, 3.1, 3.1], [0.3, 3.3, 3.3], [0.7, 3.4, 3.4], [0.97, 3.4, 3.4], [1, 3, 3]], core: [0.14, 0.52],
  tint: { steel: ['#14100c', '#7a7064', '#c2b6a4', '#fffaf0'], guard: ['#100c0a', '#4a3a2a', '#b89a70'], grip: '#2b1e14', soul: ['#1c1814', '#3e3630', '#6a2418'], edgeGlow: '#e9e2d4' },
  slash: HANG.slash, smear: ['#8a7e70', '#e9e2d4', '#fffaf0'],
};

// ---------------------------------------------------------------- Hangman's Coat
// iron: tarred iron fittings; fur: the hemp rope; coat: the coat itself, near black; lining: old dried red
COATS.coat = {
  iron: ['#050403', '#0e0b09', '#1c1712', '#2e261e', '#8a7a66', '#efe6d6'], fur: HANG.rope,
  coat: ['#060505', '#0d0b0a', '#18140f', '#262019', '#4e4436'], lining: ['#2a0c08', '#6a2418'],
};
{
  const C = COATS.coat, k = C.iron;
  Object.assign(C, { trim: [k[2], k[3]], leather: [k[0], k[2]], belt: k[0], buckle: k[4], legs: [k[0], k[1], k[2]], boots: [k[0], k[2], k[4]], plate: [k[1], k[2], k[3], k[4]] });
}
SETS.mourn.coat = {
  coat: ['#070605', '#110e0c', '#1e1915', '#30281f', '#5a4c3c'], lining: ['#2a0c08', '#6a2418'], hood: ['#0a0807', '#16120f', '#262019', '#3e342a'],
  fur: HANG.rope, iron: ['#050403', '#0e0b09', '#1c1712', '#2e261e', '#8a7a66', '#efe6d6'], strap: ['#2b1e14', '#9a7a52'], belt: '#1a120c',
};
SETS.gloam.coat = { iron: ['#050403', '#0e0b09', '#1c1712', '#2e261e', '#8a7a66', '#efe6d6'], fur: HANG.rope, coat: ['#060505', '#0d0b0a', '#18140f', '#262019', '#4e4436'], lining: ['#2a0c08', '#6a2418'] };

{
  const ramp = c => ({ d: PK(c[0]), m: PK(c[1]), l: PK(c[2]), h: PK(c[3]), sep: PK(c[0]), rgb: hexRGB(c[1]) });
  const ROPE = ramp(HANG.rope), COATR = ramp(['#060505', '#18140f', '#30281f', '#5a4c3c']);
  const mid = (a, b, t) => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) });
  // turns of rope round a forearm, from elbow E to hand H
  const ropeArm = (E, H) => {
    const ux = H.x - E.x, uy = H.y - E.y, L = Math.hypot(ux, uy) || 1, nx = -uy / L, ny = ux / L;
    for (let i = 0; i < 4; i++) {
      const c = mid(E, H, 0.24 + i * 0.15), a = { x: c.x + nx * 1.9 - ux / L * 0.6, y: c.y + ny * 1.9 - uy / L * 0.6 }, b = { x: c.x - nx * 1.9 + ux / L * 0.6, y: c.y - ny * 1.9 + uy / L * 0.6 };
      prLine(a, b, i % 2 ? ROPE.m : ROPE.l, true); prDot(a, ROPE.h);
    }
  };
  // a coil of rope: n loops hung from p, each a little lower and wider
  const coil = (at, n = 3) => {
    for (let i = 0; i < n; i++) {
      const pts = [];
      for (let k = 0; k <= 8; k++) { const a = k / 8 * TAU; pts.push(at(Math.cos(a) * (2.4 + i * 0.3), Math.sin(a) * (2.6 + i * 0.4) + i * 0.6, -Math.abs(Math.sin(a / 2)) * (3 + i * 0.6) - i * 0.8)); }
      for (let k = 0; k < 8; k++) prLine(pts[k], pts[k + 1], (k + i) % 3 ? ROPE.m : ROPE.l, true);
    }
  };

  // ---- the base hunter
  const shoulder0 = gearShoulder;
  gearShoulder = function (P, B, sd) {
    if (P.armour !== 'coat') { shoulder0(P, B, sd); return; }
    const s = (f, o, u) => { const q = B.at(f, sd * o, u); q.y -= B.c * sd * (o - 4.8) * TILT * 0.75; return q; };
    // a short shoulder cape of the coat's leather, its edge stitched, and the rope coiled over the sword shoulder
    gearSlab([s(-3.2, 4.6, 8.2), s(3.2, 4.6, 8.2), s(-3.6, 10.6, 6.4), s(3.6, 10.6, 6.4), s(-3, 11.4, 2.4), s(3, 11.4, 2.4)], COATR, 0.2);
    prLine(s(-3, 11.2, 2.6), s(3, 11.2, 2.6), COATR.h, true);
    if (sd > 0 && !(Math.abs(B.n) < 0.3 && B.c * sd < 0)) coil((f, o, u) => s(0.6 + f, 8.6 + o, 8.4 + u), 3);
  };
  const collar0 = gearCollar;
  gearCollar = function (P, B, under) {
    if (P.armour !== 'coat') { collar0(P, B, under); return; }
    // a high stiff collar standing up round the back of his neck, open at the throat
    for (const k of [0, -1, 1, -1.8, 1.8]) {
      const a = Math.PI + k * 0.7, at = (q, r, u) => B.at(Math.cos(a + q) * 4.2 * r, Math.sin(a + q) * 5.8 * r, u);
      if ((B.near(Math.cos(a), Math.sin(a)) < 0.2) !== under) continue;
      gearSlab([at(-0.42, 1, 7), at(0.42, 1, 7), at(-0.4, 1.12, 11.4), at(0.4, 1.12, 11.4), at(0, 1.14, 12.6)], COATR, 0);
    }
    // a coil of rope at his left hip
    if ((B.near(0.4, -1) < -0.2) === under) coil((f, o, u) => B.at(1 + f, -5.8 + o, 0.6 + u), 2);
  };
  const arm0 = gearArm;
  gearArm = function (P, A, E, H, tip, sd) {
    arm0(P, A, E, H, tip, sd);
    if (P.armour === 'coat') ropeArm(E, H);
  };

  // ---- the jobs
  const jobSh0 = jobShoulders;
  jobShoulders = function (P, B, front, toViewer, away) {
    jobSh0(P, B, front, toViewer, away);
    if (P.armour !== 'coat') return;
    const s = (sd, f, o, u) => { const q = B.at(f, sd * o, u); q.y -= B.c * sd * (o - 4.6) * TILT * 0.75; return q; };
    for (const sd of [-1, 1]) {
      if ((B.near(0, sd) > -0.2) !== front) continue;
      if (P.job === 'gloam') {
        // a narrow plate of tarred iron, and the coil of rope over it on the sword side
        gearSlab([s(sd, -2.6, 4.6, 7.8), s(sd, 2.6, 4.6, 7.8), s(sd, -2.8, 9, 6.6), s(sd, 2.8, 9, 6.6), s(sd, 0, 10, 2.8)], P.ironR || COATR, 0.3);
        if (sd > 0) coil((f, o, u) => s(sd, 0.4 + f, 8 + o, 8 + u), 2);
      } else if (sd > 0) coil((f, o, u) => s(sd, 0.6 + f, 7.6 + o, 7.4 + u), 3);   // (the Mourncaller: only the rope, over his robe)
    }
  };
  const jobCollar0 = jobCollar;
  jobCollar = function (P, B, under) {
    jobCollar0(P, B, under);
    if (P.armour !== 'coat') return;
    // the high collar (inside the Mourncaller's hood it is lower), and the coil at his hip
    const hi = P.job === 'mourn' ? 9.6 : 11.4;
    for (const k of [0, -1, 1]) {
      const a = Math.PI + k * 0.8, at = (q, r, u) => B.at(Math.cos(a + q) * 4 * r, Math.sin(a + q) * 5.6 * r, u);
      if ((B.near(Math.cos(a), Math.sin(a)) < 0.2) !== under) continue;
      gearSlab([at(-0.44, 1, 7), at(0.44, 1, 7), at(-0.4, 1.1, hi), at(0.4, 1.1, hi), at(0, 1.12, hi + 1)], COATR, 0);
    }
    if ((B.near(0.4, -1) < -0.2) === under) coil((f, o, u) => B.at(1 + f, -5.6 + o, 0.6 + u), 2);
  };
  const jobArm0 = jobArm;
  jobArm = function (P, A, E, H, sd, tipP) {
    const r = jobArm0(P, A, E, H, sd, tipP);
    if (P.armour === 'coat') ropeArm(E, H);
    return r;
  };
}

// ---------------------------------------------------------------- icons
Object.assign(ICON_PAL, { h: '#3a2e26', H: '#1e1814', u: '#d8c09a', U: '#9a7a52', x: '#55402c' });
Object.assign(ICONS, {
  // the two skills, in the shadow's colours like the rest of his skills
  headsman: [
    '.v....pppp....v.', '.v...pwwwwp...v.', '.....pwwwwp.....', '..v..pwwwwp..v..', '.....pwwwwp.....', '..v..pwwwwp..v..', '.....pwwwwp.....', '.....pwwwwp.....',
    '.....VpwwpV.....', '......VppV......', '.......VV.......', '................', '..ss..s..s..ss..', '.SSSSSkSSkSSSSS.', 'SSSSSSSkkSSSSSSS', '................',
  ],
  gallows: [
    'p...............', '.p..............', '..pv............', '...pv...........', '....pv..........', '.....pv.........', '......pv........', '.......pv.......',
    '........ww......', '.........wc.....', '..........wc....', '..w........wc...', '..wc.......wc...', '...wc.....wc....', '....wwcccwc.....', '................',
  ],
  iVerdict: [
    '......ssss......', '.....swwwwS.....', '.....swkkwS.....', '.....swwwwS.....', '.....swwwwS.....', '.....swwwwS.....', '.....swwwwS.....', '.....swwwwS.....',
    '.....swwwwS.....', '.....SswwsS.....', '..YYYYYYYYYYYY..', '...YyyyyyyyyY...', '.......xu.......', '.......ux.......', '.......xu.......', '......YyyY......',
  ],
  iCoat: [
    '....HHH..HHH....', '...HhhhHHhhhH...', '..HhhhheehhhhH..', '.HhhhhhkkhhhhhH.', '.HhhhhhkkhhhhhH.', '.HhhhhhkkhhhhhH.', '.HuuuuUkkUuuuuH.', '.HhhhhhkkhhhhhH.',
    '.HhhhhhkkhhhhhH.', '.HhhhhH..HhhhhH.', '.HhhhhH..HhhhhH.', 'HhhhhhH..HhhhhhH', 'HhhhhH....HhhhhH', 'HhhhH......HhhhH', 'HHHH........HHHH', '................',
  ],
  iGaff: [
    'uU..............', '.uU.............', '..uU............', '...uU...........', '....uU..........', '.....uU.........', '......uU........', '.......sS.......',
    '........sS......', '.........sS.....', '..........sS....', '..s........sS...', '..sS.......sS...', '...sS.....sS....', '....ssSSSsS.....', '................',
  ],
  mCoin: [
    '................', '.....SSSSSS.....', '...SSssssssSS...', '..SsswwssssssS..', '..SswnnnnnsssS..', '.SsswnnnnnssssS.', '.SsssnnnnnssssS.', '.SssssssnsssssS.',
    '.SssssssnsssssS.', '.SssssssnsssssS.', '..SsssssnssssS..', '..SSssssnsssSS..', '...SSssssssSS...', '.....SSSSSS.....', '................', '................',
  ],
  mHaft: [
    '................', '............Ux..', '...........Uux..', '..........Uux...', '.........Uux....', '........Uux.....', '.......w.w......', '......w.w.......',
    '.....Uux........', '....Uux.........', '...Uux..........', '..uuu...........', '.Uux............', 'Uux.............', '................', '................',
  ],
  mStitch: [
    '................', '.....HHHHHH.....', '...HHhhhhhhHH...', '..HhhhwhwhwhhH..', '..HhhhhhhhhhhH..', '.HhhhkkkkkkhhhH.', '.HhhkkkkkkkkhhH.', '.HhhkkkkkkkkhhH.',
    '.HhwkkkkkkkkwhH.', '.HhhkkkkkkkkhhH.', '.HhwhkkkkkkhwhH.', '.HhhhhkkkkhhhhH.', '..HhhhhhhhhhhH..', '...HHHHHHHHHH...', '................', '................',
  ],
  mGaff: [
    '.......ww.......', '.......sS.......', '.......sS.......', '.......sS.......', '.......sS.......', '.......sS.......', '.......sS.......', '.......sS.......',
    '.......sS.......', '..ss...sS.......', '...sS..sS.......', '...sS..sS.......', '....sSSsS.......', '.....SSS........', '................', '................',
  ],
});

// ---------------------------------------------------------------- poses
// The Drop: the blade raised straight up over his head in both hands and held there, then brought down in front of
// him, deep, as if through a block. Headsman: the same, held further back and longer, and it goes down harder.
// Gallows Hook: thrown like a web, from low.
const DROP_UP = mod(AP.HEAVY.G, { bPitch: 1.5, bYaw: 2.9, leanF: -0.08, twist: 0.2, crouch: 6, hR: { f: 0, s: 4, u: 112 }, hL: { f: 1, s: -1, u: 110 } });
const HEAD_UP = mod(AP.HEAVY.G, { bPitch: 1.1, bYaw: 2.9, leanF: -0.2, twist: 0.5, crouch: 9, hR: { f: -6, s: 6, u: 108 }, hL: { f: -4, s: 0, u: 106 } });
// (it comes down a little out to his sword side, not dead along his middle, so that the blade shows from in front and
// from behind; and it stops short of the ground, so that it is never cut off at his feet)
const DROP_S = mod(AP.HEAVY.S, { crouch: 21, twist: -0.1, hR: { f: 30, s: 8, u: 44 }, hL: { f: 27, s: 3, u: 46 }, bYaw: 0.75, bPitch: -0.72 });
const DROP_F = mod(AP.HEAVY.F, { crouch: 22, twist: -0.2, hR: { f: 26, s: 10, u: 44 }, hL: { f: 24, s: 5, u: 46 }, bYaw: 0.9, bPitch: -0.6 });
Object.assign(AP, {
  DROP: { G: DROP_UP, S: DROP_S, F: DROP_F, E: AP.HEAVY.E },
  HEADSMAN: { G: HEAD_UP, S: mod(DROP_S, { crouch: 22, leanF: 0.6 }), F: mod(DROP_F, { crouch: 22, leanF: 0.5 }), E: AP.HEAVY.E },
  GALLOWS: AP.TRAP,
  // the Gloamblade raises his shadow hand beside the blade; the Mourncaller stands the scythe upright, then drives it down
  GF_DROP: { G: mod(DROP_UP, { hL: { f: 12, s: -10, u: 104 } }), S: DROP_S, F: DROP_F, E: AP.HEAVY.E },
  MF_DROP: { G: AP.MH1.G, S: AP.MH1.S, F: AP.MH1.F },
});
Object.assign(SLASHES, {
  DROP: { a0: 1.9, a1: -0.25, tilt: 1.45, w: 30, r: 210, big: true, life: 0.26 },
  HEADSMAN: { a0: 2.1, a1: -0.3, tilt: 1.45, w: 36, r: 220, big: true, life: 0.28 },
  GF_DROP: { a0: 1.9, a1: -0.25, tilt: 1.45, w: 34, r: 220, big: true, life: 0.28, cols: DARK_SLASH },
  MF_DROP: { a0: 1.9, a1: -0.25, tilt: 1.45, w: 34, r: 200, big: true, life: 0.28, cols: GHOST_SLASH },
});
FIN.gloam.verdict = { id: 'GF_DROP', name: 'BLACK DROP', wind: 0.22, hold: 0.2, active: 0.08, rec: 0.55, span: 0.38, range: 310, mult: 6.4, stagger: 24, kb: 120, tier: 4, step: 26, fx: 'f_drop', verdict: true, kill: 0.25, down: 1.6 };
FIN.mourn.verdict = { id: 'MF_DROP', name: 'LONG DROP', wind: 0.24, hold: 0.14, active: 0.08, rec: 0.55, span: 0.5, range: 280, mult: 6.4, stagger: 24, kb: 160, tier: 4, step: 20, fx: 'f_drop', verdict: true, kill: 0.25, down: 1.6 };
{
  // each job's own Headsman and Gallows Hook, put in place with the rest of its poses
  const SKH = {
    gloam: { HEADSMAN: { G: mod(HEAD_UP, { hL: { f: 10, s: -12, u: 100 } }), S: mod(DROP_S, { crouch: 22, leanF: 0.6 }), F: mod(DROP_F, { crouch: 22, leanF: 0.5 }), E: AP.HEAVY.E }, sH: { ...SLASHES.HEADSMAN, cols: DARK_SLASH } },
    mourn: { HEADSMAN: { G: AP.MH1.G, S: AP.MH1.S, F: AP.MH1.F }, sH: { ...SLASHES.HEADSMAN, cols: GHOST_SLASH } },
  };
  const BASEH = { HEADSMAN: AP.HEADSMAN, sH: SLASHES.HEADSMAN };
  const use0 = jobUse;
  jobUse = function (job) {
    use0(job);
    const S = SKH[job] || BASEH;
    AP.HEADSMAN = S.HEADSMAN; SLASHES.HEADSMAN = S.sH;
    AP.GALLOWS = AP.TRAP;
  };
}
