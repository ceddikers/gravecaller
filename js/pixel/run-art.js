'use strict';
// The people of a run (world/run.js): the fallen hunter and the Undertaker. Built the way the hunter is: shaded
// volumes from the rasteriser (pixel/pix.js) with hand-picked ramps, hand-drawn faces, a coloured outline, and light
// from the upper left. Both are seen from the front, a little turned, and both keep still, so each has one or two
// frames. Coordinates are art pixels, from the feet.

const RunArt = {
  // dark, middle, light, highlight (and the line drawn where a part crosses another)
  R: (d, m, l, h, sep = d) => ({ d: PK(d), m: PK(m), l: PK(l), h: PK(h), sep: PK(sep), rgb: hexRGB(m) }),
  kept: {},
};

// ---------------------------------------------------------------- the fallen hunter

// Somebody who came this way before him, and stopped. Down on one knee, hooded head bowed over the sword they planted,
// both hands still on the grip. Seen from the side, so the kneel and the sword read at a glance. A torn travelling cloak, one iron pauldron, a greave. Ash has settled on them.
const FALLEN_COLS = {
  cloak: ['#10181e', '#24343e', '#3e5664', '#6c8a98', '#080c12'],
  tunic: ['#14121a', '#2a2630', '#46404e', '#6a6274'],
  iron: ['#12141c', '#2e3444', '#58627c', '#a8b4cc'],
  leather: ['#1e1416', '#3e2a26', '#62443a', '#8a6650'],
  legs: ['#0e1018', '#20242f', '#363c4e', '#4e566c'],
  skin: ['#4a3e44', '#7c7078', '#aca2a6', '#c8c0c2'],
  steel: ['#0c1018', '#283044', '#687896', '#c8d4ec'],
  guard: ['#2a2018', '#5c4a34', '#9a8462', '#d4c09a'],
  ash: '#b4c0c8',
};
function fallenSprite() {
  if (RunArt.kept.fallen) return RunArt.kept.fallen;
  const C = FALLEN_COLS, R = RunArt.R, P = (x, y) => ({ x, y });
  const cloak = R(...C.cloak), tunic = R(...C.tunic), iron = R(...C.iron), leather = R(...C.leather), legs = R(...C.legs);
  const skin = R(...C.skin), steel = R(...C.steel), guard = R(...C.guard);
  const dim = c => rgbHex(mixRGB(hexRGB(c), [22, 12, 24], 0.42)), far = R(...C.tunic.map(dim)), farLegs = R(...C.legs.map(dim));
  prBegin(-18, -34, 16, 4);
  // Seen from the side, turned a little toward us, facing right.

  // the far arm, behind everything, its hand on the grip under the near one
  prPart(); prCap(P(-0.6, -19.6), P(1.6, -14.6), 1.7, 1.5, far);
  prPart(); prCap(P(1.6, -14.6), P(8.8, -16), 1.5, 1.3, far);

  // the cloak, down the back and spread behind on the floor, its hem torn
  prPart();
  prPoly([P(-1.6, -22.6), P(0.6, -21), P(-1.6, -10), P(-3.4, -0.4), P(-5.2, 0.4), P(-6.8, -0.8), P(-8.6, 0.2), P(-10.2, -0.8), P(-11.8, -0.2),
    P(-11, -4), P(-8.6, -11), P(-5.6, -18.6)], cloak, 0.5);
  prLine(P(-4.2, -17), P(-8, -2), cloak.sep, true);
  prLine(P(-2.6, -14), P(-5, -1), cloak.sep, true);

  // the knee on the floor, its shin and boot stretched out behind
  prPart(); prCap(P(-1.8, -9.6), P(-0.4, -2.2), 2.6, 2.1, farLegs);
  prPart(); prCap(P(-0.4, -1.8), P(-6.4, -1.4), 1.9, 1.6, farLegs);
  prPart(); prEll(P(-7.6, -1.2), 1.8, 1.3, R(...C.leather.map(dim)));

  // the raised knee in front: thigh forward, shin down in a greave, boot flat
  prPart(); prCap(P(-1.2, -10), P(4.6, -9.4), 2.8, 2.3, legs);
  prPart(); prCap(P(5, -8.6), P(5.4, -2.4), 2, 1.7, iron);
  prPart(); prEll(P(5, -9.2), 1.9, 1.7, iron);
  prDot(P(4.2, -10.2), iron.h); prDot(P(4.6, -6), iron.l);
  prPart(); prEll(P(6.4, -1.2), 2.8, 1.3, leather);
  prDot(P(5, -1.8), leather.h);

  // the body, bent forward over the knee: a tunic over mail, a belt
  prPart(); prCap(P(-1.6, -11), P(0.4, -19.2), 3.4, 3.8, tunic, 0.8);
  for (let y = -18; y <= -13; y += 2) for (let x = -2; x <= 2; x += 2) prDot(P(x + ((y / 2) & 1) - (y + 13) * 0.2, y), tunic.l);
  prPart(); prCap(P(-4.4, -10.4), P(2.4, -12), 1, 1, R('#0c0a0e', '#1c1618', '#2e2426', '#463834'));

  // the mantle over the shoulders, and the pauldron
  prPart(); prPoly([P(-4.6, -21.4), P(-0.8, -23.4), P(3, -22.2), P(4.2, -19), P(1.6, -17.4), P(-1.6, -18.6), P(-4.8, -17)], cloak, 0.6);
  prPart(); prEll(P(1.2, -20.2), 3, 2.3, iron);
  prCap(P(-0.6, -18.4), P(3.4, -18.6), 0.6, 0.6, iron);
  prDot(P(0.2, -21.6), iron.h); prDot(P(1, -21.8), iron.h);

  // the sword, a long one, planted in front: its point in the floor, its pommel under the bowed head
  const X = 10.4;
  prPart(); prPoly([P(X - 1.2, -14.4), P(X + 1.2, -14.4), P(X + 0.9, -1.2), P(X, 1.2), P(X - 0.9, -1.2)], steel, 0.35);
  prLine(P(X + 0.2, -13.8), P(X + 0.2, -2), steel.d, true);
  prLine(P(X - 0.6, -13.8), P(X - 0.6, -2), steel.l, true);
  prDot(P(X - 0.6, -12.4), steel.h); prDot(P(X - 0.6, -9), steel.h);
  prDot(P(X + 0.9, -6.6), 0); prDot(P(X + 0.9, -5.8), 0);   // (a notch in the edge)
  prPart(); prCap(P(X - 2.4, -14.8), P(X + 2.4, -15.4), 0.9, 0.9, iron);
  prDot(P(X - 2, -15.6), iron.h);
  prPart(); prCap(P(X, -16), P(X, -19.4), 0.75, 0.75, R('#120c0c', '#2a1c1a', '#3e2a26', '#5a3e34'));
  prPart(); prEll(P(X, -20.3), 1.2, 1.1, iron);
  prDot(P(X - 0.4, -20.8), iron.h);

  // the near arm: elbow down at the side, the hand over the other on the grip
  prPart(); prCap(P(1.4, -19.6), P(3.8, -14.4), 1.9, 1.6, tunic);
  prPart(); prCap(P(3.8, -14.4), P(X - 1.6, -17.6), 1.6, 1.4, tunic);
  prPart(); prCap(P(X - 3.8, -16.6), P(X - 1.6, -17.6), 1.5, 1.4, iron);   // a vambrace at the wrist
  prPart(); prEll(P(X - 0.4, -17.4), 1.4, 1.2, skin);
  prDot(P(X - 0.8, -18), skin.h);

  // the head, bowed onto the pommel: a hood, and under it only shadow and grey hair fallen forward
  prPart(); prEll(P(3.8, -23), 3.8, 3.5, cloak);
  prPart(); prPoly([P(1.2, -24.6), P(4, -25.8), P(1.8, -27.6), P(-0.6, -27.4)], cloak, 0.5);
  prPart(); prEll(P(6.2, -21.2), 1.8, 1.7, R('#06080c', '#0a0c12', '#0e1018', '#12141c'), 0);
  prLine(P(4.6, -25.8), P(7.8, -22.6), cloak.h, true); prLine(P(4.2, -25.6), P(7.4, -22.2), cloak.l, true);   // the hood's lit edge
  prDot(P(6.6, -20.4), PK('#4a4c56')); prDot(P(5.6, -20.2), PK('#3a3c44')); prDot(P(7.2, -21.2), PK('#3a3c44'));

  // ash settled on the cloak and the iron, where they face up
  const ash = PK(C.ash), { SW, col, w, h } = PR, onIt = new Set([cloak.l, cloak.h, cloak.m, iron.l, iron.h, iron.m]);
  for (let y = 1; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * SW + x;
    if (onIt.has(col[i]) && !col[i - SW] && hash2(x, y, 77) < 0.3) col[i] = ash;
  }
  return (RunArt.kept.fallen = sprKeep({}, true, null));
}

