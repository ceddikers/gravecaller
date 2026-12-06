'use strict';
// Hollow's dirty tricks, and the pair's new combos built on them (a concept, tools/ only). Hale is slow and heavy;
// Hollow fights dirty: grit in the eyes, a fake throw, a rope laid to trip you, tacks on the stones, a knife in the
// back, a fake stagger. Every trick still follows the fight's rule: a dark rope is only rope, a lit one is about to
// hit, and every blow that lands is shown by its warning first. Scenes as in twins-scene.js.

// ---- Hollow's poses for these
const HOD = {
  // Grit: down low, the left hand raking a fistful off the stones ...
  scoop: { crouch: 20, lean: 0.55, head: 0.3, twist: -0.3, turn: 0.1, hR: { f: 6, s: 12, u: -26 }, hL: { f: 26, s: -2, u: -44 } },
  scoop2: { crouch: 21, lean: 0.5, head: 0.32, twist: -0.4, turn: 0.15, hR: { f: 4, s: 12, u: -26 }, hL: { f: 12, s: -6, u: -44 } },
  // ... and flung up into your face, the body unwinding behind it
  fling: { crouch: 5, lean: 0.14, twist: 0.55, head: 0.05, turn: -0.2, hR: { f: -8, s: 14, u: -24 }, hL: { f: 30, s: 2, u: 2 } },
  // a knife drawn from the left sleeve by the right hand ...
  cuff: { crouch: 3, twist: -0.35, lean: 0.02, head: 0.06, turn: 0.2, hR: { f: 10, s: -6, u: -12 }, hL: { f: 8, s: -8, u: -16 } },
  // ... and flicked out side-arm
  flick: { crouch: 5, twist: 0.45, lean: 0.16, head: 0.1, turn: -0.1, hR: { f: 30, s: 10, u: 0 }, hL: { f: -4, s: -12, u: -26 } },
  // Possum: down on one knee, a hand on the stones, head hung (his eye stays lit)
  hurt: { crouch: 26, lean: 0.45, head: 0.5, twist: 0.15, gnd: [[12, 8, 0], [-16, -8, 12]], hR: { f: 14, s: 12, u: -36 }, hL: { f: 20, s: -6, u: -40 } },
  // ... and up off it, the hook ripped upward from the stones
  snap: { crouch: 6, lean: -0.1, twist: 0.4, head: -0.06, turn: -0.1, hR: { f: 24, s: 8, u: 22 }, hL: { f: -6, s: -14, u: -24 } },
  // flat under a blow: as low as a man can squat, head down
  duck: { crouch: 36, lean: 0.7, head: 0.6, gnd: [[8, 8, 0], [2, -8, 0]], hR: { f: 14, s: 6, u: -36 }, hL: { f: 14, s: -6, u: -36 } },
  // Trip Line: kneeling, the hook jammed into a crack in the stones ...
  jam: { crouch: 24, lean: 0.5, head: 0.4, gnd: [[14, 8, 0], [-14, -8, 10]], hR: { f: 26, s: 4, u: -42 }, hL: { f: 12, s: -10, u: -30 } },
  // ... backing off, paying the rope out low ...
  pay: { crouch: 8, lean: 0.12, head: 0.1, hR: { f: 12, s: 8, u: -30 }, hL: { f: 6, s: -8, u: -24 } },
  // ... and the yank: down on his heels, hauling back with both hands
  yank: { crouch: 18, lean: -0.38, twist: -0.3, head: 0.0, hR: { f: -10, s: 10, u: -22 }, hL: { f: 6, s: -4, u: -24 }, gnd: [[-16, 6, 0], [12, -6, 0]] },
  // Tacks: a low backhand sweep, scattering them across the stones in front of him
  sowBack: { crouch: 9, lean: 0.2, twist: -0.5, head: 0.1, turn: 0.2, hR: { f: -6, s: 16, u: -30 }, hL: { f: 4, s: -10, u: -24 } },
  sowOut: { crouch: 10, lean: 0.26, twist: 0.45, head: 0.12, turn: -0.2, hR: { f: 24, s: -8, u: -30 }, hL: { f: -2, s: -12, u: -26 } },
};
const TW_GRIT = ['#d8ccb4', '#a89a84', '#6e6456', '#efe6d4'];
const TW_IRON = ['#16181c', '#3a3e46', '#8a909a', '#e4ecf4'];

// Blinded: everything past a small circle round the hunter goes dark, in soft steps (light may stay soft). Warnings are
// drawn again over the dark, at full strength: being blinded hides bodies, never what is about to hit.
function twBlind(g, S, k, marks) {
  if (k <= 0 || (S.game && !S.caught)) return;
  const p = G.player, cx = scrX(p.x, p.y), cy = scrY(p.x, p.y, 18), r0 = 30 / AU * 1.905, r1 = r0 * 2.6;
  g.save();
  const gr = g.createRadialGradient(cx, cy, r0, cx, cy, r1);
  gr.addColorStop(0, 'rgba(4,3,2,0)'); gr.addColorStop(0.35, `rgba(4,3,2,${0.45 * k})`); gr.addColorStop(0.7, `rgba(4,3,2,${0.74 * k})`); gr.addColorStop(1, `rgba(4,3,2,${0.84 * k})`);
  g.fillStyle = gr; g.fillRect(cx - 3000, cy - 3000, 6000, 6000);
  g.restore();
  for (const m of marks || []) if (TwScene.t >= m.t0 && TwScene.t < m.t1) Shape.draw(g, twShape(S, typeof m.s === 'function' ? m.s(S, TwScene) : m.s), m.full ? 1 : (TwScene.t - m.t0) / (m.t1 - m.t0), TW_COL[m.col || 'red'], m.style || 'solid');
}
// how blind, from the moment it starts (a quick close-in) to the end (a slow clearing)
const twBlindK = (t, t0, t1) => t < t0 ? 0 : t < t0 + 0.12 ? (t - t0) / 0.12 : t < t1 ? 1 : Math.max(0, 1 - (t - t1) / 0.5);

