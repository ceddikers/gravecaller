'use strict';
// Vorn's arsenal (docs/plan/16): thirty swords, each its own shape, each with its own move. The user (2026-12-07): "start
// designing ALL of his 30 different unique swords, demon energy, flying, sword energy, epic weeb-ass moves".
//
// Each sword is written once, flat, in blade space: t runs from the hand (0) out along the blade, s across it (+ is the
// edge's side), both in art pixels. The design sheet (tools/vorn-arsenal) lays them flat; in the fight the same shapes are
// stood up along the blade's real direction. A sword is a list of parts:
//   { m: material, pts: [[t, s], ...] }       a filled shape
//   { m: material, line: [[t, s], ...], w }    a line (glows when m is a light)
// The materials are ramps from dark to light (VA_MAT). 'red' and 'hot' are lights: they glow and need no sun.
// Thirty is the last; it belongs to the ending (docs/plan/SPOILERS-demon-swordsman.md) and is drawn only as a shape here.

const VA_MAT = {
  steel: ['#050307', '#0c0910', '#16111b', '#221a29', '#33283c', '#4a3c56', '#6a5a78'],
  edge: ['#2a0a10', '#5a1018', '#9a1a26', '#e0303c', '#ff8a80'],
  bone: ['#1e1814', '#3a3028', '#5e5244', '#8a7c6a', '#b6a894', '#dcd2c0'],
  gold: ['#2a1a0c', '#4c3216', '#74502a', '#9a7038', '#c0964e', '#e8c27a'],
  grip: ['#080507', '#120a0e', '#1c1014', '#28161c', '#3a2028'],
  glass: ['#1a0408', '#3e0a12', '#7a1420', '#c02634', '#ff6a72', '#ffd4d4'],
  flesh: ['#1a060a', '#360c12', '#5a141c', '#7e2028', '#a63038', '#c8545a'],
  pale: ['#2e2a34', '#55505c', '#837c88', '#b0a8b4', '#d8d2dc', '#f4f0f6'],
  feather: ['#020103', '#050409', '#0a0812', '#110d1c', '#1b1530', '#2a2348', '#3e3866'],
  void: ['#000000', '#010001', '#030103', '#060206'],
  chain: ['#08070a', '#16131a', '#2a2430', '#443a4c', '#6a5e74'],
  red: ['#ff2a3a'],
  hot: ['#ffb0a0'],
};
const VA_LIGHTS = { red: 1, hot: 1 };

// ---------------------------------------------------------------- shape helpers (blade space)

// a blade from t0 to t1: at each t, its middle line c(t) and half width w(t); the outline runs out along one edge and back
const vaBlade = (t0, t1, w, c = () => 0, n = 24) => {
  const top = [], bot = [];
  for (let i = 0; i <= n; i++) { const k = i / n, t = lerp(t0, t1, k), m = c(t, k), h = w(t, k); top.push([t, m + h]); bot.push([t, m - h]); }
  return [...top, ...bot.reverse()];
};
// a straight taper from half width a to b, with the last share `pt` of it narrowing to a point
const vaTaper = (a, b, pt = 0.16) => (t, k) => (k > 1 - pt ? lerp(b, 0, (k - (1 - pt)) / pt) : lerp(a, b, k / (1 - pt)));
// a guard: a bar across the blade at t, s from -w to w, d thick
const vaBar = (t, w, d) => [[t - d / 2, -w], [t + d / 2, -w], [t + d / 2, w], [t - d / 2, w]];
// a grip behind the guard, len long
const vaGrip = (len, w = 1.4) => [[-len, -w], [0, -w], [0, w], [-len, w]];
// the middle line of a blade, as points (for the red line down a fuller)
const vaLine = (t0, t1, c = () => 0, n = 12, off = 0) => Array.from({ length: n + 1 }, (_, i) => { const t = lerp(t0, t1, i / n); return [t, c(t, i / n) + off]; });
// a circle, as points
const vaRing = (t, s, r, n = 12, a0 = 0) => Array.from({ length: n }, (_, i) => { const a = a0 + (i / n) * TAU; return [t + Math.cos(a) * r, s + Math.sin(a) * r]; });
// a hilt most of them share: a grip, a pommel, and a guard of the given width
const vaHilt = (gw = 6, gm = 'steel', grip = 14) => [{ m: 'grip', pts: vaGrip(grip) }, { m: gm, pts: vaRing(-grip - 1.5, 0, 2.2, 8) }, { m: gm, pts: vaBar(0, gw, 2.4) }];

// ---------------------------------------------------------------- the thirty
// form: which part of the fight it comes out in (1, 2, 3). len: how long the blade is (art pixels), so the sheet can
// size its cells. move: one line of what it does (the plan has the rest).