// ---------------------------------------------------------------- the Undertaker

// He buries what the gates leave. Tall, stooped, in a long charcoal coat and a wide hat with a dent in its crown, a
// muffler wound up to his eyes. A lantern hangs low from one hand; the other leans on a spade. Two frames: a breath,
// which drops his head, hat, shoulders, arms and lantern by one pixel together (his boots and the spade stay put).
const TAKER_COLS = {
  coat: ['#0e0c12', '#221e28', '#3a3442', '#5e566a', '#08060a'],
  lining: ['#1a0c10', '#3c1a20', '#5a2a2e', '#7a3c3c'],
  hat: ['#0a080c', '#1c1820', '#302a36', '#4e4658'],
  band: ['#2a1a14', '#5a3a26', '#8a6040', '#b08a5c'],
  muffler: ['#2a0c12', '#5a1a22', '#8a2e30', '#b4524a'],
  skin: ['#4a3238', '#866a68', '#b49a90', '#d4c0b0'],
  glove: ['#120e10', '#2a2224', '#463a3a', '#6a5a56'],
  legs: ['#0c0a10', '#1c1a22', '#302c38', '#46404e'],
  boots: ['#0a0808', '#1e1818', '#3a2e2c', '#5c4c46'],
  wood: ['#1e1612', '#3e3028', '#5e4a3c', '#7e6650'],
  iron: ['#14161e', '#383e4e', '#6c768e', '#b8c4dc'],
  brass: ['#3a2610', '#7a5424', '#b88a3c', '#f0cc78'],
};
// his face under the brim: brow in shadow, two eyes with a lantern-gold glint, a long nose, hollow cheeks
const TAKER_FACE = [
  '.hhhhhhh.',
  '.ahssSha.',
  '.aeisiea.',
  '.asSSSsa.',
  '..asSsa..',
  '.kKKJKKk.',
  'kKKKJKKKk',
];
function takerSprite(f) {
  const kept = RunArt.kept.taker = RunArt.kept.taker || [];
  if (kept[f]) return kept[f];
  const C = TAKER_COLS, R = RunArt.R, b = f ? 1 : 0, P = (x, y) => ({ x, y }), U = (x, y) => ({ x, y: y + b });
  const coat = R(...C.coat), lining = R(...C.lining), hat = R(...C.hat), band = R(...C.band), muff = R(...C.muffler), glove = R(...C.glove);
  const legs = R(...C.legs), boots = R(...C.boots), wood = R(...C.wood), iron = R(...C.iron), brass = R(...C.brass);
  prBegin(-20, -50, 20, 4);

  // boots and the trousers between the coat's tails
  prPart(); prEll(P(-3.2, -1), 2.5, 1.4, boots);
  prPart(); prEll(P(3, -1), 2.5, 1.4, boots);
  prPart(); prCap(P(-2.8, -9), P(-3, -2), 1.7, 1.6, legs);
  prPart(); prCap(P(2.6, -9), P(2.8, -2), 1.7, 1.6, legs);

  // the spade, planted beside him: blade in the earth, the shaft up past his shoulder to a T grip
  prPart(); prPoly([P(9.6, -4.6), P(13.2, -4.6), P(13, 0.4), P(11.4, 1.6), P(9.8, 0.4)], iron, 0.5);
  prDot(P(10.4, -3.6), iron.h);
  prPart(); prCap(P(11.2, -36), P(11.4, -4.4), 0.75, 0.8, wood);
  prPart(); prCap(P(9.8, -36.6), P(12.6, -36.6), 0.8, 0.8, wood);

  // the long coat, open below the waist on its dark lining
  prPart(); prPoly([U(-1.2, -18), U(1.2, -18), P(2.4, -4.2), P(-2.4, -4.2)], lining, 0.4);
  prPart();
  prPoly([U(-4.8, -30), U(4.8, -30), U(7.4, -27.4), U(7.6, -24), U(7, -18), P(8.8, -8), P(9.6, -3.4), P(7.2, -2.8), P(5.4, -3.6), P(2, -3.2), U(0.6, -15),
    P(-2, -3.2), P(-5.4, -3.6), P(-7.4, -2.8), P(-9.6, -3.4), P(-8.8, -8), U(-7, -18), U(-7.6, -24), U(-7.4, -27.4)], coat, 0.55);
  prLine(U(-3.6, -17), P(-6, -4), coat.sep, true);
  prLine(U(4, -17), P(6.4, -4.4), coat.sep, true);
  prLine(U(0.2, -27), U(0.6, -15.6), coat.sep, true);
  for (const y of [-25, -21.6]) prDot(U(-0.8, y), brass.d);

  // a high turned-up collar, and the muffler wound inside it
  prPart(); prPoly([U(-4.6, -33.4), U(-1.8, -31), U(1.8, -31), U(4.6, -33.4), U(6, -28.6), U(-6, -28.6)], coat, 0.7);

  // his left arm hangs, the lantern low on its ring
  prPart(); prCap(U(-6.6, -27), U(-8.4, -20.4), 2.2, 1.9, coat);
  prPart(); prCap(U(-8.4, -20.4), U(-7.8, -14.4), 1.9, 1.7, coat);
  prPart(); prEll(U(-7.8, -13.4), 1.4, 1.3, glove);
  prPart(); prLine(U(-7.8, -12.2), U(-7.8, -10.8), iron.m);
  const L = U(-7.8, -10.4);
  prPart(); prPoly([P(L.x - 2.2, L.y), P(L.x + 2.2, L.y), P(L.x + 2.6, L.y + 1.2), P(L.x + 2.4, L.y + 6.2), P(L.x - 2.4, L.y + 6.2), P(L.x - 2.6, L.y + 1.2)], brass, 0.5);
  prArt(['.yYy.', 'yYwYy', 'yYYYy', '.yoy.'], { y: PK('#e8a848'), Y: PK('#ffd27a'), w: PK('#fff4d8'), o: PK('#c0702a') }, L.x - 2.5, L.y + 1.4);
  prPart(); prCap(P(L.x - 2.4, L.y + 6.6), P(L.x + 2.4, L.y + 6.6), 0.6, 0.6, brass);

  // his right arm reaches down to the spade's shaft
  prPart(); prCap(U(6.6, -27), U(8.6, -21.4), 2.2, 1.9, coat);
  prPart(); prCap(U(8.6, -21.4), U(10.4, -16.4), 1.9, 1.7, coat);
  prPart(); prEll(U(11.2, -15.6), 1.5, 1.4, glove);
  prDot(U(10.6, -16.4), glove.h);

  // the face, sunk between his shoulders (he stoops), under the hat
  const pal = { h: PK('#0a080e'), a: PK(C.skin[0]), s: PK(C.skin[1]), S: PK(C.skin[2]), e: PK('#0c0a10'), i: PK('#e0a448'), k: muff.d, K: muff.m, J: muff.l };
  prPart(); prArt(TAKER_FACE, pal, -4.5, -37 + b);

  // the hat: a wide flat brim, a dented crown, a worn band
  prPart(); prEll(U(0, -38.4), 8.6, 1.9, hat, 0.6);
  prPart(); prPoly([U(-4.2, -39), U(4.2, -39), U(3.8, -44.2), U(1.6, -45.4), U(0.2, -44.4), U(-1.6, -45.6), U(-3.8, -44.4)], hat, 0.7);
  prPart(); prCap(U(-4, -39.9), U(4, -39.9), 0.7, 0.7, band);
  prDot(U(-2.4, -44.6), hat.h); prDot(U(-3.2, -43.8), hat.l);

  return (kept[f] = sprKeep({}, true, null));
}
// where his lantern's glass is, in art pixels from his feet (for its light)
const TAKER_LAMP = { x: -7.8, y: -5.6 };