// the grit fling itself: a spray of it out of his hand, a cloud rolling after, and a haze hanging where it reached
function twGritFling(h, ang, reach = 150) {
  FX.bitBurst(h.x, h.y, h.u, twN(40), { cols: TW_GRIT, speed: 400, up: 60, life: 0.5, ang, spread: 0.5 });
  TwFX.star(h.x, h.y, h.u, 0.6, ang);
  FX.bitBurst(h.x, h.y, h.u, twN(10), { cols: TW_GRIT, speed: 240, up: 120, life: 0.6, ang, spread: 0.7 });
  for (let i = 0; i < twN(14); i++) FX.dust(h.x, h.y, 1, ang + rand(-0.4, 0.4), { speed: rand(180, 320), size: 12, up: 24, life: 0.8 });
  TwFX.later(0.18, () => { for (let i = 0; i < twN(6); i++) { const d = rand(0.6, 1) * reach, a = ang + rand(-0.45, 0.45); FX.dust(h.x + Math.cos(a) * d, h.y + Math.sin(a) * d, 1, null, { speed: 20, size: 13, up: 16, life: 1.4 }); } });
  FX.ring(h.x, h.y, h.u, 22, '#d8ccb4', 0.22, 2);
}

// ======================================================================== Hollow: Grit
// Down low, his left hand rakes a fistful off the stones (a scrape, 0.45 s), then flings it up into your face: a
// cone 150 out. Caught: Blinded 2.2 s (the yard goes dark past a small circle round you; warnings still show). He
// uses it the way a cheat would: while you can't see him he walks round behind you and puts his heel in your back.
{
  const O = [-40, 0], P = [80, 12], FL = 0.62, BK = [170, -16], KICK = 2.05;
  const kickCone = { k: 'cone', x: BK[0], y: BK[1], ang: Math.PI - 0.12, span: 1.0, r: 110 };
  const marks = [{ t0: 0.2, t1: FL, s: { k: 'cone', x: O[0], y: O[1], ang: 0, span: 1.1, r: 150 } }, { t0: KICK - 0.32, t1: KICK, s: kickCone }];
  twScene('ogrit', {
    name: 'Grit', dur: 3.6, cam: [50, -20], zoom: 1.2,
    line: 'Down low, his left hand rakes a fistful off the stones, then flings it up into your face: a cone 150 out. Caught, you are Blinded 2.2 s (warnings still show). While you can\'t see, he walks round behind you and kicks you in the back.',
    hollow: { keys: [
      { t: 0, p: { ...HOLLOW_IDLE, x: O[0], y: O[1], face: 0, lit: 0 } },
      { t: 0.12, p: { lit: 1 } },
      { t: 0.3, p: HOD.scoop }, { t: 0.5, p: HOD.scoop2 },
      { t: FL, p: HOD.fling },
      { t: 0.85, p: { ...HOLLOW_IDLE, crouch: 4, lean: 0.06 } },
      // round behind you, quietly, the long glide
      { t: 1.25, p: { ...HOLLOW_IDLE, x: 40, y: -70, face: -0.3 } },
      { t: 1.6, p: { ...HOLLOW_IDLE, x: BK[0] - 10, y: BK[1] - 30, face: Math.PI * 0.85 } },
      { t: KICK - 0.25, p: { ...HOP.knee, x: BK[0], y: BK[1], face: Math.PI - 0.12 } },
      { t: KICK, p: HOP.kick }, { t: KICK + 0.25, p: HOP.kick },
      { t: 2.7, p: { ...HOLLOW_IDLE, x: BK[0] + 50, y: BK[1] - 10, lit: 0 } },
      { t: 3.6, p: { ...HOLLOW_IDLE } },
    ] },
    hunter: [{ t: 0, at: P, look: Math.PI }, { t: 1.5, face: [-80, 30] }],
    marks,
    ev: [
      // the scrape: grit and dust off the stones under his raking hand
      ...[0.32, 0.38, 0.44, 0.5, 0.56].map(t => [t, S => { const h = TwR.hand(S, 'hollow', 'L')(); FX.dust(h.x, h.y, 2, twAn(S, Math.PI), { speed: 50, size: 6 }); FX.bitBurst(h.x, h.y, 1, 3, { cols: TW_GRIT, speed: 60, up: 60, life: 0.35 }); }]),
      [FL, S => twGritFling(TwR.hand(S, 'hollow', 'L')(), twAn(S, 0))],
      [FL + 0.08, S => { if (twMissed()) return; const p = G.player; twPHit(p, 4, S.hollow, { shove: 200 }); FX.bitBurst(p.x, p.y, 34, twN(10), { cols: TW_GRIT, speed: 120, up: 80, life: 0.5 }); TwFX.star(p.x, p.y, 34, 0.5, 0.2); }],
      [KICK, S => { if (twMissed()) return; const p = G.player; twPHit(p, 10, S.hollow, { shove: 560 }); TwFX.sting(p.x + 10, p.y, 30, 1.2, { ang: twAn(S, Math.PI) }); FX.dust(p.x, p.y, 6, twAn(S, Math.PI), { speed: 160, size: 8 }); }],
    ],
    over(g, S, T) { twBlind(g, S, twBlindK(T.t, FL + 0.1, FL + 2.3), marks); },
  });
}