const VORN_SWORDS = [
  // ---- form 1: on foot, one sword in his hand, the others called out of red tears in the air beside him
  { id: 'night', form: 1, name: 'Nightfall', len: 66, move: 'His own sword: every form 1 move he already has', parts: () => [
    ...vaHilt(5, 'gold'),
    { m: 'steel', pts: vaBlade(1, 66, vaTaper(1.3, 0.9, 0.22)) },
    { m: 'red', line: vaLine(4, 60, () => 0, 8, 1.1), w: 1 },
    ...[14, 27, 41].map(t => ({ m: 'red', line: [[t, 1.6], [t - 2, 2.2], [t - 4, 2.4]], w: 1 })),
  ] },
  { id: 'needle', form: 1, name: 'Needle', len: 70, move: 'A storm of thrusts: twelve thin lines of sword energy shoot out in a cone, one after another', parts: () => [
    { m: 'grip', pts: vaGrip(12, 1.2) },
    { m: 'gold', pts: vaBlade(-2, 3, t => 4 - Math.abs(t - 0.5) * 1.2) },
    { m: 'gold', line: [[0, -4], [-4, -7], [-9, -7], [-13, -4], [-14, -1.5]], w: 1 },
    { m: 'gold', line: [[0, 4], [-3, 6], [-6, 5]], w: 1 },
    { m: 'steel', pts: vaBlade(3, 70, vaTaper(0.7, 0.45, 0.3)) },
    { m: 'hot', line: [[50, 0], [70, 0]], w: 1 },
  ] },
  { id: 'cleaver', form: 1, name: 'Cleaver', len: 52, move: 'One overhead chop; the floor splits along the line and red light erupts out of the crack, end to end', parts: () => [
    ...vaHilt(4, 'steel', 15),
    { m: 'steel', pts: [[1, -3], [44, -3], [52, 1], [52, 10], [4, 10]] },
    { m: 'edge', pts: [[4, 8.6], [52, 8.6], [52, 10], [4, 10]] },
    { m: 'void', pts: vaRing(44, 2, 1.6, 8) },
    { m: 'red', line: [[8, 9.6], [52, 9.6]], w: 1 },
  ] },
  { id: 'crescent', form: 1, name: 'Crescent', len: 58, move: 'Thrown: it flies out in a wide arc and comes back round behind you before he catches it', parts: () => {
    const arc = vaBlade(0, 58, (t, k) => 3.6 * Math.sin(Math.PI * Math.min(1, k * 1.05)) + 0.4, (t, k) => -Math.sin(k * Math.PI) * 14);
    return [{ m: 'grip', pts: vaGrip(8, 1.3) }, { m: 'pale', pts: arc }, { m: 'red', line: vaLine(4, 56, (t, k) => -Math.sin(k * Math.PI) * 14 + 3.4 * Math.sin(Math.PI * k), 14), w: 1 }];
  } },
  { id: 'saw', form: 1, name: 'Sawtooth', len: 62, move: 'Dragged along the floor at a run in a shower of sparks, then ripped upward through you', parts: () => {
    const teeth = [[2, 2]];
    for (let t = 4; t < 58; t += 4) teeth.push([t, 3.4], [t + 2, 5.6]);
    teeth.push([62, 0.5]);
    return [...vaHilt(5, 'steel', 13), { m: 'steel', pts: [[2, -2.4], [60, -1.6], [62, 0.5], ...teeth.slice(1).reverse(), [2, 2]] }, { m: 'edge', line: teeth.slice(1, -1), w: 1 }];
  } },
  { id: 'chain', form: 1, name: 'Chainblade', len: 68, move: 'Its blade comes apart into links on a red thread and lashes out three times as far, then snaps back', parts: () => {
    const out = [...vaHilt(5, 'steel', 13)];
    for (let i = 0; i < 7; i++) { const t = 3 + i * 9.4, w = lerp(2.4, 1.4, i / 6); out.push({ m: 'chain', pts: i === 6 ? [[t, -w], [t + 7, -w * 0.6], [t + 10, 0], [t + 7, w * 0.6], [t, w]] : [[t, -w], [t + 7.6, -w * 0.8], [t + 8.6, 0], [t + 7.6, w * 0.8], [t, w]] }); }
    out.push({ m: 'red', line: [[3, 0], [68, 0]], w: 1 });
    return out;
  } },
  { id: 'glass', form: 1, name: 'Red Glass', len: 60, move: 'It cuts once and shatters; the shards hang in the air round you for a breath, then all fly at you', parts: () => [
    ...vaHilt(6, 'steel', 12),
    { m: 'glass', pts: [[1, -2.6], [20, -3], [34, -1.4], [46, -2.6], [60, 0], [44, 2.2], [30, 3.4], [14, 2.2], [1, 2.6]] },
    { m: 'hot', line: [[6, 0], [20, -1], [34, 0.6], [50, -0.6]], w: 1 },
  ] },
  { id: 'fangs', form: 1, name: 'Twin Fangs', len: 30, pair: true, move: 'Two short hooked knives: he blinks round you four times, stabbing each time, the last from above', parts: () => [
    { m: 'grip', pts: vaGrip(9, 1.4) },
    { m: 'bone', pts: vaBar(0, 4, 2) },
    { m: 'bone', pts: vaBlade(1, 30, vaTaper(2.6, 1.2, 0.3), (t, k) => k * k * 7) },
    { m: 'red', line: vaLine(4, 28, (t, k) => k * k * 7 + 1.4, 6), w: 1 },
  ] },
  { id: 'flamberge', form: 1, name: 'Flamberge', len: 72, move: 'A wavy blade with black fire on it: the swing leaves a wall of red-black flame that stays a few seconds', parts: () => {
    const wave = (t, k) => Math.sin(k * Math.PI * 7) * 1.4;
    return [...vaHilt(8, 'gold', 16), { m: 'steel', pts: vaBlade(1, 72, vaTaper(2.6, 1.4, 0.16), wave, 40) }, { m: 'red', line: vaLine(3, 70, (t, k) => wave(t, k) + 2.2 * (1 - k * 0.5), 30), w: 1 }];
  } },
  { id: 'iai', form: 1, name: 'Sheathed', len: 64, move: 'He sheathes it and waits; one red line crosses the whole hall; a beat later everything on the line is cut', parts: () => [
    { m: 'grip', pts: vaGrip(16, 1.6) },
    { m: 'red', line: [[-14, -1.6], [-2, 1.6]], w: 1 },
    { m: 'red', line: [[-14, 1.6], [-2, -1.6]], w: 1 },
    { m: 'gold', pts: vaRing(0, 0, 3.2, 10) },
    { m: 'steel', pts: vaBlade(1, 64, vaTaper(1.5, 1.2, 0.12), (t, k) => k * k * 4) },
    { m: 'edge', line: vaLine(2, 62, (t, k) => k * k * 4 + 1.4, 10), w: 1 },
  ] },

  // ---- form 2: wings out, four arms, in the air most of the time
  { id: 'spine', form: 2, name: 'Spine', len: 90, move: 'A greatsword of bone: he flies up out of sight and plunges, a crater and three rings of force', parts: () => {
    const out = [{ m: 'grip', pts: vaGrip(22, 1.8) }, { m: 'bone', pts: vaRing(-23, 0, 3, 8) }];
    out.push({ m: 'bone', pts: [[-2, -10], [2, -6], [2, 6], [-2, 10], [0, 0]] });
    out.push({ m: 'bone', pts: vaBlade(2, 90, vaTaper(4.4, 3.2, 0.14)) });
    for (let t = 8; t < 78; t += 7) out.push({ m: 'bone', pts: [[t, -5.4], [t + 3, -6.4], [t + 4, 5.8], [t + 1, 5.4]] });
    out.push({ m: 'red', line: [[4, 0], [84, 0]], w: 1 });
    return out;
  } },
  { id: 'headsman', form: 2, name: 'Headsman', len: 70, move: 'A square-ended blade: from the air he drops three shadow blades like guillotines, in three lanes, one after another', parts: () => [
    ...vaHilt(9, 'steel', 18),
    { m: 'steel', pts: [[1, -5.4], [70, -6.4], [70, 6.4], [1, 5.4]] },
    { m: 'void', pts: vaRing(64, 0, 2.4, 10) },
    { m: 'edge', line: [[2, 5.2], [70, 6.2]], w: 1 },
    { m: 'edge', line: [[2, -5.2], [70, -6.2]], w: 1 },
  ] },
  { id: 'reaper', form: 2, name: 'Reaper', len: 66, move: 'A blade bent back like a scythe: he spins in the air and reaps a full circle, wings tucked', parts: () => {
    const bend = (t, k) => (k > 0.45 ? -Math.pow((k - 0.45) / 0.55, 1.6) * 24 : 0), wid = (t, k) => (k > 0.94 ? lerp(3.4, 0, (k - 0.94) / 0.06) : lerp(1.6, 3.6, smooth(clamp((k - 0.3) / 0.5, 0, 1))));
    return [...vaHilt(5, 'steel', 18), { m: 'steel', pts: vaBlade(1, 66, wid, bend, 36) }, { m: 'red', line: vaLine(30, 64, (t, k) => bend(t, (t - 1) / 65) - wid(t, (t - 1) / 65) + 0.6, 16), w: 1 }];
  } },
  { id: 'feather', form: 2, name: 'Plumage', len: 66, move: 'A blade of his own black feathers: one swing throws hundreds of them; they drift, turn, and dart at you', parts: () => {
    const out = [...vaHilt(5, 'steel', 13), { m: 'feather', pts: vaBlade(1, 66, vaTaper(1.4, 1, 0.1)) }];
    for (let i = 0; i < 11; i++) { const t = 3 + i * 5.6, L = lerp(13, 8, i / 10), sp = lerp(6, 3.4, i / 10); out.push({ m: 'feather', pts: [[t, 0.4], [t + L * 0.5, sp * 0.8], [t + L * 0.95, sp], [t + L, sp * 0.7], [t + L * 0.4, 0.6]] }, { m: 'feather', pts: [[t + 1.5, -0.4], [t + L * 0.5, -sp * 0.7], [t + L * 0.95, -sp * 0.9], [t + L, -sp * 0.6], [t + L * 0.4, -0.6]] }); }
    out.push({ m: 'red', line: [[3, 0], [66, 0]], w: 1 });
    return out;
  } },
  { id: 'lance', form: 2, name: 'Longreach', len: 104, move: 'Thin and very long: a dive across the whole hall in a straight line; the line of air behind him tears red', parts: () => [
    ...vaHilt(4, 'gold', 20),
    { m: 'steel', pts: vaBlade(1, 104, vaTaper(1.6, 0.8, 0.12)) },
    { m: 'red', line: [[4, 0], [98, 0]], w: 1 },
  ] },
  { id: 'hooks', form: 2, name: 'Hooks', len: 58, pair: true, move: 'Two hooked swords locked pommel to pommel: he hooks you, drags you to him, and cuts with the other pair', parts: () => [
    { m: 'grip', pts: vaGrip(12, 1.4) },
    { m: 'steel', pts: [[-12, -1], [-18, -2], [-21, 0], [-18, 2], [-12, 1]] },
    // the crescent round the hand
    { m: 'steel', pts: [[2, -8], [-4, -6], [-8, -4], [-5, -4.6], [0, -5.6], [3, -4], [3, 4], [0, 5.6], [-5, 4.6], [-8, 4], [-4, 6], [2, 8]] },
    { m: 'steel', pts: vaBlade(2, 48, () => 1.7) },
    // the hook: up past the end and round back on itself
    { m: 'steel', pts: [[47, -1.7], [52, -2.6], [56, -1], [58, 3], [56, 7], [52, 9], [49, 8.4], [52, 6.6], [54, 3.4], [53, 0.6], [49, 1.7]] },
    { m: 'edge', line: [[4, 1.7], [47, 1.7]], w: 1 },
    { m: 'red', line: [[56, 6.4], [52, 8.4]], w: 1 },
  ] },
  { id: 'thorn', form: 2, name: 'Thorn', len: 64, move: 'Stabbed into the floor: thorn blades burst out of the ground in a spreading star, three waves', parts: () => {
    const out = [...vaHilt(4, 'steel', 13), { m: 'flesh', pts: vaBlade(1, 64, vaTaper(1.8, 1.1, 0.2), (t, k) => Math.sin(k * 9) * 0.8) }];
    for (const [t, sd, L] of [[8, 1, 12], [15, -1, 14], [23, 1, 15], [31, -1, 13], [39, 1, 12], [47, -1, 10], [54, 1, 7]]) out.push({ m: 'flesh', pts: [[t, sd * 0.5], [t + 4, sd * 0.5], [t + L * 0.6, sd * L * 0.5], [t + L * 0.9, sd * L * 0.75], [t + L * 0.5, sd * L * 0.45]] });
    out.push({ m: 'red', line: vaLine(4, 60, (t, k) => Math.sin(k * 9) * 0.8, 12), w: 1 });
    return out;
  } },
  { id: 'mirror', form: 2, name: 'Mirror', len: 64, move: 'Its flat shows the room back: four copies of him step out of it and cut from four sides', parts: () => [
    ...vaHilt(7, 'pale', 14),
    { m: 'pale', pts: vaBlade(1, 64, vaTaper(4, 3, 0.18)) },
    { m: 'pale', pts: vaBlade(4, 58, vaTaper(2.6, 1.8, 0.18)) },
    { m: 'hot', line: [[10, -1], [26, 1.2]], w: 1 },
    { m: 'hot', line: [[34, -1.2], [44, 0.8]], w: 1 },
  ] },
  { id: 'maw', form: 2, name: 'Maw', len: 58, move: 'A blade of teeth: its two halves open like a jaw; he lunges and it bites shut where you stood', parts: () => {
    const out = [...vaHilt(6, 'bone', 13), { m: 'flesh', pts: vaBlade(1, 58, vaTaper(3.2, 2.4, 0.2)) }];
    for (let t = 4; t < 52; t += 4) out.push({ m: 'bone', pts: [[t, 2.6], [t + 2.4, 2.6], [t + 1.2, 5.6]] }, { m: 'bone', pts: [[t + 2, -2.6], [t + 4.4, -2.6], [t + 3.2, -5.6]] });
    out.push({ m: 'red', line: [[3, 0], [56, 0]], w: 1 });
    return out;
  } },
  { id: 'kris', form: 2, name: 'Kris Ring', len: 32, move: 'Eight wavy knives orbit him, wider and faster, then fire out one by one at you', parts: () => {
    const wave = (t, k) => Math.sin(k * Math.PI * 5) * 1.1;
    return [{ m: 'grip', pts: vaGrip(8, 1.3) }, { m: 'gold', pts: [[0, -4], [2, -2], [2, 2], [0, 5], [-1, 0]] }, { m: 'steel', pts: vaBlade(2, 32, vaTaper(2.4, 1.2, 0.22), wave, 30) }, { m: 'red', line: vaLine(4, 28, wave, 14, 0), w: 1 }];
  } },
  { id: 'ribbon', form: 2, name: 'Ribbon', len: 96, move: 'A blade thin as cloth that bends: he draws a figure eight in the air and the ribbon of red light cuts along it', parts: () => [
    ...vaHilt(4, 'gold', 12),
    { m: 'glass', pts: vaBlade(1, 96, vaTaper(1.2, 0.8, 0.12), (t, k) => Math.sin(k * Math.PI * 2.2) * 6) },
    { m: 'hot', line: vaLine(2, 94, (t, k) => Math.sin(k * Math.PI * 2.2) * 6, 30), w: 1 },
  ] },

  // ---- form 3: the domain; the arsenal hangs in the sky and he calls them down
  { id: 'eye', form: 3, name: 'Watcher', len: 64, move: 'An eye in its guard opens and looks at you; a red beam follows its gaze, and the blade comes down the beam', parts: () => {
    const lid = n => Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * Math.PI; return [Math.sin(a) * 5, -9 + (i / n) * 18]; });
    const out = [{ m: 'grip', pts: vaGrip(13, 1.4) }, { m: 'flesh', pts: [...lid(10), ...lid(10).reverse().map(([t, s2]) => [-t, s2])] }];
    out.push({ m: 'pale', pts: [...lid(10).map(([t, s2]) => [t * 0.7, s2 * 0.75]), ...lid(10).reverse().map(([t, s2]) => [-t * 0.7, s2 * 0.75])] });
    out.push({ m: 'red', pts: vaRing(0, 0.6, 2.4, 10) }, { m: 'void', pts: [[-1.6, 0.2], [1.6, 0.2], [1.6, 1], [-1.6, 1]] });
    for (let i = 0; i < 7; i++) { const s2 = -8 + i * 2.7; out.push({ m: 'flesh', line: [[4 * Math.cos((s2 / 9) * 1.4), s2], [7.5 - Math.abs(s2) * 0.25, s2 * 1.15]], w: 1 }); }
    out.push({ m: 'steel', pts: vaBlade(5, 64, vaTaper(2.6, 1.6, 0.2)) });
    for (const t of [18, 32, 46]) out.push({ m: 'red', pts: [[t - 3, 0], [t, -0.9], [t + 3, 0], [t, 0.9]] });
    return out;
  } },
  { id: 'coffin', form: 3, name: 'Coffin', len: 80, move: 'A slab like a coffin lid: he drives it down and a coffin-shaped wall seals round you; inside, cuts from every side', parts: () => [
    { m: 'grip', pts: vaGrip(16, 2) },
    { m: 'steel', pts: [[0, -6], [14, -11], [80, -8], [80, 8], [14, 11], [0, 6]] },
    { m: 'grip', pts: [[4, -4.4], [14, -8], [72, -6], [72, 6], [14, 8], [4, 4.4]] },
    { m: 'red', line: [[24, -2], [24, 2]], w: 1 },
    { m: 'red', line: [[18, 0], [34, 0]], w: 1 },
    { m: 'edge', line: [[14, 11], [80, 8]], w: 1 },
  ] },
  { id: 'grasp', form: 3, name: 'Grasp', len: 66, move: 'A blade ending in long fingers: it reaches up out of your shadow and grabs; he cuts what it holds', parts: () => {
    const out = [...vaHilt(5, 'steel', 13), { m: 'flesh', pts: vaBlade(1, 40, () => 2.4) }, { m: 'flesh', pts: vaRing(42, 0, 4.4, 10) }];
    for (const [a, L] of [[-0.6, 22], [-0.2, 26], [0.15, 24], [0.5, 20], [1.2, 12]]) {
      const x = 44, y = 0, c = Math.cos(a), sn = Math.sin(a);
      const nx = -sn, ny = c, j1 = [x + c * L * 0.55, y + sn * L * 0.55];
      out.push({ m: 'flesh', pts: [[x + nx * 1.6, y + ny * 1.6], [j1[0] + nx * 1.4, j1[1] + ny * 1.4], [x + c * L + nx, y + sn * L + ny], [x + c * L - nx, y + sn * L - ny], [j1[0] - nx * 1.4, j1[1] - ny * 1.4], [x - nx * 1.6, y - ny * 1.6]] });
      out.push({ m: 'claw', pts: [[x + c * L + nx, y + sn * L + ny], [x + c * (L + 5) + ny * 1.5, y + sn * (L + 5) - nx * 1.5], [x + c * L - nx, y + sn * L - ny]] });
    }
    out.push({ m: 'red', line: [[3, 0], [40, 0]], w: 1 });
    return out;
  } },
  { id: 'crown', form: 3, name: 'Crown', len: 58, move: 'Spikes all round its head: raised high, it calls twelve swords down out of the sky in a crown round you, then a thirteenth in the middle', parts: () => {
    const out = [...vaHilt(6, 'gold', 14), { m: 'gold', pts: vaBlade(1, 46, () => 1.8) }];
    for (let i = 0; i < 9; i++) { const a = -Math.PI * 0.5 + (i / 8) * Math.PI, L = i % 2 ? 11 : 17; out.push({ m: 'gold', pts: [[48 + Math.cos(a + 0.28) * 3.4, Math.sin(a + 0.28) * 3.4], [48 + Math.cos(a) * L, Math.sin(a) * L], [48 + Math.cos(a - 0.28) * 3.4, Math.sin(a - 0.28) * 3.4]] }); }
    out.push({ m: 'red', pts: vaRing(48, 0, 3.4, 10) });
    return out;
  } },
  { id: 'hollow', form: 3, name: 'Hollow', len: 64, move: 'The blade is a hole in the world: his cut leaves a tear in the air that pulls you toward it before it shuts', parts: () => [
    ...vaHilt(6, 'steel', 14),
    { m: 'red', pts: vaBlade(1, 64, vaTaper(3.2, 2.4, 0.2)) },
    { m: 'void', pts: vaBlade(2, 62, vaTaper(2.2, 1.6, 0.2)) },
  ] },
  { id: 'moon', form: 3, name: 'Pale Moon', len: 70, move: 'White as the moon: when he swings it, the moon swings with him, a crescent the size of the hall from the sky', parts: () => [
    ...vaHilt(6, 'pale', 14),
    { m: 'pale', pts: vaBlade(1, 70, vaTaper(2.6, 1.6, 0.14), (t, k) => -k * k * 6) },
    { m: 'hot', line: vaLine(2, 66, (t, k) => -k * k * 6 + 1.8, 12), w: 1 },
  ] },
  { id: 'shade', form: 3, name: 'Unseen', len: 66, move: 'There is no blade, only its shadow on the floor: the cut lands wherever that shadow falls, and it moves', parts: () => [
    ...vaHilt(5, 'steel', 13),
    { m: 'red', line: vaBlade(1, 66, vaTaper(1.4, 1, 0.18)).concat([[1, 1.4]]), w: 1 },
  ] },
  { id: 'hundred', form: 3, name: 'Hundred', len: 80, move: 'A hundred small blades on one thread: it unwinds into a spiral that fills the lake, then winds back in', parts: () => {
    const out = [...vaHilt(5, 'steel', 12)];
    for (let i = 0; i < 16; i++) { const t = 2 + i * 4.9, sd = i % 2 ? 1 : -1; out.push({ m: 'steel', pts: [[t, -1.2 * sd], [t + 3, sd * 2.6], [t + 5.4, sd * 3.6], [t + 4.4, sd * 1.4], [t + 4.8, -0.6 * sd]] }); }
    out.push({ m: 'red', line: [[1, 0], [80, 0]], w: 1 });
    return out;
  } },
  // the thirtieth: part of the ending (sealed). Only its shape is drawn on the sheet, as a dark outline.
  { id: 'last', form: 3, name: '???', len: 70, sealed: true, move: 'Sealed', parts: () => [
    ...vaHilt(6, 'steel', 14),
    { m: 'steel', pts: vaBlade(1, 70, vaTaper(1.8, 1.2, 0.18)) },
  ] },
];
VA_MAT.claw = ['#07050a', '#120c14', '#1f1622', '#2e2232', '#46364a'];