// ======================================================================== Hollow: Feint
// The Hook's wind-up to the life, the blue flash and all; but the rope in his hand stays dark and its lane is only
// outlined, never filled: he keeps hold. The hook jerks out a little way and back. The real throw comes 0.45 s later,
// at wherever you dodged to, red (not to be countered), quick. Caught, you are dragged to his feet and kicked away.
{
  const O = [-300, 10], P = [160, 10], FAKE = 1.0, REAL = 1.45, BITE = 1.63, LET = 2.35, KICK = 2.5;
  let at = null;
  twScene('ofeint', {
    name: 'Feint', dur: 4.6, cam: [-40, 0], zoom: 1.0,
    line: 'The Hook\'s wind-up and blue flash, but the rope stays dark and the lane is only outlined: he keeps hold. The real throw comes 0.45 s later at wherever you dodged to, red and quick. Read the rope, not the flash.',
    hollow: { keys: [
      { t: 0, p: { ...HOLLOW_IDLE, x: O[0], y: O[1], face: 0, lit: 0 } },
      { t: 0.15, p: { ...HOP.loopA, lit: 1 } }, { t: 0.4, p: HOP.loopB }, { t: 0.62, p: HOP.loopA }, { t: 0.85, p: HOP.loopB },
      { t: FAKE, p: HOP.release },
      // a snatch back, and the real one, flat and fast, turned toward where you went
      { t: 1.18, p: { ...HOP.loopA, crouch: 8 } },
      { t: REAL, p: { ...HOP.release, face: 0.42 } },
      { t: BITE + 0.1, p: { ...HOP.haul, face: 0.3 } }, { t: 1.95, p: HOP.haul2 }, { t: 2.15, p: HOP.haul },
      { t: KICK - 0.2, p: { ...HOP.knee, face: 0.1 } }, { t: KICK, p: HOP.kick }, { t: KICK + 0.25, p: HOP.kick },
      { t: 3.0, p: { ...HOLLOW_IDLE, lit: 0 } }, { t: 4.6, p: { ...HOLLOW_IDLE } },
    ] },
    hunter: [{ t: 0, at: P, look: Math.PI }, { t: 0.86, dash: [170, 150] }],
    marks: [
      { t0: 0.15, t1: FAKE, s: { k: 'lane', x: O[0], y: O[1], ang: 0, len: 600, w: 50 }, col: 'blue', style: 'next' },
      { t0: 1.2, t1: REAL, s: (S) => { if (TwScene.t < REAL - 0.05 || !at) at = twBack(S, G.player.x, G.player.y); return { k: 'lane', x: O[0], y: O[1], to: at, w: 50 }; } },
    ],
    ev: [
      // the blue flash, exactly as the real Hook's
      [0.85, S => { const h = TwR.hand(S, 'hollow', 'R')(); FX.ring(h.x, h.y, 6, 34, '#5aaaff', 0.35, 3); TwFX.glint(h); }],
      // the fake: out 90 and snatched back, the rope dark the whole time
      [FAKE, S => TwR.throw(S, TwR.fly(S, TwR.hand(S, 'hollow', 'R'), () => { const h = TwR.hand(S, 'hollow', 'R')(); return { x: h.x + 90, y: h.y + 6, u: h.u + 6 }; }, FAKE, 0.12, 4), null, 0.05)],
      [FAKE + 0.12, S => { S.rope.set({ B: TwR.fly(S, () => S.rope.P[S.rope.N - 1], TwR.hand(S, 'hollow', 'R'), FAKE + 0.12, 0.12, 4) }); const h = TwR.hand(S, 'hollow', 'R')(); TwFX.whip({ x: h.x + 80, y: h.y, u: h.u }); }],
      [FAKE + 0.25, S => TwR.home(S)],
      // the real one: the rope lights as it goes
      [REAL, S => { TwR.throw(S, TwR.fly(S, TwR.hand(S, 'hollow', 'R'), TwR.hunter(), REAL, BITE - REAL, 6), null, 0.04); S.rope.litGo = 1; }],
      [BITE, (S, T) => { const p = G.player; S.rope.set({ B: TwR.hunter(), slack: 0.02 }); if (twMissed()) return; twPHit(p, 8, S.hollow, { shove: 0, down: false }); TwFX.sting(p.x, p.y, 28, 1.3, { ang: Math.atan2(p.y - S.hollow.y, p.x - S.hollow.x) }); TwFX.bite({ x: p.x, y: p.y, u: 28 });
        T.drag = { x0: p.x, y0: p.y, ...twO(S, O[0] + 64, O[1] + 14, 'x1', 'y1'), t: 0, dur: LET - BITE - 0.05 }; }],
      // dragged along the stones: a furrow of dust behind
      ...[1.75, 1.85, 1.95, 2.05, 2.15, 2.25].map(t => [t, () => { if (twMissed()) return; const p = G.player; FX.dust(p.x, p.y, 2, null, { speed: 50, size: 7 }); FX.bitBurst(p.x, p.y, 1, 2, { cols: TW_CHIPS, speed: 60, up: 50, life: 0.3 }); }]),
      [LET, S => { S.rope.set({ B: TwR.fly(S, () => S.rope.P[S.rope.N - 1], TwR.hand(S, 'hollow', 'R'), LET, 0.2, 4), slack: 0.1 }); S.rope.litGo = 0; }],
      [LET + 0.22, S => TwR.home(S)],
      [KICK, S => { if (twMissed()) return; const p = G.player; twPHit(p, 12, { x: p.x - 40, y: p.y }, { down: true, shove: 720 }); TwFX.sting(p.x - 8, p.y, 26, 1.4, { ang: twAn(S, 0) }); FX.dust(p.x, p.y, 8, twAn(S, 0), { speed: 180, size: 9 }); }],
    ],
  });
}

// ======================================================================== Hollow: Trip Line
// He kneels and jams the hook into a crack in the stones, then backs away paying the rope out low across the yard:
// dark rope, lying flat. Cross it and it lights from his hand to the hook as he yanks (0.25 s): you are tripped
// (knocked down, GET UP works). Step round its ends, dash across it, or hit the hook out of the crack.
{
  const A = [-200, 60], B = [220, 60], YANK = 2.12;
  twScene('otrip', {
    name: 'Trip Line', dur: 4.4, cam: [10, 10], zoom: 1.0,
    line: 'He jams the hook into a crack and backs away paying the rope out low across the yard. Cross it and it lights as he yanks: tripped, knocked down. Step round its ends, dash across it, or hit the hook out.',
    hollow: { keys: [
      { t: 0, p: { ...HOLLOW_IDLE, x: A[0] + 36, y: A[1] - 8, face: Math.PI, lit: 0 } },
      { t: 0.15, p: { lit: 1 } },
      { t: 0.35, p: HOD.jam }, { t: 0.62, p: { ...HOD.jam, crouch: 26, hR: { f: 24, s: 4, u: -44 } } },
      // backing away, facing the hook, the rope paying out of his hand
      { t: 0.9, p: { ...HOD.pay, x: A[0] + 70, y: A[1] - 8 } },
      { t: 1.8, p: { ...HOD.pay, x: B[0], y: B[1] - 8, lit: 0 } },
      { t: YANK - 0.12, p: { ...HOD.pay, crouch: 12, lit: 1 } },
      { t: YANK, p: HOD.yank }, { t: YANK + 0.3, p: { ...HOD.yank, lean: -0.3 } },
      // he flicks the hook out of the crack and reels it in
      { t: 2.9, p: { ...HOP.haul2, gnd: null } }, { t: 3.3, p: { ...HOLLOW_IDLE, lit: 0 } }, { t: 4.4, p: { ...HOLLOW_IDLE } },
    ] },
    hunter: [{ t: 0, at: [-150, -130], look: 1.2 }, { t: 1.42, run: [-30, 250] }],
    marks: [{ t0: YANK - 0.3, t1: YANK, s: S => { const h = TwR.hand(S, 'hollow', 'R')(); return { k: 'lane', x: A[0], y: A[1], to: twBack(S, h.x, h.y), w: 30 }; }, col: 'grab' }],
    ev: [
      [0.3, S => S.rope.off()],
      // the hook into the stones
      [0.5, S => { const [x, y] = twXY(S, A[0], A[1]); TwR.throw(S, TwR.at(S, A[0], A[1], 1), null, 0.4); TwFX.sting(x, y, 2, 0.8); TwFX.chips(x, y, 2, 8, TW_CHIPS); TwFX.crack(x, y, 18, 4); }],
      // paid out: lying slack on the stones
      [0.9, S => S.rope.set({ slack: 0.3 })],
      [1.8, S => S.rope.set({ slack: 0.06 })],
      // the yank: tight, lit from his hand to the hook, up off the stones in a spray of grit along its whole length
      [YANK, S => {
        S.rope.set({ slack: 0.0 }); S.rope.litGo = 1;
        for (let i = 3; i < S.rope.N - 2; i += 3) { const q = S.rope.P[i]; FX.dust(q.x, q.y, 1, null, { speed: 50, size: 6, up: 30 }); FX.bitBurst(q.x, q.y, 2, 2, { cols: TW_CHIPS, speed: 60, up: 90, life: 0.35 }); }
        if (twMissed()) return; const p = G.player; twPHit(p, 8, { x: p.x - 14, y: p.y - 40 }, { down: true, shove: 700 }); TwFX.sting(p.x, p.y, 8, 1.2, { ang: twAn(S, Math.PI / 2) }); TwFX.twang({ ...twO(S, A[0], A[1]), u: 2 });
      }],
      [YANK + 0.5, S => { S.rope.litGo = 0; S.rope.set({ slack: 0.15 }); }],
      [2.8, S => { const [x, y] = twXY(S, A[0], A[1]); TwFX.chips(x, y, 2, 6, TW_CHIPS); FX.dust(x, y, 4, null, { size: 6 }); S.rope.set({ B: TwR.fly(S, TwR.at(S, A[0], A[1], 1), TwR.hand(S, 'hollow', 'R'), 2.8, 0.45, 20), slack: 0.1 }); }],
      [3.27, S => TwR.home(S)],
    ],
  });
}

// ======================================================================== Hollow: Tacks
// Backing away from you, he sweeps a hand low and sows iron tacks over the stones between you, two handfuls. They lie
// glinting for 6 s. Running over them hurts a little each step and slows you to under half speed while you're on them.
// Go round, or wait; they are where he wants you not to be.
{
  const tacks = [];
  const sow = (S, t0) => { const h = TwR.hand(S, 'hollow', 'R')(); for (let i = 0; i < twN(15, 0.5); i++) tacks.push({ t0, fx: h.x, fy: h.y, fu: h.u, ...twO(S, rand(-10, 150), rand(-55, 55)), fl: rand(0.25, 0.42), sp: rand(TAU), down: false }); FX.bitBurst(h.x, h.y, h.u, 4, { cols: TW_IRON, speed: 200, up: 80, life: 0.3, ang: Math.PI, spread: 0.8 }); };
  const onTacks = p => tacks.some(k => k.down && Math.hypot(k.x - p.x, (k.y - p.y)) < 16);
  twScene('otacks', {
    name: 'Tacks', dur: 4.0, cam: [20, -10], zoom: 1.2,
    line: 'Backing away, he sweeps a hand low and sows iron tacks over the stones between you. They lie 6 s; running over them hurts each step and slows you to under half speed. Go round.',
    hollow: { keys: [
      { t: 0, p: { ...HOLLOW_IDLE, x: 60, y: 0, face: Math.PI, lit: 0 } },
      { t: 0.15, p: { lit: 1 } },
      { t: 0.35, p: { ...HOD.sowBack, x: 90, y: 0 } }, { t: 0.55, p: { ...HOD.sowOut, x: 110, y: 0 } },
      { t: 0.75, p: { ...HOD.sowBack, x: 150, y: 4 } }, { t: 0.95, p: { ...HOD.sowOut, x: 175, y: 4 } },
      { t: 1.4, p: { ...HOLLOW_IDLE, x: 260, y: 0, lit: 0 } }, { t: 4.0, p: { ...HOLLOW_IDLE, x: 270, y: 0 } },
    ] },
    hunter: [{ t: 0, at: [-150, 0], look: 0 }, { t: 0.9, run: [205, 0] }],
    // (the field, once sown: outlined while it lies there, the way a lasting danger is)
    marks: [{ t0: 1.3, t1: 4.0, s: { k: 'lane', x: -18, y: 0, ang: 0, len: 186, w: 124 }, style: 'next', full: true }],
    start: S => { tacks.length = 0; delete G.player.moveMult; },
    ev: [[0.55, S => sow(S, 0.55)], [0.95, S => sow(S, 0.95)], [3.9, () => delete G.player.moveMult]],
    step(S, T) {
      for (const k of tacks) if (!k.down && T.t > k.t0 + k.fl) { k.down = true; FX.bitBurst(k.x, k.y, 1, 1, { cols: TW_IRON, speed: 40, up: 40, life: 0.2 }); if (Math.random() < 0.3) TwFX.glint({ x: k.x, y: k.y, u: 2 }); }
      const p = G.player, on = onTacks(p);
      if (on) { p.moveMult = () => 0.4; if (!T.tackT || T.t - T.tackT > 0.32) { T.tackT = T.t; p.hurtFlash = Math.max(p.hurtFlash, 0.15); FX.bitBurst(p.x, p.y, 3, 4, { cols: ['#c82828', '#7a1414'], speed: 50, up: 60, life: 0.35 }); TwFX.sparks(p.x, p.y, 3, 3); } }
      else if (T.tackT && T.t - T.tackT > 0.4) delete p.moveMult;
      if (Math.random() < 0.06) { const k = pick(tacks.filter(q => q.down)); if (k) TwFX.glint({ x: k.x, y: k.y, u: 2 }); }
    },
    under(g, S, T) {
      if (!tacks.length) return;
      const L = PixLayer.begin(g), C = TW_IRON.map(PK);
      for (const k of tacks) {
        if (T.t < k.t0) continue;
        const f = clamp((T.t - k.t0) / k.fl, 0, 1), x = lerp(k.fx, k.x, f), y = lerp(k.fy, k.y, f), u = k.down ? 0 : lerp(k.fu, 0, f) + Math.sin(Math.PI * f) * 18;
        const X = Math.round(scrX(x, y) * ART_S), Y = Math.round(scrY(x, y, u) * ART_S), r = Math.floor((k.sp + T.t * (k.down ? 0 : 20)) / (Math.PI / 2)) & 1;
        // a little four-pointed iron star: dark body, a lit point
        if (k.down) { L.dot(X + 1, Y + 2, PK('#0a0807')); L.dot(X - 1, Y + 2, PK('#0a0807')); }
        L.dot(X, Y, C[2]); L.dot(X - 1, Y, C[1]); L.dot(X + 1, Y, C[1]); L.dot(X, Y - 1, C[r ? 3 : 2]); L.dot(X, Y + 1, C[0]);
        L.dot(X + (r ? 2 : -2), Y + (r ? -1 : 1), C[0]); L.dot(X + (r ? -2 : 2), Y + (r ? 1 : -1), C[1]);
      }
      L.end();
    },
  });
}