// ================================================================ in the fight: tears and the swords that come out of them
// (plan 16, section 1, approved 2026-12-07: "yeah thats perfect keep going")
// A tear: a thin red line in the air that opens like an eye, black inside, red smoke at the lips; it shuts again once
// the sword is out. A sword: hilt first out of the tear, then held, thrown, flown, stuck in the floor or left hanging;
// when he's done with it, it comes apart from the tip down into black feathers and red ash.
// Each body has its own (T.arms), stepped and drawn with him.

// a shape cut off past t = c (what has come out of the tear so far, or what is left as it comes apart)
function vaClip(pts, c) {
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length], ina = a[0] <= c, inb = b[0] <= c;
    if (ina) out.push(a);
    if (ina !== inb) { const k = (c - a[0]) / (b[0] - a[0]); out.push([c, a[1] + (b[1] - a[1]) * k]); }
  }
  return out;
}
const vaUnit = v => { const l = Math.hypot(v.x, v.y, v.u) || 1; return { x: v.x / l, y: v.y / l, u: v.u / l }; };
// a side for a blade pointing along d: level and across it, unless it points straight up or down
const vaSide = d => { const s = { x: -d.y, y: d.x, u: 0 }; return Math.hypot(s.x, s.y) < 0.2 ? { x: 1, y: 0, u: 0 } : vaUnit(s); };
const VA_DEF = {}; for (const S of VORN_SWORDS) VA_DEF[S.id] = S;
// each sword's own light (user, 2026-12-07: you should be able to tell which is which, quietly, and learn them): the
// glow on it and in the tear it comes out of take this colour, and it flares as it comes clear. Picked so no two in
// one form are alike; the night sword keeps his red, and the one with no blade has no light at all
const VA_GLOW = {
  needle: '#bfe0ff', cleaver: '#ff7a1a', crescent: '#7fa8ff', saw: '#ffc23a', chain: '#a060ff', glass: '#ff6fb0', flamberge: '#ff4010', iai: '#ffffff',
  spine: '#efe0b8', headsman: '#c8682a', reaper: '#c8ff5a', feather: '#8a48d0', lance: '#58c8ff', thorn: '#38e0b8', mirror: '#dfe8ff', maw: '#ff3cc0', kris: '#ffd23a', ribbon: '#ff7896',
  eye: '#5affd2', coffin: '#bba98a', grasp: '#b46cff', crown: '#f6c85a', hollow: '#6a48b0', moon: '#f2f6ff', shade: null, hundred: '#a8c4e8',
};
for (const id in VA_GLOW) if (VA_DEF[id]) VA_DEF[id].glow = VA_GLOW[id];