// ======================================================================== Hollow: Cheap Shot
// You are laying into Hale's back while his axe is stuck. A glint at Hollow's cuff (0.3 s), and a knife flicked
// side-arm into your back: a thin fast lane. It breaks your combo and you Bleed for 3 s. Watch the glint, dash.
{
  const H = [0, 0], O = [-330, 130], FLICK = 1.0, HIT = 1.16;
  let knife = null;
  twScene('ocheap', {
    name: 'Cheap Shot', dur: 3.4, cam: [-120, 10], zoom: 1.0,
    line: 'While you lay into Hale\'s back, a glint at Hollow\'s cuff (0.3 s) and a knife flicked into yours: a thin fast lane. It breaks your combo and you Bleed for 3 s. Watch for the glint.',
    hale: { breathe: 0.4, keys: [
      { t: 0, p: { ...HLP.wrench(1), x: H[0], y: H[1], face: 0, lit: 0 } }, { t: 0.3, p: HLP.wrench(0) }, { t: 0.6, p: HLP.wrench(1.2) }, { t: 0.9, p: HLP.wrench(0.2) },
      { t: 1.25, p: { ...HLP.dropDown, crouch: 7, lean: 0.12, hR: { f: 14, s: 8, u: -4 }, hL: { f: 12, s: -4, u: 0 }, wy: 0.2, wp: 1.0, wlvl: 0 } },
      { t: 2.0, p: { ...HALE_IDLE, lgrab: 0, face: Math.PI * 0.9, lit: 1 } }, { t: 3.4, p: { ...HALE_IDLE, face: Math.PI * 0.9, lit: 0 } },
    ] },
    hollow: { keys: [
      { t: 0, p: { ...HOLLOW_IDLE, x: O[0], y: O[1], face: -0.3, lit: 0 } },
      { t: 0.55, p: { ...HOD.cuff, lit: 1 } }, { t: 0.82, p: HOD.cuff },
      { t: FLICK, p: HOD.flick }, { t: 1.4, p: { ...HOLLOW_IDLE, lit: 0 } }, { t: 3.4, p: { ...HOLLOW_IDLE } },
    ] },
    hunter: [{ t: 0, at: [-86, 14], look: 0, face: [0, 0] }, { t: 0.1, hit: 2 }, { t: 0.75, hit: 1 }],
    marks: [{ t0: 0.7, t1: FLICK, s: S => ({ k: 'lane', x: O[0], y: O[1], to: twBack(S, G.player.x, G.player.y), w: 16 }) }],
    start: () => { knife = null; },
    ev: [
      [0.7, S => { const h = TwR.hand(S, 'hollow', 'R')(); TwFX.glint({ x: h.x, y: h.y, u: h.u + 2 }); FX.ring(h.x, h.y, h.u, 12, '#e4ecf4', 0.2, 1.5); }],
      [FLICK, S => { const h = TwR.hand(S, 'hollow', 'R')(); knife = { t0: FLICK, a: { x: h.x, y: h.y, u: h.u } }; }],
      [HIT, S => { knife = null; if (twMissed()) return; const p = G.player; twPHit(p, 9, { x: p.x - 40, y: p.y + 30 }, { shove: 240 }); TwFX.sting(p.x - 6, p.y, 30, 0.9, { ang: Math.atan2(p.y - S.hollow.y, p.x - S.hollow.x) }); TwFX.sparks(p.x, p.y, 30, 6); }],
      // bleeding: a few drops a beat
      ...[1.4, 1.75, 2.1, 2.45, 2.8, 3.15].map(t => [t, () => { if (twMissed()) return; const p = G.player; FX.bitBurst(p.x, p.y, 20, 3, { cols: ['#c82828', '#7a1414', '#e05050'], speed: 30, up: 30, life: 0.5 }); }]),
    ],
    // the knife in flight: a short bright sliver and its streak
    over(g, S, T) {
      if (!knife) return;
      const p = G.player, k = clamp((T.t - knife.t0) / (HIT - knife.t0), 0, 1), a = knife.a, b = { x: p.x, y: p.y, u: 30 };
      const at = q => ({ x: lerp(a.x, b.x, q), y: lerp(a.y, b.y, q), u: lerp(a.u, b.u, q) });
      const L = PixLayer.begin(g), sc = q => [Math.round(scrX(q.x, q.y) * ART_S), Math.round(scrY(q.x, q.y, q.u) * ART_S)];
      const [x0, y0] = sc(at(Math.max(0, k - 0.25))), [x1, y1] = sc(at(Math.max(0, k - 0.06))), [x2, y2] = sc(at(k));
      L.line(x0, y0, x1, y1, PK('#8a909a')); L.line(x1, y1, x2, y2, PK('#e4ecf4')); L.dot(x2, y2, PK('#ffffff'));
      L.end();
    },
  });
}

// ======================================================================== Hollow: Possum
// You hit him hard and he crumples to one knee, head hung, like a real stagger; but his eye stays lit (a real stagger
// puts it out). Come in close for the free hits and he snaps up off the knee, ripping the hook up out of the stones: a
// short cone, knocked down. Watch the eye: lit means a trick. Wait (he gets up after 2 s) or strike from range.
{
  const O = [0, 0], DOWN = 0.75, SNAP = 1.95;
  twScene('opossum', {
    name: 'Possum', dur: 3.8, cam: [-40, -20], zoom: 1.3,
    line: 'Hit hard, he crumples to one knee like a real stagger, but his eye stays lit (a real stagger puts it out). Come in for the free hits and he snaps up, ripping the hook up off the stones: knocked down. Lit eye: a trick.',
    hollow: { keys: [
      { t: 0, p: { ...HOLLOW_IDLE, x: O[0], y: O[1], face: Math.PI, lit: 1 } },
      { t: 0.35, p: { ...HOLLOW_IDLE, lean: -0.1, head: -0.1 } },
      { t: DOWN, p: HOD.hurt }, { t: 1.2, p: { ...HOD.hurt, crouch: 27, head: 0.55 } }, { t: 1.6, p: { ...HOD.hurt, crouch: 26 } },
      { t: SNAP - 0.06, p: { ...HOD.hurt, crouch: 28, hR: { f: 18, s: 10, u: -42 } } },
      { t: SNAP + 0.08, p: HOD.snap }, { t: SNAP + 0.35, p: { ...HOD.snap, crouch: 4 } },
      { t: 2.9, p: { ...HOLLOW_IDLE, lit: 0 } }, { t: 3.8, p: { ...HOLLOW_IDLE } },
    ] },
    hunter: [{ t: 0, at: [-84, 4], look: 0 }, { t: 0.1, hit: 3 }, { t: 0.95, run: [-135, 12] }, { t: 1.55, run: [-52, 4] }, { t: SNAP - 0.12, hit: 2 }],
    marks: [{ t0: SNAP - 0.3, t1: SNAP, s: { k: 'cone', x: O[0], y: O[1], ang: Math.PI, span: 1.3, r: 100 } }],
    ev: [
      // his lit eye, glinting in the hung head while he "staggers"
      ...[1.05, 1.5].map(t => [t, S => { const J = S.hollow.rig.J; if (J.head) TwFX.glint({ x: J.head.x, y: J.head.y, u: J.head.u + 2 }); }]),
      [DOWN, S => { FX.dust(S.hollow.x, S.hollow.y, 6, null, { speed: 60, size: 7 }); }],
      [SNAP, S => {
        const p = G.player, h = TwR.hand(S, 'hollow', 'R')();
        FX.bitBurst(h.x, h.y, 2, twN(10), { cols: TW_CHIPS, speed: 160, up: 260, life: 0.6, ang: twAn(S, Math.PI), spread: 0.7 }); FX.dust(S.hollow.x, S.hollow.y, 8, twAn(S, Math.PI), { speed: 140, size: 8 });
        twPHit(p, 14, { x: p.x + 40, y: p.y }, { down: true, shove: 680 }); TwFX.sting(p.x + 8, p.y, 20, 1.5, { ang: twAn(S, Math.PI) }); TwFX.whip({ x: h.x, y: h.y, u: h.u + 20 });
      }],
    ],
  });
}

// ======================================================================== Trip and Drop (team)
// Hollow's rope already lies across the yard, and Hale stands at the end of a lane with his axe going up. Cross the
// rope and you're tripped and fall into Hale's lane; the Drop's long hold is the time you have: GET UP (SPACE) and
// spring out of the lane before it falls.
{
  const A = [-130, 70], B = [250, 70], H = [-290, 200], YANK = 1.2, AT = YANK + 1.45;
  twScene('tripdrop', {
    name: 'Trip and Drop', dur: 4.6, cam: [20, 20], zoom: 1.0,
    line: 'Cross Hollow\'s laid rope and he trips you into Hale\'s lane, the axe already going up. The Drop\'s long hold is your time: GET UP (SPACE) and spring out before it falls.',
    hale: { breathe: 0.5, keys: [
      { t: 0, p: { ...HALE_IDLE, x: H[0], y: H[1], face: 0, lit: 0 } },
      { t: YANK - 0.1, p: { lit: 1 } },
      { t: YANK + 0.35, p: HLP.dropShake(0) }, { t: YANK + 0.5, p: HLP.dropShake(1) }, { t: YANK + 0.65, p: HLP.dropShake(0.4) }, { t: YANK + 0.8, p: HLP.dropShake(1.4) },
      { t: YANK + 0.95, p: HLP.dropShake(0.6) }, { t: YANK + 1.1, p: HLP.dropShake(1.6) }, { t: YANK + 1.25, p: HLP.dropShake(0.8) }, { t: YANK + 1.37, p: HLP.dropShake(2) },
      { t: AT, p: { ...HLP.dropDown } },
      { t: AT + 0.6, p: { ...HLP.wrench(1), lit: 0 } }, { t: AT + 0.9, p: HLP.wrench(0) }, { t: 4.6, p: HLP.wrench(0.6) },
    ] },
    hollow: { keys: [
      { t: 0, p: { ...HOD.pay, x: B[0], y: B[1] - 8, face: Math.PI, lit: 0 } },
      { t: YANK - 0.15, p: { ...HOD.pay, crouch: 12, lit: 1 } },
      { t: YANK, p: HOD.yank }, { t: YANK + 0.35, p: { ...HOD.yank, lean: -0.3 } },
      { t: 2.2, p: { ...HOLLOW_IDLE, gnd: null, lit: 0 } }, { t: 4.6, p: { ...HOLLOW_IDLE } },
    ] },
    hunter: [{ t: 0, at: [40, -130], look: Math.PI / 2 }, { t: 0.45, run: [40, 260] }, { t: YANK + 0.95, dash: [80, 330] }],
    marks: [
      { t0: YANK - 0.3, t1: YANK, s: S => { const h = TwR.hand(S, 'hollow', 'R')(); return { k: 'lane', x: A[0], y: A[1], to: twBack(S, h.x, h.y), w: 30 }; }, col: 'grab' },
      { t0: YANK + 0.1, t1: AT, s: { k: 'lane', x: H[0], y: H[1], ang: 0, len: 620, w: 50 } },
    ],
    start: S => { G.player.upCd = 0; TwR.throw(S, TwR.at(S, A[0], A[1], 1), null, 0.06); },
    ev: [
      [YANK, S => {
        S.rope.set({ slack: 0.0 }); S.rope.litGo = 1;
        for (let i = 3; i < S.rope.N - 2; i += 3) { const q = S.rope.P[i]; FX.dust(q.x, q.y, 1, null, { speed: 50, size: 6, up: 30 }); FX.bitBurst(q.x, q.y, 2, 2, { cols: TW_CHIPS, speed: 60, up: 90, life: 0.35 }); }
        if (twMissed()) return; const p = G.player; twPHit(p, 8, { x: p.x - 10, y: p.y - 40 }, { down: true, shove: 640 }); TwFX.sting(p.x, p.y, 8, 1.2, { ang: twAn(S, Math.PI / 2) }); TwFX.twang({ ...twO(S, A[0], A[1]), u: 2 });
      }],
      [YANK + 0.5, S => { S.rope.litGo = 0; S.rope.set({ slack: 0.2 }); }],
      [AT - 0.05, S => TwFX.onLand(h => { const [x, y, d] = twAlong(S, H[0], H[1], 0, h, 128); TwFX.impact(x, y, 2); TwFX.fissure(x, y, twAn(S, 0), 620 - d, { from: 50, speed: 1400 }); })],
    ],
  });
}