class DmArms {
  constructor(T) { this.T = T; this.clear(); }
  clear() { this.tears = []; this.swords = []; }
  // a tear at p (world, u up), tilted ang on screen, len long; it opens over open s and shuts at shut s
  tear(p, o = {}) {
    const q = { x: p.x, y: p.y, u: p.u || 0, ang: o.ang === undefined ? rand(-0.5, 0.5) : o.ang, len: o.len || 46, open: o.open || 0.18, shut: o.shut || 0.9, t: 0, life: (o.shut || 0.9) + 0.25, k: 0 };
    this.tears.push(q);
    if (this.T.real) dmSnd(this.T, 'dmSink', 0.5);
    return q;
  }
  // a sword out of a new tear: id from VORN_SWORDS; at p; d: the way its blade points (it comes out hilt first, so it
  // moves the other way). o.emerge: how long it takes to slide out. Returns the sword, hanging where it came out
  call(id, p, d, o = {}) {
    const S = VA_DEF[id], tr = this.tear(p, { ang: o.tearAng, len: (o.len || S.len) * 0.55, shut: (o.wait || 0) + (o.emerge || 0.4) + 0.25 }); tr.glow = S.glow;
    const dd = vaUnit(d), L = S.len * AU;
    const w = { id, S, parts: S.parts(), x: p.x, y: p.y, u: p.u || 0, d: dd, side: o.side || vaSide(dd), t: 0, show: 0, cut: 999, state: 'emerge', wait: o.wait || 0, emerge: o.emerge || 0.4, from: { ...p, u: p.u || 0 }, L, scale: o.scale || 1, glowK: 1, spin: 0, mirror: o.mirror || 1 };
    this.swords.push(w);
    return w;
  }
  // a sword (not one out of a tear) where it is now, already all out
  put(id, p, d, o = {}) { const w = this.call(id, p, d, { ...o, emerge: 0.001 }); this.tears.pop(); w.state = 'hang'; w.show = w.L; return w; }
  hold(w, k = 'L') { w.state = 'held'; w.hand = k; }
  // fly to q (world) in dur seconds, turning (spin: turns a second about its middle), arc: lifts it in the middle
  fly(w, q, dur, o = {}) { Object.assign(w, { state: 'fly', f0: { x: w.x, y: w.y, u: w.u }, f1: { x: q.x, y: q.y, u: q.u || 0 }, ft: 0, fd: dur, spin: o.spin || 0, arc: o.arc || 0, bend: o.bend || 0, then: o.then || null, point: o.point !== false }); }
  // stuck in the floor at q, point down and leaning a little
  stick(w, q, lean = 0.25) { Object.assign(w, { state: 'stuck', x: q.x, y: q.y, u: 0 }); const a = rand(TAU); w.d = vaUnit({ x: Math.cos(a) * lean, y: Math.sin(a) * lean, u: -1 }); w.side = vaSide(w.d); w.u = w.L * 0.75; }
  // done with: it comes apart from the tip down, into black feathers and red ash
  unmake(w, after = 0) { w.unmakeAt = w.t + after; }
  // where a point along a sword is (t art pixels from the hilt, s across)
  at(w, t, s = 0) { const k = AU * w.scale; return { x: w.x + (w.d.x * t + w.side.x * s * w.mirror) * k, y: w.y + (w.d.y * t + w.side.y * s * w.mirror) * k, u: w.u + (w.d.u * t + w.side.u * s * w.mirror) * k }; }
  tip(w) { return this.at(w, w.S.len); }
  step(dt) {
    const T = this.T;
    this.stepTears(dt);
    for (const w of this.swords) {
      w.t += dt;
      if (w.state === 'emerge') {
        // hilt first out of the tear: it backs out the way its hilt points until the whole blade is through
        const k = w.t < w.wait ? 0 : smooth(clamp((w.t - w.wait) / w.emerge, 0, 1)), out = w.S.len * k;
        w.x = w.from.x - w.d.x * out * AU * w.scale; w.y = w.from.y - w.d.y * out * AU * w.scale; w.u = w.from.u - w.d.u * out * AU * w.scale;
        w.cut = out + 0.01;
        if (k >= 1) { w.state = 'hang'; w.cut = 999; w.outAt = w.t; const lo = this.lastOut || (this.lastOut = {}); if (T.real && typeof Sfx !== 'undefined' && !(G.time - (lo[w.id] ?? -9) < 0.3)) { lo[w.id] = G.time; Sfx.play('dmOut_' + w.id, 0.8); } }   // (each sword's own voice: core/sfx-demon.js)
      } else if (w.state === 'held') {
        const J = T.rig.J, h = T.hand(w.hand), d = J && J[w.hand === 'R' ? 'w' : 'v'];
        Object.assign(w, { x: h.x, y: h.y, u: h.u }); if (d) { w.d = vaUnit(d); w.side = vaSide(w.d); }
      } else if (w.state === 'fly') {
        w.ft += dt; const k = clamp(w.ft / w.fd, 0, 1), a = w.f0, b = w.f1;
        const px = lerp(a.x, b.x, k), py = lerp(a.y, b.y, k), pu = lerp(a.u, b.u, k) + Math.sin(k * Math.PI) * w.arc;
        // (bend: it swings out to one side on the way, for a boomerang's arc)
        const nx = -(b.y - a.y), ny = b.x - a.x, nl = Math.hypot(nx, ny) || 1, bo = Math.sin(k * Math.PI) * w.bend;
        const nx2 = px + nx / nl * bo, ny2 = py + ny / nl * bo;
        if (w.spin) { const ang = w.ft * w.spin * TAU; w.d = vaUnit({ x: Math.cos(ang), y: Math.sin(ang), u: 0 }); w.side = vaSide(w.d); }
        else if (w.point) { const dx = nx2 - w.x, dy = ny2 - w.y, du = pu - w.u; if (Math.hypot(dx, dy, du) > 0.5) { w.d = vaUnit({ x: dx, y: dy, u: du }); w.side = vaSide(w.d); } }
        // (spinning, it turns about its middle, not its hilt)
        const mid = w.spin ? w.S.len * 0.5 * AU * w.scale : 0;
        w.x = nx2 - w.d.x * mid; w.y = ny2 - w.d.y * mid; w.u = pu - w.d.u * mid;
        if (k >= 1) { w.state = 'hang'; if (w.then) { const f = w.then; w.then = null; f(w); } }
      }
      if (w.unmakeAt !== undefined && w.t >= w.unmakeAt) {
        if (w.cut > w.S.len) w.cut = w.S.len;
        const was = w.cut; w.cut -= dt * w.S.len * 2.2;
        // feathers and ash where it comes apart
        if (Math.floor(was / 6) !== Math.floor(w.cut / 6) && w.cut > -16) {
          const p = this.at(w, Math.max(0, w.cut));
          if (T.aura) T.aura.f.push({ x: p.x, y: p.y, u: Math.max(8, p.u), vx: rand(-40, 40), vy: rand(-20, 20), t: 0, life: rand(1.4, 2.2), a: rand(TAU), spin: rand(-6, 6), seed: rand(9) });
          if (T.aura) T.aura.a.push({ x: p.x, y: p.y, u: p.u, vx: rand(-20, 20), vy: rand(-10, 10), vu: rand(40, 90), t: 0, life: rand(0.6, 1.1), seed: rand(9) });
        }
      }
    }
    this.swords = this.swords.filter(w => !(w.unmakeAt !== undefined && w.cut < -16) && w.state !== 'gone');
  }
  // ---- drawing
  drawTears(g) {
    if (!this.tears.length) return;
    const V = packRGB(2, 0, 3, 255), R = packRGB(255, 42, 58, 255), H = packRGB(255, 208, 196, 255), D = packRGB(90, 8, 18, 255), L = PixLayer.begin(g);
    for (const q of this.tears) {
      const [cx, cy] = dmAuPx(q.x, q.y, q.u), hl = q.len * ART_S * 0.5 / 1.6, c = Math.cos(q.ang), s = Math.sin(q.ang), op = q.k * 5;
      const pts = [], n = 14;
      for (let i = 0; i <= n; i++) { const a = -1 + (2 * i) / n, w = (1 - a * a) * op; pts.push([cx + c * a * hl - s * w, cy + s * a * hl + c * w]); }
      for (let i = n; i >= 0; i--) { const a = -1 + (2 * i) / n, w = (1 - a * a) * op; pts.push([cx + c * a * hl + s * w, cy + s * a * hl - c * w]); }
      if (op >= 1) L.poly(pts, V);
      for (let i = 0; i < pts.length - 1; i++) L.line(Math.round(pts[i][0]), Math.round(pts[i][1]), Math.round(pts[i + 1][0]), Math.round(pts[i + 1][1]), op < 1.5 ? H : R);
      if (op >= 2) { const G2 = q.glow ? packRGB(...hexRGB(q.glow), 255) : D; for (let i = 1; i < n; i++) { const p = pts[i]; L.dot(Math.round(p[0]), Math.round(p[1]) - 1, i % 3 ? D : G2); } }
    }
    L.end();
    g.save(); g.globalCompositeOperation = 'lighter';
    for (const q of this.tears) { glow(g, scrX(q.x, q.y), scrY(q.x, q.y, q.u), q.len * 0.6, '#c01a2a', 0.3 * q.k); if (q.glow) glow(g, scrX(q.x, q.y), scrY(q.x, q.y, q.u), q.len * 0.35, q.glow, 0.22 * q.k); }
    g.restore();
  }
  drawSword(g, w, L, Lg) {
    const S = w.S;
    let cut = Math.min(w.cut, 999);
    // stuck in the floor: what is under it isn't drawn, so it stands in the floor rather than lying across it
    if (w.state === 'stuck' && w.d.u < -0.2) cut = Math.min(cut, w.u / (-w.d.u * AU * w.scale));
    const P = ([t, s]) => { const p = this.at(w, t, s); return dmAuPx(p.x, p.y, p.u); };
    for (const part of w.parts) {
      const ramp = VA_MAT[part.m] || VA_MAT.steel, lightP = VA_LIGHTS[part.m];
      if (part.pts) {
        const cp = cut < 999 ? vaClip(part.pts, cut) : part.pts; if (cp.length < 3) continue;
        const pts = cp.map(P), n = ramp.length;
        if (lightP) { Lg.poly(pts, packRGB(...hexRGB(ramp[0]), 255)); continue; }
        L.poly(pts, packRGB(...hexRGB(ramp[Math.floor(n * 0.45)]), 255));
        // its outline: the edges facing up and left catch the moon; the rest go dark
        for (let i = 0; i < pts.length; i++) {
          const a = pts[i], b = pts[(i + 1) % pts.length], nx = b[1] - a[1], ny = -(b[0] - a[0]), lit = nx * -0.6 + ny * -0.8 < 0;
          L.line(Math.round(a[0]), Math.round(a[1]), Math.round(b[0]), Math.round(b[1]), packRGB(...hexRGB(ramp[lit ? n - 1 : 1]), 255));
        }
      } else if (part.line) {
        const ln = part.line.filter(p => p[0] <= cut).map(P);
        const col = packRGB(...hexRGB(lightP ? ramp[0] : ramp[Math.max(0, ramp.length - 2)]), 255);
        for (let i = 0; i < ln.length - 1; i++) (lightP ? Lg : L).line(Math.round(ln[i][0]), Math.round(ln[i][1]), Math.round(ln[i + 1][0]), Math.round(ln[i + 1][1]), col);
      }
    }
  }
  draw(g, front) {
    const T = this.T, mine = this.swords.filter(w => (w.y > T.y + 4) === front);
    this.drawTears(g, front);
    if (!mine.length) return;
    for (const w of mine) {
      const L = PixLayer.begin(g); const Lg = { poly: (pts, c) => L.poly(pts, c), line: (...a) => L.line(...a) };
      this.drawSword(g, w, L, Lg); L.end();
    }
    // the red on them glows
    g.save(); g.globalCompositeOperation = 'lighter';
    for (const w of mine) {
      const p = this.at(w, Math.min(w.S.len, Math.max(0, w.cut)) * 0.5); glow(g, scrX(p.x, p.y), scrY(p.x, p.y, p.u), 22 + w.S.len * 0.2, '#c01a2a', 0.22 * w.glowK);
      // its own light along the blade, flaring as it comes clear of the tear
      // (w.glow, w.glowA: a light of its own for this one sword, over its kind's)
      const gc = w.glow || w.S.glow;
      if (gc && w.cut > 0) {
        const fl = w.outAt !== undefined ? Math.max(0, 1 - (w.t - w.outAt) / 0.45) : w.state === 'emerge' ? 0.6 : 0, n = w.S.len > 80 ? 3 : 2;
        for (let i = 1; i <= n; i++) { const q = this.at(w, Math.min(w.S.len, Math.max(0, w.cut)) * i / (n + 1)); glow(g, scrX(q.x, q.y), scrY(q.x, q.y, q.u), 12 + w.S.len * 0.12 + fl * 10, gc, (0.16 + fl * 0.4 + (w.glowA || 0)) * w.glowK); }
      }
    }
    g.restore();
  }
}
const dmArms = T => T.arms || (T.arms = new DmArms(T));
{
  const up0 = DmBody.prototype.update, draw0 = DmBody.prototype.draw;
  DmBody.prototype.update = function (dt) { up0.call(this, dt); if (this.arms) this.arms.step(dt); };
  DmBody.prototype.draw = function (g, o = {}) {
    if (this.arms && !o.noArms) this.arms.draw(g, false);
    draw0.call(this, g, o);
    if (this.arms && !o.noArms) this.arms.draw(g, true);
  };
  const clear0 = DmFx.prototype.clear;
  DmFx.prototype.clear = function () { clear0.call(this); if (this.T && this.T.arms) this.T.arms.clear(); };
}