// ======================================================================== Blind Man's Cleave (team)
// Hollow throws grit in your face; while you're Blinded, Hale walks up and sets a Shoulder Cleave on you. You can't
// see him, but his warning shows over the dark like every warning: get out of the wedge.
{
  const O = [-330, -120], P = [-120, 0], H = [40, -20], FL = 0.62, AT = 2.15, F = 1.76;
  const cone = twCleaveCone(H[0], H[1], F);
  const marks = [{ t0: 0.2, t1: FL, s: { k: 'cone', x: O[0], y: O[1], ang: Math.atan2(P[1] - O[1], P[0] - O[0]), span: 1.0, r: 270 } }, { t0: 1.0, t1: AT, s: cone }];
  twScene('blind', {
    name: 'Blind Man\'s Cleave', dur: 3.9, cam: [-90, -20], zoom: 1.0,
    line: 'Hollow throws grit in your face; while you\'re Blinded, Hale walks up and sets a Shoulder Cleave on you. You can\'t see him, but his warning shows over the dark: get out of the wedge.',
    hale: { breathe: 0.5, keys: [
      { t: 0, p: { ...HALE_IDLE, x: H[0] + 120, y: H[1] - 30, face: Math.PI, lit: 0 } },
      { t: 0.95, p: { ...HALE_IDLE, x: H[0], y: H[1], face: F, lit: 1 } },
      { t: 1.25, p: { ...HLP.shoulderUp, face: F + 0.35 } }, { t: 1.8, p: { ...HLP.shoulderUp, crouch: 8, shrug: 1.1, face: F + 0.35 } },
      ...HLP.cleaveKeys(AT, F),
      { t: 3.9, p: { ...HALE_IDLE, lgrab: 0, face: F } },
    ] },
    hollow: { keys: [
      { t: 0, p: { ...HOLLOW_IDLE, x: O[0], y: O[1], face: Math.atan2(P[1] - O[1], P[0] - O[0]), lit: 0 } },
      { t: 0.12, p: { lit: 1 } }, { t: 0.3, p: HOD.scoop }, { t: 0.5, p: HOD.scoop2 }, { t: FL, p: HOD.fling },
      { t: 0.9, p: { ...HOLLOW_IDLE, crouch: 4, lit: 0 } }, { t: 3.9, p: { ...HOLLOW_IDLE } },
    ] },
    hunter: [{ t: 0, at: P, look: Math.PI * 1.2 }, { t: 1.9, dash: [-260, 110] }],
    marks,
    ev: [
      ...[0.32, 0.38, 0.44, 0.5, 0.56].map(t => [t, S => { const h = TwR.hand(S, 'hollow', 'L')(); FX.dust(h.x, h.y, 2, twAn(S, Math.PI), { speed: 50, size: 6 }); FX.bitBurst(h.x, h.y, 1, 3, { cols: TW_GRIT, speed: 60, up: 60, life: 0.35 }); }]),
      [FL, S => twGritFling(TwR.hand(S, 'hollow', 'L')(), twAn(S, Math.atan2(P[1] - O[1], P[0] - O[0])), 260)],
      [FL + 0.2, S => { if (twMissed()) return; const p = G.player; twPHit(p, 4, S.hollow, { shove: 200 }); FX.bitBurst(p.x, p.y, 34, twN(10), { cols: TW_GRIT, speed: 120, up: 80, life: 0.5 }); TwFX.star(p.x, p.y, 34, 0.5, 0.2); }],
    ],
    over(g, S, T) { twBlind(g, S, twBlindK(T.t, FL + 0.22, FL + 2.4), marks); },
  });
}

// ======================================================================== Lie Low (team)
// Hollow "staggers" to a knee right in front of Hale, eye still lit. Run in for the free hits and Hale mows: Hollow
// drops flat under the axe and it goes over him and into you. A lit eye on a downed Hollow means get out.
{
  const H = [-90, 0], O = [-10, 4], AT = 1.75;
  twScene('lowmow', {
    name: 'Lie Low', dur: 3.6, cam: [10, -20], zoom: 1.1,
    line: 'Hollow "staggers" to a knee in front of Hale, eye still lit. Run in for the free hits and Hale mows: Hollow drops flat under the axe and it goes over him and into you.',
    hale: { breathe: 0.5, keys: [
      { t: 0, p: { ...HALE_IDLE, x: H[0], y: H[1], face: 0, lit: 0 } },
      { t: 0.65, p: { lit: 1 } },
      // the axe brought down and back slowly into the Mow's wind-up, and held there
      { t: 1.3, p: { ...HLP.mowBack, x: H[0], y: H[1], face: 0 } },
      ...HLP.mowKeys(AT, { x: H[0], y: H[1], face: 0 }),
      { t: AT + 0.6, p: { ...HLP.sweep(-1.9, { crouch: 10, lean: 0.3, wlv: -0.6, r: 14 }), lit: 0 } },
      { t: 3.5, p: { ...HALE_IDLE, lgrab: 0 } },
    ] },
    hollow: { keys: [
      { t: 0, p: { ...HOLLOW_IDLE, x: O[0], y: O[1], face: 0, lit: 1 } },
      { t: 0.3, p: HOD.hurt }, { t: 1.1, p: { ...HOD.hurt, crouch: 27, head: 0.55 } },
      // flat, a beat before the axe comes round
      { t: AT - 0.2, p: HOD.duck }, { t: AT + 0.3, p: HOD.duck },
      { t: 2.5, p: { ...HOLLOW_IDLE, gnd: null, lit: 0 } }, { t: 3.6, p: { ...HOLLOW_IDLE } },
    ] },
    hunter: [{ t: 0, at: [170, 6], look: Math.PI }, { t: 0.7, run: [62, 6] }, { t: 1.25, hit: 2 }],
    marks: [{ t0: AT - 0.75, t1: AT, s: { k: 'cone', x: H[0], y: H[1], ang: 0, span: 2.62, r: 210 } }],
    ev: [
      [0.3, S => FX.dust(S.hollow.x, S.hollow.y, 5, null, { speed: 60, size: 7 })],
      [0.6, () => TwFX.hush(AT - 0.8)],
      ...[0.7, 1.2].map(t => [t, S => { const J = S.hollow.rig.J; if (J.head) TwFX.glint({ x: J.head.x, y: J.head.y, u: J.head.u + 2 }); }]),
      // the axe passing over his back, low: his coat flattened under the wind of it
      [AT - 0.02, S => { FX.dust(S.hollow.x, S.hollow.y, 6, 0, { speed: 160, size: 8 }); }],
      [AT + 0.04, S => { if (twMissed()) return; const p = G.player; twPHit(p, 18, { x: S.hale.x, y: S.hale.y }, { down: true, shove: 700 }); TwFX.star(p.x, p.y, 30, 1.4, 0.3); FX.ring(p.x, p.y, 20, 60, '#d8ccb8', 0.3, 3); Cam.shake(4, 0.3); }],
    ],
  });
}

// ======================================================================== Under the Arm (team)
// Hale raises the Drop, with Hollow standing hidden behind him. You sidestep the Drop's lane, and the hook comes out
// from under Hale's raised arms at where you stepped (Hollow's eye lights past Hale's elbow: blue, a counter is
// possible). Caught, you're dragged back into the lane; Hale holds the Drop for it. Dash out the moment the hook lets go.
{
  const H = [-60, 0], O = [-108, -12], P = [150, 6], THROW = 1.35, BITE = 1.55, LET = 2.12, AT = 2.42;
  const shake = []; for (let t = 0.5, i = 0; t < AT - 0.05; t += 0.13, i++) shake.push({ t: +t.toFixed(2), p: HLP.dropShake([0, 1, 0.4, 1.4, 0.6, 1.8][i % 6] + (t > 1.9 ? 0.4 : 0)) });
  twScene('underarm', {
    name: 'Under the Arm', dur: 3.8, cam: [30, -30], zoom: 1.0,
    line: 'Hale raises the Drop with Hollow hidden behind him. Sidestep the lane and the hook comes out from under Hale\'s arms at where you stepped. Caught, you\'re dragged back into the lane; dash out the moment it lets go.',
    hale: { breathe: 0.5, keys: [
      { t: 0, p: { ...HALE_IDLE, x: H[0], y: H[1], face: 0, lit: 0 } },
      { t: 0.15, p: { lit: 1 } },
      ...shake,
      { t: AT, p: { ...HLP.dropDown } },
      { t: AT + 0.6, p: { ...HLP.wrench(1), lit: 0 } }, { t: 3.8, p: HLP.wrench(0.3) },
    ] },
    hollow: { keys: [
      { t: 0, p: { ...HOLLOW_IDLE, x: O[0], y: O[1], face: 0.2, lit: 0 } },
      { t: 0.9, p: { ...HOP.loopA, face: 0.35, lit: 1 } }, { t: 1.12, p: HOP.loopB },
      { t: THROW, p: { ...HOP.release, x: O[0] + 10, y: O[1] + 14, face: 0.5 } },
      { t: BITE + 0.1, p: HOP.haul }, { t: 1.85, p: HOP.haul2 }, { t: 2.05, p: HOP.haul },
      { t: 2.5, p: { ...HOLLOW_IDLE, gnd: null, lit: 0 } }, { t: 3.8, p: { ...HOLLOW_IDLE } },
    ] },
    hunter: [{ t: 0, at: P, look: Math.PI }, { t: 0.95, dash: [160, 120] }, { t: LET + 0.04, dash: [150, -130] }],
    marks: [
      { t0: 0.15, t1: AT, s: { k: 'lane', x: H[0], y: H[1], ang: 0, len: 620, w: 50 } },
      { t0: 1.0, t1: THROW, s: { k: 'lane', x: O[0] + 10, y: O[1] + 14, to: [160, 120], w: 46 }, col: 'blue' },
    ],
    ev: [
      [1.12, S => { const h = TwR.hand(S, 'hollow', 'R')(); FX.ring(h.x, h.y, 6, 34, '#5aaaff', 0.35, 3); TwFX.glint(h); }],
      [THROW, S => { TwR.throw(S, TwR.fly(S, TwR.hand(S, 'hollow', 'R'), TwR.hunter(), THROW, BITE - THROW, 6), null, 0.05); S.rope.litGo = 1; }],
      [BITE, (S, T) => { const p = G.player; S.rope.set({ B: TwR.hunter(), slack: 0.02 }); if (twMissed()) return; twPHit(p, 8, S.hollow, { shove: 0, down: false }); TwFX.sting(p.x, p.y, 28, 1.3, { ang: Math.atan2(p.y - S.hollow.y, p.x - S.hollow.x) }); TwFX.bite({ x: p.x, y: p.y, u: 28 });
        T.drag = { x0: p.x, y0: p.y, ...twO(S, 130, 4, 'x1', 'y1'), t: 0, dur: LET - BITE - 0.08 }; }],
      ...[1.68, 1.8, 1.92, 2.04].map(t => [t, () => { if (twMissed()) return; const p = G.player; FX.dust(p.x, p.y, 2, null, { speed: 50, size: 7 }); FX.bitBurst(p.x, p.y, 1, 2, { cols: TW_CHIPS, speed: 60, up: 50, life: 0.3 }); }]),
      [LET, S => { S.rope.set({ B: TwR.fly(S, () => S.rope.P[S.rope.N - 1], TwR.hand(S, 'hollow', 'R'), LET, 0.25, 6), slack: 0.1 }); S.rope.litGo = 0; }],
      [LET + 0.27, S => TwR.home(S)],
      [AT - 0.05, S => TwFX.onLand(h => { const [x, y, d] = twAlong(S, H[0], H[1], 0, h, 128); TwFX.impact(x, y, 2); TwFX.fissure(x, y, twAn(S, 0), 620 - d, { from: 50, speed: 1400 }); })],
    ],
  });
}
